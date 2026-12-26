import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { createStripeCheckoutSession, endSubscription, isStripeConfigured } from "@/lib/stripe";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  getMembershipConfigs,
  getServicePlanConfigs,
  getUserEntitlementSummary,
} from "@/lib/entitlements";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const db = await readEcosystemDb();
  const membership = db.memberships.find((m) => m.userId === session.userId) ?? null;
  const servicePlans = db.servicePlanEntitlements.filter((s) => s.userId === session.userId);
  const invoices = (db.invoices ?? []).filter((i) => i.userId === session.userId);
  const entitlementSummary = getUserEntitlementSummary(db, session.userId);

  return NextResponse.json({
    membership,
    servicePlans,
    invoices,
    entitlementSummary,
    stripeConfigured: isStripeConfigured(),
  });
}

const subscribeSchema = z.object({
  action: z.enum(["subscribe", "cancel", "downgrade_to_free"]).default("subscribe"),
  productType: z.enum(["membership", "service_plan"]).default("membership"),
  planId: z.string().min(2).optional(),
  billingCycle: z.enum(["free", "monthly", "annual"]).default("monthly"),
  bicycleId: z.string().optional(),
  promoCode: z.string().trim().max(40).optional(),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = subscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid subscription request" }, { status: 400 });
  }

  let db = await readEcosystemDb();
  const leaving = parsed.data.action !== "subscribe" || (parsed.data.productType === "membership" && parsed.data.planId === "avorria-free");
  const current = db.memberships.find((m) => m.userId === session.userId);

  if (current?.stripeSubscriptionId && current.status !== "cancelled") {
    if (leaving) {
      // Stop the charges before saying it's cancelled. If Stripe can't confirm it, nothing changes here.
      try {
        await endSubscription(current.stripeSubscriptionId);
      } catch {
        return NextResponse.json({ error: "We couldn't cancel your membership. Nothing has changed. Try again in a minute." }, { status: 502 });
      }
      // Stripe's own message about this may have been saved while we waited.
      db = await readEcosystemDb();
    } else if (parsed.data.productType === "membership") {
      return NextResponse.json({ error: "You already have a paid membership. Cancel it before choosing another, so you aren't charged twice." }, { status: 409 });
    }
  }

  if (parsed.data.action === "cancel" || parsed.data.action === "downgrade_to_free") {
    const existing = db.memberships.find((m) => m.userId === session.userId);
    if (existing) {
      if (parsed.data.action === "downgrade_to_free") {
        existing.tier = "avorria-free";
        existing.billingCycle = "free";
        existing.status = "active";
        existing.verifiedPayment = true;
        existing.contractPricePence = 0;
        // Or Stripe's message that the old one ended would cancel the free one too.
        existing.stripeSubscriptionId = undefined;
      } else {
        existing.status = "cancelled";
        existing.verifiedPayment = false;
      }
      existing.updatedAt = new Date().toISOString();
      await appendAuditLog(db, {
        actorId: session.userId,
        actorRole: session.role,
        action: `membership_${parsed.data.action}`,
        entityType: "membership",
        entityId: existing.id,
      });
      await writeEcosystemDb(db);
    }
    return NextResponse.json({ ok: true, membership: existing ?? null });
  }

  const promo = parsed.data.promoCode
    ? (db.promoCodes ?? []).find(
        (p) =>
          p.active &&
          p.code.toUpperCase() === parsed.data.promoCode?.toUpperCase() &&
          (p.appliesTo === "all" || p.appliesTo === parsed.data.productType),
      )
    : undefined;

  if (parsed.data.productType === "membership") {
    const configs = getMembershipConfigs(db);
    const plan = configs.find((p) => p.id === parsed.data.planId);
    if (!plan) {
      return NextResponse.json({ error: "Unknown membership tier" }, { status: 404 });
    }

    if (plan.id === "avorria-free") {
      const existing = db.memberships.find((m) => m.userId === session.userId);
      if (existing) {
        existing.tier = "avorria-free";
        existing.billingCycle = "free";
        existing.contractPricePence = 0;
        existing.stripeSubscriptionId = undefined;
        existing.status = "active";
        existing.verifiedPayment = true;
        existing.updatedAt = new Date().toISOString();
      } else {
        db.memberships.push({
          id: `mem-${crypto.randomBytes(4).toString("hex")}`,
          userId: session.userId,
          tier: "avorria-free",
          billingCycle: "free",
          contractPricePence: 0,
          status: "active",
          verifiedPayment: true,
          currentPeriodEnd: "2099-12-31T23:59:59Z",
          updatedAt: new Date().toISOString(),
        });
      }
      await appendAuditLog(db, {
        actorId: session.userId,
        actorRole: session.role,
        action: "membership_activated_free",
        entityType: "membership",
        entityId: plan.id,
      });
      await writeEcosystemDb(db);
      return NextResponse.json({ activated: true, tier: "avorria-free" });
    }

    const baseAmount =
      parsed.data.billingCycle === "annual" ? plan.annualPricePence : plan.monthlyPricePence;
    const discountedAmount = promo
      ? Math.round(baseAmount * ((100 - promo.discountPercent) / 100))
      : baseAmount;

    const checkout = await createStripeCheckoutSession({
      customerEmail: session.email,
      productName: `${plan.name} (${parsed.data.billingCycle})`,
      unitAmountPence: discountedAmount,
      mode: "subscription",
      interval: parsed.data.billingCycle === "annual" ? "year" : "month",
      successUrl: `${request.nextUrl.origin}/account?billing=success`,
      cancelUrl: `${request.nextUrl.origin}/memberships?billing=cancelled`,
      metadata: {
        userId: session.userId,
        productType: "membership",
        planId: plan.id,
        billingCycle: parsed.data.billingCycle,
        contractPricePence: String(discountedAmount),
        promoCode: promo?.code ?? "",
      },
    });

    if (!checkout.configured) {
      return NextResponse.json(
        {
          activated: false,
          stripeConfigured: false,
          error: checkout.reason,
        },
        { status: 402 },
      );
    }

    return NextResponse.json({ checkoutUrl: checkout.checkoutUrl });
  }

  // Service Plan
  const spConfigs = getServicePlanConfigs(db);
  const sp = spConfigs.find((s) => s.slug === parsed.data.planId);
  if (!sp) {
    return NextResponse.json({ error: "Unknown service plan" }, { status: 404 });
  }

  const baseAmount =
    parsed.data.billingCycle === "annual" ? sp.annualPricePence : sp.monthlyPricePence;
  const discountedAmount = promo
    ? Math.round(baseAmount * ((100 - promo.discountPercent) / 100))
    : baseAmount;

  const checkout = await createStripeCheckoutSession({
    customerEmail: session.email,
    productName: `${sp.name} Service Plan`,
    unitAmountPence: discountedAmount,
    mode: "subscription",
    interval: parsed.data.billingCycle === "annual" ? "year" : "month",
    successUrl: `${request.nextUrl.origin}/account?plan=success`,
    cancelUrl: `${request.nextUrl.origin}/service-plans?plan=cancelled`,
    metadata: {
      userId: session.userId,
      productType: "service_plan",
      planSlug: sp.slug,
      bicycleId: parsed.data.bicycleId ?? "",
      contractPricePence: String(discountedAmount),
    },
  });

  if (!checkout.configured) {
    return NextResponse.json(
      {
        activated: false,
        stripeConfigured: false,
        error: checkout.reason,
      },
      { status: 402 },
    );
  }

  return NextResponse.json({ checkoutUrl: checkout.checkoutUrl });
}
