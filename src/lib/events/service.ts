import crypto from "crypto";
import { EcosystemDatabase } from "@/lib/ecosystem-store";
import { getUserEntitlementSummary } from "@/lib/entitlements";
import { AvorriaEvent, EventRegistration, UserRole } from "@/types/domain";

const eventLocks = new Map<string, Promise<unknown>>();

export async function withEventCapacityLock<T>(
  eventId: string,
  fn: () => Promise<T>,
): Promise<T> {
  const prev = eventLocks.get(eventId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((res) => {
    release = res;
  });
  eventLocks.set(eventId, prev.then(() => current));
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (eventLocks.get(eventId) === current) {
      eventLocks.delete(eventId);
    }
  }
}

export function generateSecureTicketCode(): string {
  return `AV-TKT-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export function isUserPaidMember(db: EcosystemDatabase, userId: string): boolean {
  const summary = getUserEntitlementSummary(db, userId);
  return (
    summary.verifiedMembershipPayment &&
    summary.membershipTier !== "avorria-free"
  );
}

export function calculateEventTicketPrice(
  db: EcosystemDatabase,
  params: {
    event: AvorriaEvent;
    userId: string;
    ticketTypeId?: string;
    quantity: number;
    promoCode?: string;
  },
): {
  unitPricePence: number;
  discountPence: number;
  totalPence: number;
  ticketTypeName: string;
  memberOnly: boolean;
} {
  const ticketType = params.ticketTypeId
    ? params.event.ticketTypes?.find((t) => t.id === params.ticketTypeId)
    : params.event.ticketTypes?.[0];

  const baseUnit = ticketType ? ticketType.pricePence : params.event.pricePence;
  const memberOnly = Boolean(ticketType?.memberOnly || params.event.memberExclusive);
  const ticketTypeName = ticketType?.name ?? "Standard Entry";
  const gross = baseUnit * params.quantity;

  let discountPence = 0;
  if (isUserPaidMember(db, params.userId) && ticketType && ticketType.memberDiscountPercent > 0) {
    discountPence = Math.round((gross * ticketType.memberDiscountPercent) / 100);
  }

  if (params.promoCode) {
    const promo = (db.promoCodes ?? []).find(
      (p) =>
        p.active &&
        p.code.toUpperCase() === params.promoCode?.toUpperCase() &&
        (p.appliesTo === "all" || p.appliesTo === "membership"),
    );
    if (promo) {
      discountPence += Math.round(((gross - discountPence) * promo.discountPercent) / 100);
    }
  }

  return {
    unitPricePence: baseUnit,
    discountPence,
    totalPence: Math.max(0, gross - discountPence),
    ticketTypeName,
    memberOnly,
  };
}

export function getConfirmedSeatsCount(db: EcosystemDatabase, eventId: string): number {
  return db.eventRegistrations
    .filter((r) => r.eventId === eventId && r.status === "confirmed")
    .reduce((sum, r) => sum + (r.quantity ?? 1), 0);
}

export async function registerUserForEvent(
  db: EcosystemDatabase,
  params: {
    eventId: string;
    userId: string;
    userName: string;
    userRole: UserRole;
    ticketTypeId?: string;
    quantity?: number;
    passportId?: string;
    promoCode?: string;
  },
): Promise<{ ok: boolean; statusCode: number; error?: string; registration?: EventRegistration }> {
  return withEventCapacityLock(params.eventId, async () => {
    const event = db.events.find((e) => e.id === params.eventId && e.published);
    if (!event) {
      return { ok: false, statusCode: 404, error: "Event not found or not published." };
    }
    if (event.status === "cancelled" || event.status === "archived" || event.status === "completed") {
      return { ok: false, statusCode: 400, error: `Event is ${event.status}.` };
    }

    const quantity = Math.max(1, Math.min(10, params.quantity ?? 1));
    const pricing = calculateEventTicketPrice(db, {
      event,
      userId: params.userId,
      ticketTypeId: params.ticketTypeId,
      quantity,
      promoCode: params.promoCode,
    });

    if (pricing.memberOnly && !isUserPaidMember(db, params.userId) && params.userRole !== "admin") {
      return {
        ok: false,
        statusCode: 403,
        error: "This event or ticket tier is exclusive to verified AVORRIA Plus / Performance members.",
      };
    }

    if (params.passportId) {
      const bike = db.passports.find(
        (p) => p.passportId === params.passportId && p.ownerId === params.userId,
      );
      if (!bike) {
        return {
          ok: false,
          statusCode: 403,
          error: "Selected Bike Passport does not belong to your account.",
        };
      }
    }

    const existing = db.eventRegistrations.find(
      (r) => r.eventId === event.id && r.userId === params.userId && r.status !== "cancelled",
    );
    if (existing) {
      return { ok: true, statusCode: 200, registration: existing };
    }

    const usedSeats = getConfirmedSeatsCount(db, event.id);
    const hasCapacity = usedSeats + quantity <= event.capacity;
    const status: EventRegistration["status"] = hasCapacity ? "confirmed" : "waitlisted";

    const registration: EventRegistration = {
      id: `reg-${crypto.randomBytes(4).toString("hex")}`,
      eventId: event.id,
      userId: params.userId,
      userName: params.userName,
      ticketTypeId: params.ticketTypeId ?? event.ticketTypes?.[0]?.id,
      ticketTypeName: pricing.ticketTypeName,
      quantity,
      pricePaidPence: pricing.totalPence,
      discountAppliedPence: pricing.discountPence,
      paymentStatus: pricing.totalPence === 0 ? "free" : "paid",
      ticketCode: status === "confirmed" ? generateSecureTicketCode() : undefined,
      passportId: params.passportId,
      status,
      createdAt: new Date().toISOString(),
    };

    db.eventRegistrations.push(registration);
    if (getConfirmedSeatsCount(db, event.id) >= event.capacity) {
      event.status = "sold_out";
    }

    return { ok: true, statusCode: 201, registration };
  });
}

export async function cancelUserEventRegistration(
  db: EcosystemDatabase,
  params: { eventId: string; userId: string },
): Promise<{
  ok: boolean;
  statusCode: number;
  error?: string;
  registration?: EventRegistration;
  promotedRegistrationId?: string;
}> {
  return withEventCapacityLock(params.eventId, async () => {
    const existing = db.eventRegistrations.find(
      (r) =>
        r.eventId === params.eventId &&
        r.userId === params.userId &&
        r.status !== "cancelled",
    );
    if (!existing) {
      return { ok: false, statusCode: 404, error: "No active registration found." };
    }

    const wasConfirmed = existing.status === "confirmed";
    existing.status = "cancelled";
    if (existing.paymentStatus === "paid") {
      existing.paymentStatus = "refunded";
    }

    let promotedId: string | undefined;
    const event = db.events.find((e) => e.id === params.eventId);
    if (wasConfirmed && event && event.status !== "cancelled") {
      const waitlisted = db.eventRegistrations.find(
        (r) =>
          r.eventId === event.id &&
          r.status === "waitlisted" &&
          getConfirmedSeatsCount(db, event.id) + (r.quantity ?? 1) <= event.capacity,
      );
      if (waitlisted) {
        waitlisted.status = "confirmed";
        waitlisted.ticketCode = generateSecureTicketCode();
        promotedId = waitlisted.id;
      }
      if (getConfirmedSeatsCount(db, event.id) < event.capacity) {
        event.status = "registration_open";
      }
    }

    return {
      ok: true,
      statusCode: 200,
      registration: existing,
      promotedRegistrationId: promotedId,
    };
  });
}

export function checkInTicketByCode(
  db: EcosystemDatabase,
  params: {
    ticketCode: string;
    actorUserId: string;
    actorRole: UserRole;
  },
): { ok: boolean; statusCode: number; error?: string; registration?: EventRegistration } {
  const reg = db.eventRegistrations.find((r) => r.ticketCode === params.ticketCode);
  if (!reg) {
    return { ok: false, statusCode: 404, error: "Invalid or unknown ticket code." };
  }

  const event = db.events.find((e) => e.id === reg.eventId);
  if (!event) {
    return { ok: false, statusCode: 404, error: "Associated event not found." };
  }

  const isAssignedOrganiser = event.organiserIds?.includes(params.actorUserId) ?? false;
  if (params.actorRole !== "admin" && !isAssignedOrganiser) {
    return {
      ok: false,
      statusCode: 403,
      error: "Only AVORRIA admins or assigned event organisers can check in attendees.",
    };
  }

  if (reg.status !== "confirmed") {
    return {
      ok: false,
      statusCode: 400,
      error: `Cannot check in ticket with status "${reg.status}".`,
    };
  }
  if (reg.paymentStatus === "refunded" || reg.paymentStatus === "failed") {
    return {
      ok: false,
      statusCode: 400,
      error: "Cannot check in a refunded or failed-payment ticket.",
    };
  }
  if (reg.checkedInAt) {
    return {
      ok: false,
      statusCode: 409,
      error: `Ticket already checked in at ${reg.checkedInAt}.`,
    };
  }

  reg.checkedInAt = new Date().toISOString();
  reg.checkedInBy = params.actorUserId;
  return { ok: true, statusCode: 200, registration: reg };
}
