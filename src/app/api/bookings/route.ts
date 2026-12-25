import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { bookingRequestSchema } from "@/lib/validation";
import { createBookingRecord } from "@/lib/store";
import { getServiceBySlug } from "@/data/services";
import { chargeableExtras } from "@/lib/booking-calculator";
import { clientIp } from "@/lib/client-ip";
import { checkRateLimit } from "@/lib/rate-limit";
import { notifyBooking, notifyCareInterest, notifyVisit } from "@/lib/notify";
import { IntakeUnavailableError, saveIntake } from "@/lib/intake";
import { addJob, visitPath } from "@/lib/control/jobs";
import { currentClient } from "@/lib/control/clients";
import { listShelf } from "@/lib/control/field";
import { bookFaults } from "@/lib/control/fleet";
import { setReminders } from "@/lib/control/reminders";
import { getAvailability, getSettings } from "@/lib/control/settings";
import { findNearbyDays } from "@/lib/control/street";
import { confirmJob } from "@/lib/control/bookings";
import { claimTime, dropHold } from "@/lib/control/slots";
import { dayProblem, windowOf } from "@/lib/dates";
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

    const { nearbyPrice, shelfIds = [], careInterest, ...booking } = parsed.data;
    const onShelf = shelfIds.length ? await listShelf() : [];
    const shelf = onShelf.filter((s) => shelfIds.includes(s.id)).map(({ id, name, pence }) => ({ id, name, pence }));
    const gone = shelfIds.filter((id) => !shelf.some((s) => s.id === id));
    if (gone.length) {
      return NextResponse.json({ error: "Something you picked from the van shop has just gone, so we've taken it off. Check the total, then send it again.", shelfGone: gone }, { status: 409 });
    }
    const joined = (await findNearbyDays(booking.postcode, booking.customerEmail)).some((d) => d.date === booking.preferredDate);
    if (nearbyPrice && !joined) {
      return NextResponse.json({ error: "The nearby price for that day has just gone, or the visit that day is already yours. Check the new total, then send it again.", nearbyGone: true }, { status: 409 });
    }
    // A saved bike is only linked if it's in the signed-in client's own account.
    const client = booking.bikes.some((b) => b.savedBikeId) ? await currentClient().catch(() => null) : null;
    const input = {
      ...booking,
      ...(shelf.length ? { shelf } : {}),
      ...(booking.preferredTime ? { preferredWindow: windowOf(booking.preferredTime) } : {}),
      bikes: booking.bikes.map(({ savedBikeId, ...b }) => {
        const saved = client?.email === booking.customerEmail.toLowerCase() ? client.bikes.find((x) => x.id === savedBikeId) : undefined;
        return saved ? { ...b, savedBikeId: saved.id, label: saved.label } : b;
      }),
    };

    const session = await getCurrentSession();
    const db = await readEcosystemDb();

    const pricing = calculateServerSideBookingPricing(db, {
      userId: session?.userId,
      postcode: parsed.data.postcode,
      bikes: parsed.data.bikes,
      useEntitlementId: parsed.data.useEntitlementId,
      waiveVisitCharges: joined,
    });

    if (!pricing.meetsMinimumBooking && !pricing.appliedEntitlementId) {
      return NextResponse.json(
        {
          error: `Selected services do not meet the minimum booking value for ${pricing.areaName}.`,
        },
        { status: 400 },
      );
    }

    const record = await createBookingRecord(input, input.source, { joined });

    // Override with server-verified entitlement/member pricing
    record.estimatedSubtotalPence = pricing.finalSubtotalPence;
    record.callOutPence = pricing.callOutPence;
    record.travelFeePence = pricing.travelFeePence;
    record.estimatedTotalPence = pricing.finalTotalPence;

    // Last of the checks that can refuse a booking, so a refused one doesn't keep a time from anyone.
    const time = input.preferredTime;
    if (time) {
      const free = await claimTime({ date: input.preferredDate, time, minutes: record.estimatedDurationMinutes }, record.reference);
      if (!free) return NextResponse.json({ error: "Someone's just taken that time. Pick another and send it again.", timeGone: true }, { status: 409 });
    }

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
        await dropHold(input.preferredDate, record.reference);
        return NextResponse.json({ error: redemption.error }, { status: 400 });
      }
    }

    await saveIntake("booking", record.reference, record);
    const savedIds = input.bikes.flatMap((b) => ("savedBikeId" in b && b.savedBikeId ? [b.savedBikeId] : []));
    if (client && savedIds.length) await bookFaults(client.id, savedIds, record.reference).catch(() => console.error("Faults not added to the visit", { reference: record.reference }));
    if (input.noReminders) await setReminders(input.customerEmail, false).catch(() => console.error("Reminder choice not saved", { reference: record.reference }));
    const onBoard = await addJob(record, record.source ?? "website");
    const visitUrl = onBoard ? `${SITE_URL}${visitPath({ reference: record.reference, visitKey: record.visitKey! })}` : undefined;
    // Only with the owner's say-so, for a real free time, and only in the areas we cover.
    const auto = onBoard && time && record.zone !== "out-of-area" && (await getSettings()).bookings.autoConfirm;
    const confirmed = auto ? await confirmJob(record.reference, "Online booking", "Confirmed straight away", { date: input.preferredDate, time }).catch(() => null) : null;
    const { customerEmailed } = await notifyBooking(record, visitUrl, Boolean(confirmed));
    if (confirmed) await notifyVisit(confirmed, "confirmed", visitPath(confirmed));

    // Their own request to join the list. The visit is already saved, so a fault here mustn't undo it.
    let onCareList = false;
    if (careInterest) {
      const careReference = `AV-CARE-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
      const care = { name: booking.customerName, email: booking.customerEmail, postcode: record.payload.postcode, plan: careInterest, bikes: booking.bikes.length };
      try {
        await saveIntake("care_interest", careReference, care);
        onCareList = true;
        await notifyCareInterest(careReference, care);
      } catch {
        console.error("Care interest not finished", { reference: record.reference });
      }
    }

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
        shelfPence: shelf.reduce((n, s) => n + s.pence, 0),
        memberDiscountPence: pricing.memberDiscountPence,
        entitlementCreditPence: pricing.entitlementCreditPence,
        appliedBenefitLabel: pricing.appliedBenefitLabel,
        estimatedDurationMinutes: record.estimatedDurationMinutes,
        paymentStatus: record.paymentStatus,
        joined,
        confirmed: Boolean(confirmed),
        ...(careInterest ? { onCareList } : {}),
        message:
          (joined ? "The van's already near you that day, so there's no call-out or travel charge. " : "") +
          (confirmed ? "Your visit is booked, and the time is yours. " : "We've got your request. We'll check the date and confirm your slot by email or phone. ") +
          "Nothing has been charged." +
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
