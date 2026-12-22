import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const db = await readEcosystemDb();
  const regs = db.eventRegistrations;
  const paidRegs = regs.filter((r) => r.paymentStatus === "paid");
  const refundedRegs = regs.filter((r) => r.paymentStatus === "refunded");
  const grossRevenuePence = paidRegs.reduce((s, r) => s + (r.pricePaidPence ?? 0), 0);
  const refundedPence = refundedRegs.reduce((s, r) => s + (r.pricePaidPence ?? 0), 0);
  const directCostsPence = db.events.reduce((s, e) => s + (e.directCostPence ?? 0), 0);
  const checkedInCount = regs.filter((r) => Boolean(r.checkedInAt)).length;
  const confirmedCount = regs.filter((r) => r.status === "confirmed").length;

  return NextResponse.json({
    events: db.events,
    corporateEnquiries: db.corporateEventEnquiries ?? [],
    feedbackCount: (db.eventFeedback ?? []).length,
    analytics: {
      eventsPublished: db.events.filter((e) => e.published).length,
      totalRegistrations: regs.length,
      confirmedRegistrations: confirmedCount,
      waitlistedRegistrations: regs.filter((r) => r.status === "waitlisted").length,
      attendanceRatePercent:
        confirmedCount > 0 ? Math.round((checkedInCount / confirmedCount) * 100) : 0,
      grossTicketRevenuePence: grossRevenuePence,
      refundedPence,
      netTicketRevenuePence: grossRevenuePence - refundedPence,
      directEventCostsPence: directCostsPence,
      netEventContributionPence: grossRevenuePence - refundedPence - directCostsPence,
    },
  });
}

const adminEventActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    title: z.string().trim().min(4).max(140),
    category: z.enum(["workshop-clinic", "ride-out", "suspension-lab", "race-support"]),
    description: z.string().trim().min(10).max(1000),
    eventDate: z.string().min(8),
    location: z.string().trim().min(3).max(140),
    venue: z.string().trim().min(2).max(120),
    capacity: z.number().int().min(1).max(500),
    pricePence: z.number().int().min(0),
    memberExclusive: z.boolean().default(false),
    cancellationPolicy: z.string().trim().min(5).max(300),
    published: z.boolean().default(false),
    directCostPence: z.number().int().min(0).default(0),
  }),
  z.object({
    action: z.literal("cancel"),
    eventId: z.string().min(3),
  }),
  z.object({
    action: z.literal("publish"),
    eventId: z.string().min(3),
  }),
]);

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = adminEventActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid admin event request" }, { status: 400 });
  }

  const db = await readEcosystemDb();
  const payload = parsed.data;

  if (payload.action === "cancel") {
    const evt = db.events.find((e) => e.id === payload.eventId);
    if (!evt) return NextResponse.json({ error: "Event not found" }, { status: 404 });
    evt.status = "cancelled";
    evt.published = false;
    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action: "admin_event_cancelled",
      entityType: "event",
      entityId: evt.id,
    });
    await writeEcosystemDb(db);
    return NextResponse.json({ event: evt });
  }

  if (payload.action === "publish") {
    const evt = db.events.find((e) => e.id === payload.eventId);
    if (!evt) return NextResponse.json({ error: "Event not found" }, { status: 404 });
    if (!evt.venue || !evt.cancellationPolicy) {
      return NextResponse.json(
        { error: "Cannot publish event until venue and cancellation policy are completed." },
        { status: 400 },
      );
    }
    evt.published = true;
    evt.status = "registration_open";
    await writeEcosystemDb(db);
    return NextResponse.json({ event: evt });
  }

  const slug = `${payload.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}-${crypto.randomBytes(2).toString("hex")}`;

  const event = {
    id: `evt-${crypto.randomBytes(3).toString("hex")}`,
    slug,
    title: payload.title,
    category: payload.category,
    description: payload.description,
    imageUrl: "/images/service-performance.jpg",
    eventDate: payload.eventDate,
    location: payload.location,
    venue: payload.venue,
    capacity: payload.capacity,
    pricePence: payload.pricePence,
    memberExclusive: payload.memberExclusive,
    published: payload.published,
    status: (payload.published ? "registration_open" : "draft") as "registration_open" | "draft",
    cancellationPolicy: payload.cancellationPolicy,
    directCostPence: payload.directCostPence,
    ticketTypes: [
      {
        id: `tkt-${crypto.randomBytes(2).toString("hex")}`,
        name: "Standard Pass",
        pricePence: payload.pricePence,
        memberDiscountPercent: 15,
        capacity: payload.capacity,
        memberOnly: payload.memberExclusive,
      },
    ],
    organiserIds: [session.userId],
  };

  db.events.push(event);
  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: "admin_event_created",
    entityType: "event",
    entityId: event.id,
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ event }, { status: 201 });
}
