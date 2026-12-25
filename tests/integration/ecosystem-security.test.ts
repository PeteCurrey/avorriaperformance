import { describe, it, expect } from "vitest";
import crypto from "crypto";
import { NextRequest } from "next/server";
import { GET as getPassportById } from "@/app/api/passports/[id]/route";
import { GET as getAdminOverview } from "@/app/api/admin/overview/route";
import { GET as getFleet } from "@/app/api/fleet/route";
import { GET as getEngineerJobs } from "@/app/api/engineer/jobs/route";
import { POST as postAi } from "@/app/api/ai/route";
import { POST as postStripeWebhook } from "@/app/api/stripe/webhook/route";
import { runAiIntelligence } from "@/lib/ai-engine";
import { signSessionToken, verifySessionToken } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";

describe("Ecosystem security, permissions, QR passport, AI & payment lifecycle", () => {
  it("signs and verifies session tokens securely", () => {
    const token = signSessionToken({
      userId: "usr-1",
      email: "rider@avorria.co.uk",
      name: "Alex",
      role: "customer",
    });
    const verified = verifySessionToken(token);
    expect(verified?.userId).toBe("usr-1");
    expect(verifySessionToken(`${token}tampered`)).toBeNull();
  });

  it("redacts private fields on unauthenticated public QR passport API", async () => {
    const req = new NextRequest("http://localhost:3000/api/passports/AV-BIKE-1001");
    const res = await getPassportById(req, { params: Promise.resolve({ id: "AV-BIKE-1001" }) });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.visibility).toBe("public_redacted");
    expect(json.passport.serialNumberMasked).toBeUndefined();
    expect(json.passport.ownerId).toBeUndefined();
    expect(json.passport.make).toBe("Factor");
  });

  it("blocks unauthenticated access to admin, fleet, and engineer APIs", async () => {
    const adminRes = await getAdminOverview();
    expect(adminRes.status).toBe(403);

    const fleetRes = await getFleet(new NextRequest("http://localhost:3000/api/fleet"));
    expect(fleetRes.status).toBe(401);

    const techRes = await getEngineerJobs();
    expect(techRes.status).toBe(403);
  });

  it("separates confirmed facts from possible causes and flags safety risks in AI engine", async () => {
    const db = await readEcosystemDb();
    const bike = db.passports[0];
    const provider = new (await import("@/lib/ai/provider")).DeterministicGroundedProvider();
    const result = await provider.generate({
      assistantType: "bike-doctor",
      prompt: "My rear hydraulic brake lever feels spongy and I think there is a carbon crack",
      context: {
        passport: bike,
        cyclingProfile: null,
        membershipTier: "avorria-free",
        remainingPlanVisits: 0,
        recentBookings: [],
      },
    });
    expect(result.confirmedFactsFromRecord.length).toBeGreaterThan(0);
    expect(result.possibleCauses.length).toBeGreaterThan(0);
    expect(result.safetyWarning).toContain("stop riding immediately");
    expect(result.escalateToTechnician).toBe(true);
  });

  it("rejects unauthenticated AI API calls with 401", async () => {
    const req = new NextRequest("http://localhost:3000/api/ai", {
      method: "POST",
      body: JSON.stringify({
        assistantType: "suspension-advisor",
        prompt: "Setup sag for rocky Peak District trails",
      }),
    });
    const res = await postAi(req);
    expect(res.status).toBe(401);
  });

  it("rejects unsigned Stripe webhook calls and accepts valid HMAC signatures", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/stripe/webhook", {
      method: "POST",
      body: JSON.stringify({ type: "checkout.session.completed" }),
    });
    const badRes = await postStripeWebhook(badReq);
    expect(badRes.status).toBe(400);

    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_avorria";
    const payload = JSON.stringify({
      type: "checkout.session.completed",
      data: { object: { metadata: {} } },
    });
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = crypto
      .createHmac("sha256", "whsec_test_avorria")
      .update(`${ts}.${payload}`)
      .digest("hex");

    const goodReq = new NextRequest("http://localhost:3000/api/stripe/webhook", {
      method: "POST",
      headers: { "stripe-signature": `t=${ts},v1=${sig}` },
      body: payload,
    });
    const goodRes = await postStripeWebhook(goodReq);
    expect(goodRes.status).toBe(200);
    delete process.env.STRIPE_WEBHOOK_SECRET;
  });
});
