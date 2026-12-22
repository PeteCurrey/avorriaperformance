import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import { SERVICE_CATALOGUE } from "@/data/services";
import { MEMBERSHIP_PLANS } from "@/data/memberships";
import { SERVICE_PLANS } from "@/data/service-plans";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const db = await readEcosystemDb();

  const customers = db.users.filter((u) => u.role === "customer");
  const paidMemberships = db.memberships.filter(
    (m) => m.verifiedPayment && m.status === "active" && m.tier !== "avorria-free",
  );
  const collectedFleetPence = db.fleets.reduce((s, f) => s + f.collectedSpendPence, 0);
  const projectedFleetContractPence = db.fleets.reduce((s, f) => s + f.annualContractPence, 0);
  const projectedBookingPipelinePence = db.bookings.reduce(
    (s, b) => s + b.estimatedTotalPence,
    0,
  );
  const collectedServicePence = db.bookings
    .filter((b) => b.paymentStatus === "paid")
    .reduce((s, b) => s + b.estimatedTotalPence, 0);

  return NextResponse.json({
    commercialMetrics: {
      totalCustomers: customers.length,
      activeRegisteredBikes: db.passports.length,
      repeatCustomers: customers.filter(
        (c) => db.passports.filter((p) => p.ownerId === c.id).length > 1,
      ).length,
      activePaidMemberships: paidMemberships.length,
      freeMemberships: db.memberships.filter((m) => m.tier === "avorria-free").length,
      collectedMrrPence: 0,
      collectedArrPence: 0,
      collectedServiceRevenuePence: collectedServicePence,
      collectedFleetRevenuePence: collectedFleetPence,
      projectedFleetContractPence,
      projectedBookingPipelinePence,
      totalBookings: db.bookings.length,
      totalCommercialEnquiries: db.enquiries.length,
      totalEvents: db.events.length,
      totalAuditLogs: db.auditLogs.length,
    },
    catalogueCount: SERVICE_CATALOGUE.length,
    membershipTiers: MEMBERSHIP_PLANS.length,
    servicePlansCount: SERVICE_PLANS.length,
    recentBookings: db.bookings.slice(-10).reverse(),
    recentEnquiries: db.enquiries.slice(-10).reverse(),
    events: db.events,
    auditLogs: db.auditLogs.slice(-15).reverse(),
  });
}

const createEventSchema = z.object({
  title: z.string().trim().min(4).max(140),
  category: z.enum(["workshop-clinic", "ride-out", "suspension-lab", "race-support"]),
  description: z.string().trim().min(10).max(1000),
  eventDate: z.string().min(8),
  location: z.string().trim().min(3).max(140),
  capacity: z.number().int().min(1).max(500),
  pricePence: z.number().int().min(0).max(50000),
  memberExclusive: z.boolean().default(false),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = createEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid event payload" }, { status: 400 });
  }

  const db = await readEcosystemDb();
  const slug = parsed.data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const event = {
    id: `evt-${crypto.randomBytes(3).toString("hex")}`,
    slug: `${slug}-${crypto.randomBytes(2).toString("hex")}`,
    ...parsed.data,
    imageUrl: "/images/service-performance.jpg",
    published: true,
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
