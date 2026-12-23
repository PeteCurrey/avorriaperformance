import { NextRequest, NextResponse } from "next/server";
import { bookingRequestSchema } from "@/lib/validation";
import { createBookingRecord } from "@/lib/store";
import { IntakeUnavailableError, saveIntake } from "@/lib/intake";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  calculateServerSideBookingPricing,
  redeemServicePlanEntitlement,
} from "@/lib/entitlements";
import { createJobsFromOrigin } from "@/lib/operations/jobs";

export async function POST(request: NextRequest) {
  try {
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

    const record = await createBookingRecord(parsed.data);

    // Override with server-verified entitlement/member pricing
    record.estimatedSubtotalPence = pricing.finalSubtotalPence;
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
      travelFeePence: record.travelFeePence,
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

    return NextResponse.json(
      {
        reference: record.reference,
        status: record.status,
        areaName: record.areaName,
        zone: record.zone,
        estimatedSubtotalPence: record.estimatedSubtotalPence,
        travelFeePence: record.travelFeePence,
        estimatedTotalPence: record.estimatedTotalPence,
        memberDiscountPence: pricing.memberDiscountPence,
        entitlementCreditPence: pricing.entitlementCreditPence,
        appliedBenefitLabel: pricing.appliedBenefitLabel,
        estimatedDurationMinutes: record.estimatedDurationMinutes,
        paymentStatus: record.paymentStatus,
        message:
          "We've got your request. We'll check the date and confirm your slot by email or phone. Nothing has been charged.",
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
