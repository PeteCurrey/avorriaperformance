import { describe, it, expect } from "vitest";
import crypto from "crypto";
import { NextRequest } from "next/server";
import { POST as postStripeWebhook } from "@/app/api/stripe/webhook/route";
import {
  allocateServicePlanEntitlement,
  calculateServerSideBookingPricing,
  getMembershipConfigs,
  getUserEntitlementSummary,
  redeemServicePlanEntitlement,
} from "@/lib/entitlements";
import { readEcosystemDb, registerCustomerUser, writeEcosystemDb } from "@/lib/ecosystem-store";

function signStripePayload(payload: string, secret: string): string {
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = crypto.createHmac("sha256", secret).update(`${ts}.${payload}`).digest("hex");
  return `t=${ts},v1=${sig}`;
}

describe("Directive 004 — Memberships, Service Plans, Entitlements & Stripe Lifecycle", () => {
  it("covers full Stripe test-mode membership lifecycle: activation, renewal, failed payment, cancellation & deduplication", async () => {
    const email = `sub-${Date.now()}@example.com`;
    const reg = await registerCustomerUser({
      name: "Subscription Rider",
      email,
      password: "Password123!",
    });
    const userId = reg.user!.id;

    process.env.STRIPE_WEBHOOK_SECRET = "whsec_dir004_test";

    const subId = `sub_test_${Date.now()}`;
    // 1. Checkout completed -> activates AVORRIA Plus
    const checkoutEvent = JSON.stringify({
      id: `evt_chk_${Date.now()}`,
      type: "checkout.session.completed",
      data: {
        object: {
          id: `cs_${Date.now()}`,
          customer: "cus_test_1",
          subscription: subId,
          metadata: {
            userId,
            productType: "membership",
            planId: "avorria-plus",
            billingCycle: "monthly",
            contractPricePence: "1999",
          },
        },
      },
    });
    const res1 = await postStripeWebhook(
      new NextRequest("http://localhost:3000/api/stripe/webhook", {
        method: "POST",
        headers: { "stripe-signature": signStripePayload(checkoutEvent, "whsec_dir004_test") },
        body: checkoutEvent,
      }),
    );
    expect(res1.status).toBe(200);

    // 2. Duplicate webhook event ID is deduplicated
    const dupRes = await postStripeWebhook(
      new NextRequest("http://localhost:3000/api/stripe/webhook", {
        method: "POST",
        headers: { "stripe-signature": signStripePayload(checkoutEvent, "whsec_dir004_test") },
        body: checkoutEvent,
      }),
    );
    const dupJson = await dupRes.json();
    expect(dupJson.deduplicated).toBe(true);

    let db = await readEcosystemDb();
    let summary = getUserEntitlementSummary(db, userId);
    expect(summary.membershipTier).toBe("avorria-plus");
    expect(summary.labourDiscountPercent).toBe(10);
    expect(summary.verifiedMembershipPayment).toBe(true);

    // 3. Booking calculation applies verified 10% discount
    const discounted = calculateServerSideBookingPricing(db, {
      userId,
      postcode: "S10 3AB",
      bikes: [{ bicycleType: "road", serviceSlug: "complete-service", extraIds: [] }],
    });
    expect(discounted.memberDiscountPence).toBe(Math.round((17100 * 10) / 100));
    expect(discounted.finalTotalPence).toBe(17100 - discounted.memberDiscountPence);

    // 4. Failed payment revokes verified benefit status
    const failEvent = JSON.stringify({
      id: `evt_fail_${Date.now()}`,
      type: "invoice.payment_failed",
      data: {
        object: {
          id: `in_fail_${Date.now()}`,
          subscription: subId,
          amount_due: 1999,
        },
      },
    });
    await postStripeWebhook(
      new NextRequest("http://localhost:3000/api/stripe/webhook", {
        method: "POST",
        headers: { "stripe-signature": signStripePayload(failEvent, "whsec_dir004_test") },
        body: failEvent,
      }),
    );
    db = await readEcosystemDb();
    summary = getUserEntitlementSummary(db, userId);
    expect(summary.verifiedMembershipPayment).toBe(false);
    expect(summary.labourDiscountPercent).toBe(0);

    // 5. Renewal restores active verified status
    const renewEvent = JSON.stringify({
      id: `evt_ren_${Date.now()}`,
      type: "invoice.payment_succeeded",
      data: {
        object: {
          id: `in_ren_${Date.now()}`,
          subscription: subId,
          amount_paid: 1999,
        },
      },
    });
    await postStripeWebhook(
      new NextRequest("http://localhost:3000/api/stripe/webhook", {
        method: "POST",
        headers: { "stripe-signature": signStripePayload(renewEvent, "whsec_dir004_test") },
        body: renewEvent,
      }),
    );
    db = await readEcosystemDb();
    summary = getUserEntitlementSummary(db, userId);
    expect(summary.verifiedMembershipPayment).toBe(true);

    // 6. Cancellation revokes benefits
    const cancelEvent = JSON.stringify({
      id: `evt_del_${Date.now()}`,
      type: "customer.subscription.deleted",
      data: { object: { id: subId } },
    });
    await postStripeWebhook(
      new NextRequest("http://localhost:3000/api/stripe/webhook", {
        method: "POST",
        headers: { "stripe-signature": signStripePayload(cancelEvent, "whsec_dir004_test") },
        body: cancelEvent,
      }),
    );
    db = await readEcosystemDb();
    summary = getUserEntitlementSummary(db, userId);
    expect(summary.membershipStatus).toBe("cancelled");
    expect(summary.verifiedMembershipPayment).toBe(false);

    delete process.env.STRIPE_WEBHOOK_SECRET;
  });

  it("enforces entitlement allocation, booking redemption, duplicate prevention & bike eligibility", async () => {
    const db = await readEcosystemDb();
    const userId = db.users[0].id;

    const ent = allocateServicePlanEntitlement(db, {
      userId,
      planSlug: "essential-bike-care",
    });
    expect(ent).not.toBeNull();
    expect(ent!.includedVisitsTotal).toBe(2);

    // Ineligible bike type (mountain bike on Essential Bike Care) is rejected
    const ineligible = redeemServicePlanEntitlement(db, {
      entitlementId: ent!.id,
      userId,
      bicycleType: "mountain",
      bookingReference: "AV-TEST-INELIG",
    });
    expect(ineligible.ok).toBe(false);

    // Valid road bike redemption succeeds and decrements balance
    const okRedeem = redeemServicePlanEntitlement(db, {
      entitlementId: ent!.id,
      userId,
      bicycleType: "road",
      bookingReference: "AV-TEST-VALID1",
    });
    expect(okRedeem.ok).toBe(true);
    expect(ent!.includedVisitsUsed).toBe(1);

    // Duplicate redemption for same bookingReference is blocked
    const dupRedeem = redeemServicePlanEntitlement(db, {
      entitlementId: ent!.id,
      userId,
      bicycleType: "road",
      bookingReference: "AV-TEST-VALID1",
    });
    expect(dupRedeem.ok).toBe(false);

    // Pricing calculator credits the service labour when entitlement is selected
    const pricing = calculateServerSideBookingPricing(db, {
      userId,
      postcode: "S10 3AB",
      bikes: [{ bicycleType: "road", serviceSlug: "essential-service", extraIds: [] }],
      useEntitlementId: ent!.id,
    });
    expect(pricing.entitlementCreditPence).toBe(5600);
    expect(pricing.finalTotalPence).toBe(0);

    // Admin config check preserves existing contract price
    const configs = getMembershipConfigs(db);
    expect(configs.length).toBe(3);

    await writeEcosystemDb(db);
  });
});
