import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  cancelUserEventRegistration,
  getConfirmedSeatsCount,
  registerUserForEvent,
} from "@/lib/events/service";

export async function GET(request: NextRequest) {
  const category = request.nextUrl.searchParams.get("category");
  const location = request.nextUrl.searchParams.get("location")?.toLowerCase();

  const db = await readEcosystemDb();
  const published = db.events.filter((e) => {
    if (!e.published || e.status === "archived") return false;
    if (category && e.category !== category) return false;
    if (location && !e.location.toLowerCase().includes(location)) return false;
    return true;
  });

  const enriched = published.map((evt) => {
    const confirmedCount = getConfirmedSeatsCount(db, evt.id);
    const waitlistCount = db.eventRegistrations.filter(
      (r) => r.eventId === evt.id && r.status === "waitlisted",
    ).length;
    return {
      ...evt,
      confirmedCount,
      waitlistCount,
      spotsRemaining: Math.max(0, evt.capacity - confirmedCount),
    };
  });

  return NextResponse.json({ events: enriched });
}

const registerEventSchema = z.object({
  eventId: z.string().min(2),
  action: z.enum(["register", "cancel"]).default("register"),
  ticketTypeId: z.string().optional(),
  quantity: z.number().int().min(1).max(10).default(1),
  passportId: z.string().optional(),
  promoCode: z.string().trim().max(32).optional(),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to register for events" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = registerEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid event request" }, { status: 400 });
  }

  const db = await readEcosystemDb();

  if (parsed.data.action === "cancel") {
    const res = await cancelUserEventRegistration(db, {
      eventId: parsed.data.eventId,
      userId: session.userId,
    });
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: res.statusCode });
    }
    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action: "event_registration_cancelled",
      entityType: "event",
      entityId: parsed.data.eventId,
      metadata: { promotedRegistrationId: res.promotedRegistrationId ?? null },
    });
    await writeEcosystemDb(db);
    return NextResponse.json({
      registration: res.registration,
      promotedRegistrationId: res.promotedRegistrationId,
    });
  }

  const res = await registerUserForEvent(db, {
    eventId: parsed.data.eventId,
    userId: session.userId,
    userName: session.name,
    userRole: session.role,
    ticketTypeId: parsed.data.ticketTypeId,
    quantity: parsed.data.quantity,
    passportId: parsed.data.passportId,
    promoCode: parsed.data.promoCode,
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.statusCode });
  }

  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: `event_${res.registration!.status}`,
    entityType: "event",
    entityId: parsed.data.eventId,
    metadata: { ticketCode: res.registration!.ticketCode ?? null },
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ registration: res.registration }, { status: res.statusCode });
}
