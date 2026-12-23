import { describe, it, expect } from "vitest";
import { readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  calculateJobFinancials,
  completeJobAndUpdatePassport,
  createJobsFromOrigin,
  createJobVariation,
  decideJobVariation,
  recordInspectionOutcome,
  sanitizeJobForCustomer,
  scheduleEngineeringJob,
  submitQualityReview,
  transitionJobStatus,
} from "@/lib/operations/jobs";
import {
  allocateInventoryToJob,
  createPurchaseRequest,
  processGoodsReceived,
} from "@/lib/operations/inventory";
import { runAiOperationsAssistant } from "@/lib/operations/ai-ops";

describe("Directive 008 — Engineer Operations, Scheduling, QC, Variations & Inventory", () => {
  it("creates individual jobs from grouped bookings and prevents concurrent engineer/resource double-booking", async () => {
    const db = await readEcosystemDb();
    const created = createJobsFromOrigin(db, {
      originType: "booking",
      originReference: `AV-GRP-${Date.now()}`,
      customerId: "usr-customer-1",
      customerName: "Alex Mercer",
      deliveryMode: "mobile",
      locationAddress: "14 Oakbrook Road",
      postcode: "S10 3AB",
      bikes: [
        { passportId: "AV-BIKE-1001", bikeLabel: "Factor OSTRO VAM", serviceSlug: "complete-service" },
        { passportId: "AV-BIKE-1002", bikeLabel: "Santa Cruz Hightower", serviceSlug: "essential-service" },
      ],
    });
    expect(created.length).toBe(2);
    expect(created[0].jobReference).not.toBe(created[1].jobReference);

    // Concurrent schedule attempt for same engineer, date, and window -> only 1 succeeds
    // Earlier runs leave their jobs behind, so take the first day none of them used.
    const taken = new Set((db.engineeringJobs ?? []).map((j) => j.scheduledDate));
    let day = Date.UTC(2027, 3, 1);
    const iso = () => new Date(day).toISOString().slice(0, 10);
    while (taken.has(iso())) day += 86_400_000;
    const slotDate = iso();
    const [s1, s2] = await Promise.all([
      scheduleEngineeringJob(db, {
        jobId: created[0].id,
        engineerId: "usr-tech-1",
        resourceId: "res-sprinter-01",
        scheduledDate: slotDate,
        scheduledWindow: "morning",
        actorId: "usr-admin-1",
      }),
      scheduleEngineeringJob(db, {
        jobId: created[1].id,
        engineerId: "usr-tech-1",
        resourceId: "res-sprinter-01",
        scheduledDate: slotDate,
        scheduledWindow: "morning",
        actorId: "usr-admin-1",
      }),
    ]);

    const okCount = [s1, s2].filter((s) => s.ok).length;
    const conflictCount = [s1, s2].filter((s) => s.statusCode === 409).length;
    expect(okCount).toBe(1);
    expect(conflictCount).toBe(1);

    await writeEcosystemDb(db);
  });

  it("enforces safety-critical inspection gating, independent QC review, customer variation approval & passport update", async () => {
    const db = await readEcosystemDb();
    const [job] = createJobsFromOrigin(db, {
      originType: "booking",
      originReference: `AV-QC-${Date.now()}`,
      customerId: "usr-customer-1",
      customerName: "Alex Mercer",
      deliveryMode: "workshop",
      locationAddress: "Sheffield Hub",
      bikes: [{ passportId: "AV-BIKE-1001", bikeLabel: "Factor OSTRO VAM", serviceSlug: "complete-service" }],
    });
    job.assignedEngineerId = "usr-tech-1";
    job.internalNotes = "Internal margin note - confidential";

    // Customer sanitization redacts internalNotes and partsCostPence
    const customerView = sanitizeJobForCustomer(job);
    expect(customerView.internalNotes).toBeUndefined();
    expect(customerView.partsCostPence).toBe(0);

    // Transition to in_progress
    expect(transitionJobStatus(job, { toStatus: "ready_to_schedule", changedBy: "usr-admin-1", reason: "ok" }).ok).toBe(true);
    expect(transitionJobStatus(job, { toStatus: "assigned", changedBy: "usr-admin-1", reason: "ok" }).ok).toBe(true);
    expect(transitionJobStatus(job, { toStatus: "in_progress", changedBy: "usr-tech-1", reason: "start" }).ok).toBe(true);

    // Record a safety-critical failure -> blocks completion
    const critItem = job.inspections.find((i) => i.safetyCritical)!;
    recordInspectionOutcome(db, job, {
      inspectionId: critItem.id,
      outcome: "fail",
      notes: "Brake pad down to backing plate",
      engineerId: "usr-tech-1",
    });
    expect(job.safetyFlagged).toBe(true);

    // Request variation -> moves to awaiting_customer_decision
    const variation = createJobVariation(db, job, {
      reason: "Worn pads",
      description: "Replace disc pads",
      partsPence: 2800,
      labourPence: 1500,
    });
    expect(job.status).toBe("awaiting_customer_decision");

    // Engineer cannot approve variation on customer's behalf
    const badDecide = decideJobVariation(job, {
      variationId: variation.id,
      decision: "approved",
      customerUserId: "usr-tech-1",
    });
    expect(badDecide.statusCode).toBe(403);

    // Customer approves variation -> financials updated
    const goodDecide = decideJobVariation(job, {
      variationId: variation.id,
      decision: "approved",
      customerUserId: "usr-customer-1",
    });
    expect(goodDecide.ok).toBe(true);
    const fin = calculateJobFinancials(job);
    expect(fin.authorisedAdditionalPence).toBe(4300);

    // Engineer cannot approve their own QC
    const selfQc = submitQualityReview(job, {
      reviewerId: "usr-tech-1",
      reviewerName: "Marcus Vance",
      decision: "approved",
      comments: "Self check",
    });
    expect(selfQc.statusCode).toBe(403);

    // Resolve safety item and get independent QC approval
    recordInspectionOutcome(db, job, {
      inspectionId: critItem.id,
      outcome: "pass",
      resolved: true,
      notes: "New pads fitted",
      engineerId: "usr-tech-1",
    });
    const indQc = submitQualityReview(job, {
      reviewerId: "usr-admin-1",
      reviewerName: "Avorria Operations",
      decision: "approved",
      comments: "Verified torque & brake feel",
    });
    expect(indQc.ok).toBe(true);

    // Complete job -> updates Bike Passport AV-BIKE-1001
    const passportBefore = db.passports.find((p) => p.passportId === "AV-BIKE-1001")!.records.length;
    const comp = await completeJobAndUpdatePassport(db, job, {
      engineerId: "usr-tech-1",
      engineerName: "Marcus Vance",
    });
    expect(comp.ok).toBe(true);
    const passportAfter = db.passports.find((p) => p.passportId === "AV-BIKE-1001")!.records.length;
    expect(passportAfter).toBe(passportBefore + 1);

    // AI Operations Assistant remains advisory-only
    const ai = runAiOperationsAssistant(db, { jobId: job.id });
    expect(ai.disclaimer).toContain("Advisory only");

    await writeEcosystemDb(db);
  });

  it("prevents negative stock under concurrent allocations and reconciles goods received", async () => {
    const db = await readEcosystemDb();
    db.inventoryItems = db.inventoryItems ?? [];
    const itemId = `inv-test-${Date.now()}`;
    db.inventoryItems.push({
      id: itemId,
      sku: `SKU-${Date.now()}`,
      manufacturer: "Shimano",
      description: "L05A-RF Brake Pads",
      category: "Brakes",
      costPricePence: 1400,
      sellingPricePence: 2800,
      physicalStock: 1,
      reservedStock: 0,
      orderedStock: 0,
      reorderThreshold: 2,
      storageLocation: "Sprinter 01",
    });
    const job = db.engineeringJobs![0];

    // Two concurrent allocations of 1 unit when stock is 1 -> only 1 succeeds, stock stays >= 0
    const [a1, a2] = await Promise.all([
      allocateInventoryToJob(db, { itemId, job, quantity: 1, actorId: "usr-tech-1" }),
      allocateInventoryToJob(db, { itemId, job, quantity: 1, actorId: "usr-tech-1" }),
    ]);
    expect([a1, a2].filter((x) => x.ok).length).toBe(1);
    expect([a1, a2].filter((x) => x.statusCode === 409).length).toBe(1);
    expect(db.inventoryItems.find((i) => i.id === itemId)!.physicalStock).toBe(0);

    // Purchase request -> approve -> goods received increases physicalStock
    const pr = createPurchaseRequest(db, {
      itemId,
      sku: "SHM-L05A",
      description: "Shimano Pads",
      supplierName: "Madison UK",
      quantity: 5,
      unitCostPence: 1400,
      requestedBy: "usr-tech-1",
    });
    pr.status = "approved";
    const gr = processGoodsReceived(db, { purchaseRequestId: pr.id, actorId: "usr-admin-1" });
    expect(gr.ok).toBe(true);
    expect(db.inventoryItems.find((i) => i.id === itemId)!.physicalStock).toBe(5);
  });
});
