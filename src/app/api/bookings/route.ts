import { NextRequest, NextResponse } from "next/server";
import { bookingRequestSchema } from "@/lib/validation";
import { createBookingRecord } from "@/lib/store";
import { getServiceBySlug } from "@/data/services";
import { chargeableExtras } from "@/lib/booking-calculator";
import { clientIp } from "@/lib/client-ip";
import { checkRateLimit } from "@/lib/rate-limit";
import { notifyBooking } from "@/lib/notify";
import { IntakeUnavailableError, saveIntake } from "@/lib/intake";
import { addJob, visitPath } from "@/lib/control/jobs";
import { getAvailability } from "@/lib/control/settings";
import { dayProblem } from "@/lib/dates";
import { SITE_URL } from "@/lib/site";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  calculateServerSideBookingPricing,
  redeemServicePlanEntitlement,
} from "@/lib/entitlements";
import { createJobsFromOrigin } from "@/lib/operations/jobs";

export async function POST(request: NextRequest) {
  try {
    if (!checkRateLimit(`booking:${clientIp(request)}`, 6, 60_000).allowed) {
      return NextResponse.json({ error: "Too many attempts. Wait a minute and try again." }, { status: 429 });
    }
    const body = await request.json();
    const parsed = bookingRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Please check your details and try again.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const availability = await getAvailability();
    if (availability.paused) {
      return NextResponse.json({ error: availability.pausedMessage }, { status: 409 });
    }
    const badDay = dayProblem(parsed.data.preferredDate, availability);
    if (badDay) return NextResponse.json({ error: badDay }, { status: 400 });

    for (const bike of parsed.data.bikes) {
      const service = getServiceBySlug(bike.serviceSlug)!;
      if (!service.eligibleBicycleTypes.includes(bike.bicycleType)) {
        return NextResponse.json(
          { error: `${service.name} isn't available for that type of bike. Pick another service.` },
          { status: 400 },
        );
      }
      if (service.pricePence === 0 && chargeableExtras(service, bike.extraIds).length === 0) {
        return NextResponse.json({ error: "Pick at least one job for each bike." }, { status: 400 });
      }
    }

    const session = await getCurrentSession();
    const db = await readEcosystemDb();

    const pricing = calculateServerSideBookingPricing(db, {
      userId: session?.userId,
      postcode: parsed.data.postcode,
      bikes: parsed.data.bikes,
      useEntitlementId: parsed.data.useEntitlementId,
    });

    if (!pricing.meetsMinimumBooking && !pricing.appliedEntitlementId) {
      return NextResponse.json(
        {
          error: `Selected services do not meet the minimum booking value for ${pricing.areaName}.`,
        },
        { status: 400 },
      );
    }

    const record = await createBookingRecord(parsed.data, parsed.data.source);

    // Override with server-verified entitlement/member pricing
    record.estimatedSubtotalPence = pricing.finalSubtotalPence;
    record.callOutPence = pricing.callOutPence;
    record.travelFeePence = pricing.travelFeePence;
    record.estimatedTotalPence = pricing.finalTotalPence;

    if (session && pricing.appliedEntitlementId) {
      const firstBike = parsed.data.bikes[0];
      const redemption = redeemServicePlanEntitlement(db, {
        entitlementId: pricing.appliedEntitlementId,
        userId: session.userId,
        bicycleType: firstBike.bicycleType,
        registeredBikeId: firstBike.registeredBikeId,
        bookingReference: record.reference,
      });
      if (!redemption.ok) {
        return NextResponse.json({ error: redemption.error }, { status: 400 });
      }
    }

    await saveIntake("booking", record.reference, record);
    const onBoard = await addJob(record, record.source ?? "website");
    const visitUrl = onBoard ? `${SITE_URL}${visitPath({ reference: record.reference, visitKey: record.visitKey! })}` : undefined;
    const { customerEmailed } = await notifyBooking(record, visitUrl);

    // The request is already saved, so a fault in this local job board must not tell the customer it failed.
    try {
      db.bookings.push(record);
      createJobsFromOrigin(db, {
        originType: "booking",
        originReference: record.reference,
        customerId: session?.userId,
        customerName: parsed.data.customerName,
        customerContact: parsed.data.customerEmail,
        deliveryMode: "mobile",
        locationAddress: parsed.data.addressLine,
        postcode: record.payload.postcode,
        scheduledDate: parsed.data.preferredDate,
        scheduledWindow: parsed.data.preferredWindow,
        // The job board has one field for getting there, so the call-out goes in with travel.
        travelFeePence: record.travelFeePence + record.callOutPence,
        bikes: parsed.data.bikes.map((b) => ({
          passportId: b.registeredBikeId,
          bikeLabel: `${b.makeAndModel} (${b.bicycleType})`,
          serviceSlug: b.serviceSlug,
          discountPence: pricing.memberDiscountPence > 0 ? Math.round(pricing.memberDiscountPence / parsed.data.bikes.length) : 0,
          entitlementCoveredPence: pricing.entitlementCreditPence > 0 ? pricing.entitlementCreditPence : 0,
        })),
      });
      await appendAuditLog(db, {
        actorId: session?.userId ?? "guest",
        actorRole: session?.role ?? "customer",
        action: "booking_created",
        entityType: "booking",
        entityId: record.reference,
        metadata: {
          appliedBenefit: pricing.appliedBenefitLabel,
          finalTotalPence: pricing.finalTotalPence,
        },
      });
      await writeEcosystemDb(db);
    } catch {
      console.error("Job board update failed", { reference: record.reference });
    }

    return NextResponse.json(
      {
        reference: record.reference,
        visitPath: onBoard ? visitPath({ reference: record.reference, visitKey: record.visitKey! }) : undefined,
        status: record.status,
        areaName: record.areaName,
        zone: record.zone,
        estimatedSubtotalPence: record.estimatedSubtotalPence,
        callOutPence: record.callOutPence,
        travelFeePence: record.travelFeePence,
        estimatedTotalPence: record.estimatedTotalPence,
        memberDiscountPence: pricing.memberDiscountPence,
        entitlementCreditPence: pricing.entitlementCreditPence,
        appliedBenefitLabel: pricing.appliedBenefitLabel,
        estimatedDurationMinutes: record.estimatedDurationMinutes,
        paymentStatus: record.paymentStatus,
        message:
          "We've got your request. We'll check the date and confirm your slot by email or phone. Nothing has been charged." +
          (customerEmailed ? " We've emailed you a copy." : ""),
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof IntakeUnavailableError) {
      return NextResponse.json(
        {
          error:
            "We couldn't save your request, so it has not reached us. Please try again shortly.",
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Unable to process booking request. Please try again." },
      { status: 500 },
    );
  }
}
