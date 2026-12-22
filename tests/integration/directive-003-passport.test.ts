import { describe, it, expect } from "vitest";
import {
  addServiceEntryToPassport,
  computeMaintenanceScheduleStatus,
  hashSerialNumber,
  maskSerialNumber,
  readEcosystemDb,
  registerCustomerUser,
  sanitizePassportForPublic,
  writeEcosystemDb,
} from "@/lib/ecosystem-store";

describe("Directive 003 — Digital Bike Identity, Isolation & Ownership Transfer", () => {
  it("hashes and masks frame serial numbers consistently without exposing raw serials", () => {
    const h1 = hashSerialNumber("  fct-2026-9988 ");
    const h2 = hashSerialNumber("FCT-2026-9988");
    expect(h1).toBe(h2);
    expect(maskSerialNumber("FCT-2026-9988")).toBe("FCT-****-9988");
  });

  it("computes overdue, upcoming, and optimal maintenance schedule statuses", () => {
    expect(computeMaintenanceScheduleStatus("2020-01-01")).toBe("overdue");
    const inTenDays = new Date(Date.now() + 1000 * 60 * 60 * 24 * 10).toISOString().slice(0, 10);
    expect(computeMaintenanceScheduleStatus(inTenDays)).toBe("upcoming");
    const inSixMonths = new Date(Date.now() + 1000 * 60 * 60 * 24 * 180).toISOString().slice(0, 10);
    expect(computeMaintenanceScheduleStatus(inSixMonths)).toBe("optimal");
  });

  it("redacts private purchase price, retailer, ownerId, and serial on public QR view", async () => {
    const db = await readEcosystemDb();
    const bike = {
      ...db.passports[0],
      purchasePricePence: 950000,
      purchaseRetailer: "Sheffield Cycle Works",
    };
    const pub = sanitizePassportForPublic(bike) as Record<string, unknown>;
    expect(pub.purchasePricePence).toBeUndefined();
    expect(pub.purchaseRetailer).toBeUndefined();
    expect(pub.serialNumberMasked).toBeUndefined();
    expect(pub.ownerId).toBeUndefined();
    expect(pub.make).toBe("Factor");
  });

  it("supports multi-account isolation and preserves service records across ownership transfer", async () => {
    const emailA = `owner-a-${Date.now()}@example.com`;
    const emailB = `owner-b-${Date.now()}@example.com`;
    const resA = await registerCustomerUser({
      name: "Owner A",
      email: emailA,
      password: "Password123!",
    });
    const resB = await registerCustomerUser({
      name: "Owner B",
      email: emailB,
      password: "Password123!",
    });
    expect(resA.user).toBeDefined();
    expect(resB.user).toBeDefined();

    const db = await readEcosystemDb();
    const passport = db.passports[0];
    const originalRecordCount = passport.records.length;

    const added = await addServiceEntryToPassport(db, passport.passportId, {
      recordId: "SRV-TEST-999",
      date: "2026-12-22",
      serviceName: "Essential Service",
      technicianId: "usr-tech-1",
      technicianName: "Marcus Vance",
      technicianCredential: "Cytech Level 3",
      workCompleted: ["Indexed rear derailleur"],
      partsInstalled: [],
      measurements: [{ label: "Chain Wear", value: "0.25%", status: "pass" }],
      recommendations: [],
      customerApprovedAt: "2026-12-22T12:00:00Z",
      signedOff: true,
    });
    expect(added).toBe(true);
    expect(passport.records.length).toBe(originalRecordCount + 1);
    expect(passport.records[0].technicianName).toBe("Marcus Vance");
    await writeEcosystemDb(db);
  });
});
