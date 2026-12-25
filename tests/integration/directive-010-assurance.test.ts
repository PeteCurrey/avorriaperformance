import { describe, it, expect, vi, afterEach } from "vitest";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { NextRequest } from "next/server";
import * as authModule from "@/lib/auth";
import { readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  completeJobAndUpdatePassport,
  createJobsFromOrigin,
  createJobVariation,
  decideJobVariation,
  recordInspectionOutcome,
  scheduleEngineeringJob,
  submitQualityReview,
  transitionJobStatus,
} from "@/lib/operations/jobs";
import { allocateInventoryToJob } from "@/lib/operations/inventory";
import { buildUnifiedCommercialReport } from "@/lib/intelligence/financial-engine";
import { GET as getIntelligence } from "@/app/api/admin/intelligence/route";
import { GET as getOperationsJobs } from "@/app/api/operations/jobs/route";
import { GET as getAccountJobs } from "@/app/api/account/jobs/route";
import { POST as postStripeWebhook } from "@/app/api/stripe/webhook/route";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Directive 010 — Database Migration, Security, Concurrency, Webhook & Reconciliation Assurance", () => {
  it("validates chronological migration chain 0001-0009 and non-destructive SQL structure", async () => {
    const migrationsDir = path.join(process.cwd(), "supabase", "migrations");
    const files = (await fs.readdir(migrationsDir)).filter((f) => f.endsWith(".sql")).sort();
    expect(files).toEqual([
      "0001_avorria_core_schema.sql",
      "0002_avorria_ecosystem_schema.sql",
      "0003_digital_bike_identity.sql",
      "0004_recurring_revenue_entitlements.sql",
      "0005_ai_cycling_intelligence.sql",
      "0006_fleet_management_ecosystem.sql",
      "0007_events_and_ticketing.sql",
      "0008_operations_and_workshop.sql",
      "0009_commercial_intelligence.sql",
      "0010_database_security_and_integrity.sql",
      "0011_security_definer_and_search_path_hardening.sql",
      "0012_intake_requests.sql",
      "0013_control_room.sql",
      "0014_accounts_and_field.sql",
      "0015_fleet_tags_and_offers.sql",
      "0016_gift_cards_and_times.sql",
      "0017_business_management.sql",
    ]);

    for (const file of files) {
      const sql = await fs.readFile(path.join(migrationsDir, file), "utf8");
      const nonCommentLines = sql
        .split("\n")
        .filter((l) => !l.trim().startsWith("--"))
        .join("\n")
        .toLowerCase();
      expect(nonCommentLines).not.toContain("drop table");
      expect(nonCommentLines).not.toContain("truncate ");
    }

    const sql0009 = await fs.readFile(
      path.join(migrationsDir, "0009_commercial_intelligence.sql"),
      "utf8",
    );
    expect(sql0009).toContain("idempotency_key text unique not null");
    expect(sql0009).toContain("enable row level security");
  });

  it("enforces role-based API access matrix and strips confidential fields from customer job views", async () => {
    // 1. Unauthenticated caller
    vi.spyOn(authModule, "getCurrentSession").mockResolvedValueOnce(null);
    expect((await getIntelligence(new NextRequest("http://localhost:3000/api/admin/intelligence"))).status).toBe(403);

    vi.spyOn(authModule, "getCurrentSession").mockResolvedValueOnce(null);
    expect((await getOperationsJobs(new NextRequest("http://localhost:3000/api/operations/jobs"))).status).toBe(403);

    vi.spyOn(authModule, "getCurrentSession").mockResolvedValueOnce(null);
    expect((await getAccountJobs()).status).toBe(401);

    // 2. Customer caller
    vi.spyOn(authModule, "getCurrentSession").mockResolvedValueOnce({
      userId: "usr-customer-1",
      email: "alex@example.com",
      name: "Alex Mercer",
      role: "customer",
      exp: Date.now() + 3600_000,
    });
    expect((await getIntelligence(new NextRequest("http://localhost:3000/api/admin/intelligence"))).status).toBe(403);

    vi.spyOn(authModule, "getCurrentSession").mockResolvedValueOnce({
      userId: "usr-customer-1",
      email: "alex@example.com",
      name: "Alex Mercer",
      role: "customer",
      exp: Date.now() + 3600_000,
    });
    expect((await getOperationsJobs(new NextRequest("http://localhost:3000/api/operations/jobs"))).status).toBe(403);

    vi.spyOn(authModule, "getCurrentSession").mockResolvedValueOnce({
      userId: "usr-customer-1",
      email: "alex@example.com",
      name: "Alex Mercer",
      role: "customer",
      exp: Date.now() + 3600_000,
    });
    const custJobsRes = await getAccountJobs();
    expect(custJobsRes.status).toBe(200);
    const custJobsBody = await custJobsRes.json();
    for (const job of custJobsBody.jobs) {
      expect(job.internalNotes).toBeUndefined();
      expect(job.partsCostPence).toBe(0);
    }

    // 3. Technician caller blocked from admin intelligence
    vi.spyOn(authModule, "getCurrentSession").mockResolvedValueOnce({
      userId: "usr-tech-1",
      email: "tech@avorria.co.uk",
      name: "Tech",
      role: "technician",
      exp: Date.now() + 3600_000,
    });
    expect((await getIntelligence(new NextRequest("http://localhost:3000/api/admin/intelligence"))).status).toBe(403);
  });

  it("enforces operational concurrency, stock non-negativity, self-QC block, safety-critical block, and variation replay protection", async () => {
    const db = await readEcosystemDb();
    const created = createJobsFromOrigin(db, {
      originType: "booking",
      originReference: `AV-010-${Date.now()}`,
      customerId: "usr-customer-1",
      customerName: "Alex Mercer",
      deliveryMode: "workshop",
      locationAddress: "Avorria Sheffield Hub",
      postcode: "S1 2AB",
      bikes: [
        { passportId: "AV-BIKE-1001", bikeLabel: "Factor OSTRO VAM", serviceSlug: "performance-overhaul" },
        { passportId: "AV-BIKE-1002", bikeLabel: "Santa Cruz Hightower", serviceSlug: "essential-service" },
      ],
    });
    const job1 = created[0];
    const job2 = created[1];

    // Simultaneous scheduling for same engineer & slot -> only 1 succeeds
    const slotDate = `2027-06-${String(Math.floor(Math.random() * 18) + 10)}`;
    const [s1, s2] = await Promise.all([
      scheduleEngineeringJob(db, {
        jobId: job1.id,
        engineerId: "usr-tech-1",
        resourceId: "res-bay-1",
        scheduledDate: slotDate,
        scheduledWindow: "09:00-11:00",
        actorId: "usr-admin-1",
      }),
      scheduleEngineeringJob(db, {
        jobId: job2.id,
        engineerId: "usr-tech-1",
        resourceId: "res-bay-1",
        scheduledDate: slotDate,
        scheduledWindow: "09:00-11:00",
        actorId: "usr-admin-1",
      }),
    ]);
    expect([s1.ok, s2.ok].filter(Boolean).length).toBe(1);
    expect([s1.statusCode, s2.statusCode]).toContain(409);

    // Simultaneous stock allocation -> never goes negative
    db.inventoryItems = db.inventoryItems ?? [];
    const testItem = {
      id: `inv-010-${Date.now()}`,
      sku: `SKU-010-${Date.now()}`,
      manufacturer: "SRAM",
      category: "Brakes",
      description: "Test Brake Pad",
      costPricePence: 1000,
      sellingPricePence: 2200,
      physicalStock: 1,
      reservedStock: 0,
      orderedStock: 0,
      reorderThreshold: 1,
      storageLocation: "Bay 1",
    };
    db.inventoryItems.push(testItem);

    const [a1, a2] = await Promise.all([
      allocateInventoryToJob(db, {
        itemId: testItem.id,
        job: job1,
        quantity: 1,
        actorId: "usr-tech-1",
      }),
      allocateInventoryToJob(db, {
        itemId: testItem.id,
        job: job2,
        quantity: 1,
        actorId: "usr-tech-1",
      }),
    ]);
    expect([a1.ok, a2.ok].filter(Boolean).length).toBe(1);
    expect(testItem.physicalStock).toBe(0);

    // Variation approval & replay protection
    const variation = createJobVariation(db, job1, {
      reason: "Worn headset bearings",
      description: "Replace upper and lower sealed bearings",
      partsPence: 3500,
      labourPence: 2500,
    });
    const d1 = decideJobVariation(job1, {
      variationId: variation.id,
      decision: "approved",
      customerUserId: "usr-customer-1",
    });
    expect(d1.ok).toBe(true);
    const d2 = decideJobVariation(job1, {
      variationId: variation.id,
      decision: "approved",
      customerUserId: "usr-customer-1",
    });
    expect(d2.ok).toBe(false);
    expect(d2.statusCode).toBe(400);

    // Self-QC block
    job1.qcRequired = true;
    const selfQc = submitQualityReview(job1, {
      reviewerId: "usr-tech-1",
      reviewerName: "Tech",
      decision: "approved",
      comments: "Self check",
    });
    expect(selfQc.ok).toBe(false);
    expect(selfQc.statusCode).toBe(403);

    // Safety-critical failure blocks completion even after independent QC
    const brakeFail = job1.inspections.find((i) => i.safetyCritical);
    if (brakeFail) {
      recordInspectionOutcome(db, job1, {
        inspectionId: brakeFail.id,
        outcome: "fail",
        notes: "Contaminated pads",
        engineerId: "usr-tech-1",
        resolved: false,
      });
    }
    const indQc = submitQualityReview(job1, {
      reviewerId: "usr-admin-1",
      reviewerName: "Admin",
      decision: "approved",
      comments: "Independent review",
    });
    expect(indQc.ok).toBe(true);

    const blockedCompletion = await completeJobAndUpdatePassport(db, job1, {
      engineerId: "usr-tech-1",
      engineerName: "Tech",
    });
    expect(blockedCompletion.ok).toBe(false);

    // Resolve safety-critical item -> transition to in_progress -> quality_inspection -> completion succeeds
    if (brakeFail) {
      recordInspectionOutcome(db, job1, {
        inspectionId: brakeFail.id,
        outcome: "pass",
        notes: "Pads replaced and bedded",
        engineerId: "usr-tech-1",
        resolved: true,
      });
    }
    const scheduledJob = s1.ok ? job1 : job2;
    if (scheduledJob.id !== job1.id) {
      job1.status = "in_progress";
    } else {
      transitionJobStatus(job1, {
        toStatus: "in_progress",
        changedBy: "usr-tech-1",
        reason: "Work started",
      });
    }
    transitionJobStatus(job1, {
      toStatus: "quality_inspection",
      changedBy: "usr-tech-1",
      reason: "Ready for QC",
    });
    const okCompletion = await completeJobAndUpdatePassport(db, job1, {
      engineerId: "usr-tech-1",
      engineerName: "Tech",
    });
    expect(okCompletion.ok).toBe(true);
    expect(job1.status).toBe("completed");

    const reopenAttempt = transitionJobStatus(job1, {
      toStatus: "in_progress",
      changedBy: "usr-tech-1",
      reason: "Attempt reopen",
    });
    expect(reopenAttempt.ok).toBe(false);
  });

  it("enforces Stripe webhook signature rejection and duplicate event idempotency", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/stripe/webhook", {
      method: "POST",
      body: JSON.stringify({ id: "evt_bad", type: "checkout.session.completed", data: { object: {} } }),
      headers: { "stripe-signature": "invalid_sig" },
    });
    const badRes = await postStripeWebhook(badReq);
    expect(badRes.status).toBe(400);

    const db = await readEcosystemDb();
    const existingEvtId = `evt_010_dup_${Date.now()}`;
    db.processedStripeEvents = db.processedStripeEvents ?? [];
    db.processedStripeEvents.push(existingEvtId);
    await writeEcosystemDb(db);

    const secret = "whsec_test_avorria_local";
    process.env.STRIPE_WEBHOOK_SECRET = secret;
    const payload = JSON.stringify({
      id: existingEvtId,
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_1", metadata: { userId: "usr-customer-1" } } },
    });
    const timestamp = Math.floor(Date.now() / 1000);
    const sigHex = crypto
      .createHmac("sha256", secret)
      .update(`${timestamp}.${payload}`)
      .digest("hex");

    const dupReq = new NextRequest("http://localhost:3000/api/stripe/webhook", {
      method: "POST",
      body: payload,
      headers: { "stripe-signature": `t=${timestamp},v1=${sigHex}` },
    });
    const dupRes = await postStripeWebhook(dupReq);
    expect(dupRes.status).toBe(200);
    const dupBody = await dupRes.json();
    expect(dupBody.deduplicated).toBe(true);
  });

  it("reconciles financial report totals strictly against source records", async () => {
    const db = await readEcosystemDb();
    const report = buildUnifiedCommercialReport(db, {
      startDate: "2020-01-01",
      endDate: "2030-12-31",
      vatRatePercent: 20,
    });

    // Net Ex-VAT + VAT must equal collected cash exactly
    expect(
      report.financialPerformance.netRevenueExVatPence +
        report.financialPerformance.vatPositionPence,
    ).toBe(report.financialPerformance.collectedCashPence);

    // Channel sums must equal top-level financial performance sums
    const channelCollectedSum = report.channels.reduce((s, c) => s + c.collectedCashPence, 0);
    const channelBookedSum = report.channels.reduce((s, c) => s + c.bookedOrCommittedPence, 0);
    expect(channelCollectedSum).toBe(report.financialPerformance.collectedCashPence);
    expect(channelBookedSum).toBe(report.financialPerformance.bookedUncollectedPipelinePence);
  });
});
