import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import { getMembershipConfigs, getServicePlanConfigs } from "@/lib/entitlements";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const db = await readEcosystemDb();
  const invoices = db.invoices ?? [];
  const collectedPence = invoices
    .filter((i) => i.status === "paid")
    .reduce((s, i) => s + i.amountPence, 0);
  const failedPence = invoices
    .filter((i) => i.status === "failed" || i.status === "past_due")
    .reduce((s, i) => s + i.amountPence, 0);

  const activePaidMemberships = db.memberships.filter(
    (m) => m.verifiedPayment && m.status === "active" && m.tier !== "avorria-free",
  );
  const contractedMrrPence = activePaidMemberships.reduce((s, m) => {
    const price = m.contractPricePence ?? 0;
    return s + (m.billingCycle === "annual" ? Math.round(price / 12) : price);
  }, 0);

  const totalAllocatedVisits = db.servicePlanEntitlements.reduce(
    (s, e) => s + e.includedVisitsTotal,
    0,
  );
  const totalRedeemedVisits = db.servicePlanEntitlements.reduce(
    (s, e) => s + e.includedVisitsUsed,
    0,
  );

  return NextResponse.json({
    revenue: {
      collectedSubscriptionRevenuePence: collectedPence,
      contractedMrrPence,
      contractedArrPence: contractedMrrPence * 12,
      projectedBookingPipelinePence: db.bookings.reduce((s, b) => s + b.estimatedTotalPence, 0),
      failedPaymentsPence: failedPence,
    },
    entitlementUtilisation: {
      totalAllocatedVisits,
      totalRedeemedVisits,
      utilisationPercent:
        totalAllocatedVisits > 0
          ? Math.round((totalRedeemedVisits / totalAllocatedVisits) * 100)
          : 0,
    },
    membershipConfigs: getMembershipConfigs(db),
    servicePlanConfigs: getServicePlanConfigs(db),
    promoCodes: db.promoCodes ?? [],
  });
}

const commercialUpdateSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_membership_price"),
    tierId: z.enum(["avorria-free", "avorria-plus", "avorria-performance"]),
    monthlyPricePence: z.number().int().min(0),
    annualPricePence: z.number().int().min(0),
  }),
  z.object({
    action: z.literal("create_promo"),
    code: z.string().trim().min(3).max(32),
    discountPercent: z.number().int().min(1).max(90),
    appliesTo: z.enum(["membership", "service_plan", "all"]),
  }),
]);

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = commercialUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid commercial update" }, { status: 400 });
  }

  const db = await readEcosystemDb();

  const payload = parsed.data;
  if (payload.action === "update_membership_price") {
    const configs = [...getMembershipConfigs(db)];
    const target = configs.find((c) => c.id === payload.tierId);
    if (!target) {
      return NextResponse.json({ error: "Tier not found" }, { status: 404 });
    }
    target.monthlyPricePence = payload.monthlyPricePence;
    target.annualPricePence = payload.annualPricePence;
    db.membershipPlanConfigs = configs;

    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action: "admin_membership_pricing_updated",
      entityType: "membership_plan",
      entityId: target.id,
      metadata: {
        monthlyPricePence: target.monthlyPricePence,
        annualPricePence: target.annualPricePence,
        note: "Existing active contracts retain their original contractPricePence.",
      },
    });
    await writeEcosystemDb(db);
    return NextResponse.json({ ok: true, membershipConfigs: configs });
  }

  const code = payload.code.toUpperCase();
  db.promoCodes = db.promoCodes ?? [];
  db.promoCodes.push({
    code,
    discountPercent: payload.discountPercent,
    appliesTo: payload.appliesTo,
    active: true,
  });
  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: "admin_promo_created",
    entityType: "promo_code",
    entityId: code,
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ ok: true, promoCodes: db.promoCodes }, { status: 201 });
}
