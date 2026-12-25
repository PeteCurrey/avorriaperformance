import crypto from "crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const who = vi.hoisted(() => ({ userId: "", email: "rider@example.test", role: "customer" }));
vi.mock("@/lib/auth", async (original) => ({ ...(await original<typeof import("@/lib/auth")>()), getCurrentSession: async () => who }));

import { POST as webhook } from "@/app/api/stripe/webhook/route";
import { POST as subscriptions } from "@/app/api/subscriptions/route";
import { readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";

const SECRET = "whsec_test_only";
let sub = "";
const mine = async () => (await readEcosystemDb()).memberships.find((m) => m.userId === who.userId)!;
const ask = (body: object) => subscriptions(new NextRequest("http://localhost/api/subscriptions", { method: "POST", body: JSON.stringify(body) }));
function send(type: string, object: object) {
  const body = JSON.stringify({ id: `evt_${crypto.randomUUID()}`, type, data: { object } });
  const ts = Math.floor(Date.now() / 1000);
  return webhook(new NextRequest("http://localhost/api/stripe/webhook", { method: "POST", headers: { "stripe-signature": `t=${ts},v1=${crypto.createHmac("sha256", SECRET).update(`${ts}.${body}`).digest("hex")}` }, body }));
}
/** Stands in for Stripe, and lists what it was asked to do. */
function stripeSays(status: string | null) {
  const calls: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    calls.push(`${init.method} ${new URL(url).pathname}`);
    return status ? new Response(JSON.stringify({ id: sub, status })) : new Response("{}", { status: 500 });
  }));
  return calls;
}

beforeEach(async () => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_not_real");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET);
  who.userId = `user-${crypto.randomUUID()}`;
  sub = `sub_${crypto.randomUUID()}`;
  const db = await readEcosystemDb();
  db.memberships.push({ id: `mem-${who.userId}`, userId: who.userId, tier: "avorria-plus", billingCycle: "monthly", contractPricePence: 1999, status: "active", verifiedPayment: true, stripeSubscriptionId: sub, currentPeriodEnd: "2027-01-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z" });
  await writeEcosystemDb(db);
});
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  const db = await readEcosystemDb();
  db.memberships = db.memberships.filter((m) => m.userId !== who.userId);
  db.invoices = (db.invoices ?? []).filter((i) => i.userId !== who.userId);
  await writeEcosystemDb(db);
});

describe("paid memberships", () => {
  it("stop being charged when they're cancelled", async () => {
    const calls = stripeSays("active");
    expect((await ask({ action: "cancel" })).status).toBe(200);
    expect(calls).toEqual([`GET /v1/subscriptions/${sub}`, `DELETE /v1/subscriptions/${sub}`]);
    expect((await mine()).status).toBe("cancelled");
  });
  it("aren't shown as cancelled if Stripe can't confirm it", async () => {
    stripeSays(null);
    expect((await ask({ action: "cancel" })).status).toBe(502);
    expect((await mine()).status).toBe("active");
  });
  it("can be swapped for the free one, which stays on", async () => {
    for (const body of [{ action: "downgrade_to_free" }, { planId: "avorria-free" }]) {
      const db = await readEcosystemDb();
      Object.assign(db.memberships.find((m) => m.userId === who.userId)!, { tier: "avorria-plus", stripeSubscriptionId: sub });
      await writeEcosystemDb(db);
      const calls = stripeSays("active");
      expect((await ask(body)).status).toBe(200);
      expect(calls).toHaveLength(2);
      await send("customer.subscription.deleted", { id: sub });
      expect(await mine()).toMatchObject({ tier: "avorria-free", status: "active" });
    }
  });
  it("can't be bought twice", async () => {
    const calls = stripeSays("active");
    expect((await ask({ planId: "avorria-plus" })).status).toBe(409);
    expect(calls).toEqual([]);
  });
  it("follow renewals and failed payments, the way Stripe sends them now", async () => {
    const invoice = (over: object) => ({ id: `in_${crypto.randomUUID()}`, parent: { subscription_details: { subscription: sub } }, amount_paid: 1999, amount_due: 1999, billing_reason: "subscription_cycle", ...over });
    const bills = async () => (await readEcosystemDb()).invoices!.filter((i) => i.userId === who.userId).map((i) => i.status);
    await send("invoice.payment_succeeded", invoice({ billing_reason: "subscription_create" }));
    expect(await bills()).toEqual([]);
    await send("invoice.payment_failed", invoice({}));
    expect((await mine()).status).toBe("past_due");
    await send("invoice.payment_succeeded", invoice({}));
    expect((await mine()).status).toBe("active");
    expect((await bills()).sort()).toEqual(["failed", "paid"]);
  });
});
