import { describe, it, expect } from "vitest";
import { readEcosystemDb, registerCustomerUser, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  commitFleetCsvImport,
  hasFleetPermission,
  previewFleetCsvImport,
  resolveUserFleetContext,
  sanitizeOrganisationForCustomer,
  submitFleetServiceRequest,
  transferFleetAssetLocation,
} from "@/lib/fleet/service";
import { runFleetAiBriefing } from "@/lib/fleet/ai-fleet";

describe("Directive 006 — Multi-Tenant Fleet Management, Contracts, Bulk Import & Fleet AI", () => {
  it("enforces organisation isolation, role permissions, and redacts admin-only internalNotes", async () => {
    const db = await readEcosystemDb();

    // Unrelated customer has no fleet context
    const reg = await registerCustomerUser({
      name: "Non-Fleet Rider",
      email: `nonfleet-${Date.now()}@example.com`,
      password: "Password123!",
    });
    const ctxNone = resolveUserFleetContext(db, reg.user!.id, "customer");
    expect(ctxNone.organisation).toBeNull();

    // Fleet owner resolves Peak Trail Hire & internalNotes are redacted for customer view
    const ctxOwner = resolveUserFleetContext(db, "usr-fleet-1", "fleet_manager");
    expect(ctxOwner.organisation?.id).toBe("fleet-peak-hire");
    expect(ctxOwner.memberRole).toBe("owner");
    const sanitized = sanitizeOrganisationForCustomer(ctxOwner.organisation!);
    expect(sanitized.internalNotes).toBeUndefined();

    // Role permission checks
    expect(hasFleetPermission("read_only", "view")).toBe(true);
    expect(hasFleetPermission("read_only", "manage_assets")).toBe(false);
    expect(hasFleetPermission("operations_manager", "submit_request")).toBe(true);
    expect(hasFleetPermission("operations_manager", "manage_users")).toBe(false);
    expect(hasFleetPermission("owner", "manage_users")).toBe(true);
  });

  it("validates CSV bulk import, rejects duplicates atomically, and commits valid fleet passports", async () => {
    const db = await readEcosystemDb();
    const org = db.fleets[0];
    const uniqueSerial = `CSV-SER-${Date.now()}`;

    // Invalid CSV with duplicate serial inside CSV is rejected atomically (0 created)
    const badCsv = [
      "assetCode,make,model,year,bicycleType,frameSize,serialNumber",
      `A1,Trek,Rail 7,2026,e-bike,L,${uniqueSerial}`,
      `A2,Trek,Rail 7,2026,e-bike,M,${uniqueSerial}`,
    ].join("\n");
    const previewBad = previewFleetCsvImport(db, badCsv);
    expect(previewBad.errors.length).toBe(1);
    const badCommit = commitFleetCsvImport(db, {
      organisation: org,
      actorUserId: "usr-fleet-1",
      csvText: badCsv,
    });
    expect(badCommit.ok).toBe(false);
    expect(badCommit.importedCount).toBe(0);

    // Valid CSV creates canonical DigitalBikePassport with fleet asset code
    const goodCsv = [
      "assetCode,make,model,year,bicycleType,frameSize,serialNumber,locationName,department",
      `PTH-TEST-99,Specialized,Levo SL,2026,e-bike,S4,${uniqueSerial},Hope Valley Hub,Hire`,
    ].join("\n");
    const goodCommit = commitFleetCsvImport(db, {
      organisation: org,
      actorUserId: "usr-fleet-1",
      csvText: goodCsv,
    });
    expect(goodCommit.ok).toBe(true);
    expect(goodCommit.importedCount).toBe(1);
    expect(goodCommit.createdPassports[0].fleetAssetCode).toBe("PTH-TEST-99");
    expect(goodCommit.createdPassports[0].fleetOrganisationId).toBe(org.id);

    await writeEcosystemDb(db);
  });

  it("supports location transfer preserving passport, grouped service requests with contract entitlements & scoped Fleet AI", async () => {
    const db = await readEcosystemDb();
    const org = db.fleets[0];
    const bike = db.passports.find((p) => p.fleetOrganisationId === org.id)!;
    const originalPassportId = bike.passportId;

    // Transfer to Fox Valley
    const move = transferFleetAssetLocation(db, {
      organisationId: org.id,
      passportId: bike.passportId,
      toLocationId: "loc-fox-valley",
      movedByUserId: "usr-fleet-1",
    });
    expect(move.ok).toBe(true);
    expect(bike.passportId).toBe(originalPassportId);
    expect(bike.fleetLocationId).toBe("loc-fox-valley");

    // Submit grouped service request redeeming contract entitlement
    const contractBefore = db.fleetContracts![0].includedVisitsUsed;
    const req = submitFleetServiceRequest(db, {
      organisationId: org.id,
      requestedByUserId: "usr-fleet-1",
      requestType: "grouped_service",
      passportIds: [bike.passportId],
      serviceSlug: "essential-service",
      preferredDate: "2027-02-01",
      useContractEntitlement: true,
    });
    expect(req.ok).toBe(true);
    expect(req.request?.contractEntitlementApplied).toBe(true);
    expect(db.fleetContracts![0].includedVisitsUsed).toBe(contractBefore + 1);

    // Fleet AI separates verified facts from forecasts and scopes to org
    const briefing = runFleetAiBriefing(db, { organisationId: org.id });
    expect(briefing).not.toBeNull();
    expect(briefing!.verifiedFleetFacts.length).toBeGreaterThan(0);
    expect(briefing!.estimatedWorkloadForecasts.length).toBeGreaterThan(0);
    expect(briefing!.disclaimer).toContain("estimates");

    await writeEcosystemDb(db);
  });
});
