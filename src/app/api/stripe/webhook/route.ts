import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { recordRefund, settleCheckout, settleReaderPayment } from "@/lib/control/payments";
import { recordInvoiceRefund, settleInvoiceCheckout } from "@/lib/control/invoice-payments";
import { verifyStripeWebhookSignature, type CardPayment, type CheckoutSession } from "@/lib/stripe";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import { allocateServicePlanEntitlement, getMembershipConfigs } from "@/lib/entitlements";
import { MembershipTierId } from "@/types/domain";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const sig = request.headers.get("stripe-signature");

  if (!verifyStripeWebhookSignature(rawBody, sig)) {
    return NextResponse.json({ error: "Invalid Stripe webhook signature" }, { status: 400 });
  }

  // Visits and gift cards. If one can't be saved this fails, so Stripe keeps trying until it is.
  try {
    const { type, data } = JSON.parse(rawBody) as { type: string; data: { object: unknown } };
    if ((type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded") && ((await settleCheckout(data.object as CheckoutSession)) || (await settleInvoiceCheckout(data.object as CheckoutSession)))) return NextResponse.json({ received: true });
    // A card tapped on a reader, in case the phone that asked for it lost its signal.
    if (type === "payment_intent.succeeded" && (await settleReaderPayment(data.object as CardPayment))) return NextResponse.json({ received: true });
    if (type === "charge.refunded") {
      const charge = data.object as { payment_intent?: string | null; amount_refunded?: number; refunded?: boolean; metadata?: Record<string, string> | null };
      if (charge.payment_intent && charge.metadata?.kind === "invoice" && (await recordInvoiceRefund(charge.metadata.invoice, charge.payment_intent, charge.amount_refunded ?? 0))) return NextResponse.json({ received: true });
      if (charge.payment_intent && (await recordRefund(charge.payment_intent, charge.amount_refunded ?? 0, Boolean(charge.refunded)))) return NextResponse.json({ received: true });
    }
  } catch (error) {
    console.error("Payment not recorded", { reason: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "Payment not recorded" }, { status: 500 });
  }

  try {
    const event = JSON.parse(rawBody) as {
      id?: string;
      type: string;
      data: {
        object: {
          id?: string;
          customer?: string;
          subscription?: string;
          parent?: { subscription_details?: { subscription?: string } | null } | null;
          billing_reason?: string;
          amount_paid?: number;
          amount_due?: number;
          metadata?: Record<string, string>;
        };
      };
    };

    const db = await readEcosystemDb();
    db.processedStripeEvents = db.processedStripeEvents ?? [];
    db.invoices = db.invoices ?? [];

    // Idempotent webhook event deduplication
    if (event.id && db.processedStripeEvents.includes(event.id)) {
      return NextResponse.json({ received: true, deduplicated: true });
    }

    const obj = event.data.object;
    const meta = obj.metadata ?? {};
    const userId = meta.userId;
    // Stripe moved this on invoices in 2025. Checkouts still have it at the top.
    const subscription = obj.subscription ?? obj.parent?.subscription_details?.subscription;

    if (event.type === "checkout.session.completed" && userId) {
      if (meta.productType === "membership" && meta.planId) {
        const configs = getMembershipConfigs(db);
        const plan = configs.find((p) => p.id === meta.planId);
        const cycle = meta.billingCycle === "annual" ? "annual" : "monthly";
        const price =
          Number(meta.contractPricePence) ||
          (cycle === "annual" ? plan?.annualPricePence : plan?.monthlyPricePence) ||
          0;
        const nextEnd = new Date();
        nextEnd.setMonth(nextEnd.getMonth() + (cycle === "annual" ? 12 : 1));

        const existing = db.memberships.find((m) => m.userId === userId);
        if (existing) {
          existing.tier = meta.planId as MembershipTierId;
          existing.billingCycle = cycle;
          existing.contractPricePence = price;
          existing.status = "active";
          existing.verifiedPayment = true;
          existing.stripeCustomerId = obj.customer;
          existing.stripeSubscriptionId = obj.subscription;
          existing.promoCodeApplied = meta.promoCode || undefined;
          existing.currentPeriodEnd = nextEnd.toISOString();
          existing.updatedAt = new Date().toISOString();
        } else {
          db.memberships.push({
            id: `mem-${crypto.randomBytes(4).toString("hex")}`,
            userId,
            tier: meta.planId as MembershipTierId,
            billingCycle: cycle,
            contractPricePence: price,
            status: "active",
            verifiedPayment: true,
            stripeCustomerId: obj.customer,
            stripeSubscriptionId: obj.subscription,
            promoCodeApplied: meta.promoCode || undefined,
            currentPeriodEnd: nextEnd.toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }

        db.invoices.push({
          id: `inv-${crypto.randomBytes(4).toString("hex")}`,
          userId,
          stripeInvoiceId: obj.id,
          productType: "membership",
          productName: `${plan?.name ?? meta.planId} (${cycle})`,
          amountPence: price,
          status: "paid",
          createdAt: new Date().toISOString(),
        });
      } else if (meta.productType === "service_plan" && meta.planSlug) {
        const allocated = allocateServicePlanEntitlement(db, {
          userId,
          planSlug: meta.planSlug,
          bicycleId: meta.bicycleId || undefined,
          contractPricePence: Number(meta.contractPricePence) || undefined,
        });
        if (allocated) {
          db.invoices.push({
            id: `inv-${crypto.randomBytes(4).toString("hex")}`,
            userId,
            stripeInvoiceId: obj.id,
            productType: "service_plan",
            productName: `Service Plan: ${meta.planSlug}`,
            amountPence: allocated.contractPricePence ?? 0,
            status: "paid",
            createdAt: new Date().toISOString(),
          });
        }
      }
    } else if (event.type === "invoice.payment_succeeded" && subscription && obj.billing_reason !== "subscription_create") {
      // The first payment is already recorded when the checkout finishes.
      const sub = db.memberships.find((m) => m.stripeSubscriptionId === subscription);
      if (sub) {
        const nextEnd = new Date();
        nextEnd.setMonth(nextEnd.getMonth() + (sub.billingCycle === "annual" ? 12 : 1));
        sub.status = "active";
        sub.verifiedPayment = true;
        sub.currentPeriodEnd = nextEnd.toISOString();
        sub.updatedAt = new Date().toISOString();
        db.invoices.push({
          id: `inv-${crypto.randomBytes(4).toString("hex")}`,
          userId: sub.userId,
          stripeInvoiceId: obj.id,
          productType: "membership",
          productName: `${sub.tier} Renewal`,
          amountPence: obj.amount_paid ?? sub.contractPricePence ?? 0,
          status: "paid",
          createdAt: new Date().toISOString(),
        });
      }
    } else if (event.type === "invoice.payment_failed" && subscription) {
      const sub = db.memberships.find((m) => m.stripeSubscriptionId === subscription);
      if (sub) {
        sub.status = "past_due";
        sub.verifiedPayment = false;
        sub.updatedAt = new Date().toISOString();
        db.invoices.push({
          id: `inv-${crypto.randomBytes(4).toString("hex")}`,
          userId: sub.userId,
          stripeInvoiceId: obj.id,
          productType: "membership",
          productName: `${sub.tier} Payment Failed`,
          amountPence: obj.amount_due ?? sub.contractPricePence ?? 0,
          status: "failed",
          createdAt: new Date().toISOString(),
        });
      }
    } else if (event.type === "customer.subscription.deleted" && obj.id) {
      const sub = db.memberships.find((m) => m.stripeSubscriptionId === obj.id);
      if (sub) {
        sub.status = "cancelled";
        sub.verifiedPayment = false;
        sub.updatedAt = new Date().toISOString();
      }
    }

    if (event.id) {
      db.processedStripeEvents.push(event.id);
    }

    await appendAuditLog(db, {
      actorId: "stripe-webhook",
      actorRole: "system",
      action: `stripe_${event.type}`,
      entityType: "billing",
      entityId: userId ?? subscription ?? obj.id ?? "stripe",
    });
    await writeEcosystemDb(db);

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Webhook processing error" }, { status: 400 });
  }
}
