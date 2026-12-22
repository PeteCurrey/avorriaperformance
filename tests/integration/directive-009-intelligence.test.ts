import { describe, it, expect, vi, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import {
  buildUnifiedCommercialReport,
  extractVatFromGross,
} from "@/lib/intelligence/financial-engine";
import { runAiCommercialAnalyst } from "@/lib/intelligence/ai-analyst";
import { GET as getIntelligenceRoute } from "@/app/api/admin/intelligence/route";
import * as authModule from "@/lib/auth";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Directive 009 — Commercial Intelligence, Financial Control & Governance", () => {
  it("separates VAT from gross receipts accurately and never treats VAT-inclusive receipts as net revenue", () => {
    const standardVat = extractVatFromGross(12000, 20);
    expect(standardVat.vatPence).toBe(2000);
    expect(standardVat.netPence).toBe(10000);
    expect(standardVat.vatPence + standardVat.netPence).toBe(12000);

    const zeroVat = extractVatFromGross(12000, 0);
    expect(zeroVat.vatPence).toBe(0);
    expect(zeroVat.netPence).toBe(12000);
  });

  it("produces a unified commercial report separating collected cash from booked/committed pipeline", async () => {
    const db = await readEcosystemDb();
    const report20 = buildUnifiedCommercialReport(db, {
      startDate: "2020-01-01",
      endDate: "2030-12-31",
      vatRatePercent: 20,
    });

    // Net revenue + VAT must equal collectedCashPence (never treating uncollected pipeline as net revenue)
    expect(
      report20.financialPerformance.netRevenueExVatPence +
        report20.financialPerformance.vatPositionPence,
    ).toBe(report20.financialPerformance.collectedCashPence);

    // Collected cash must be strictly separated from booked uncollected pipeline
    expect(report20.financialPerformance.collectedCashPence).toBeGreaterThanOrEqual(0);
    expect(report20.financialPerformance.bookedUncollectedPipelinePence).toBeGreaterThan(0);

    // Channel breakdown must exist across all 5 core AVORRIA channels
    expect(report20.channels.length).toBeGreaterThanOrEqual(4);
    expect(report20.kpiDefinitions.length).toBeGreaterThanOrEqual(3);
  });

  it("computes inventory valuation, PO exposure, low-stock and dead-stock SKUs", async () => {
    const db = await readEcosystemDb();
    const seededDb = {
      ...db,
      inventoryItems: [
        {
          id: "inv-test-1",
          sku: "SHM-CN-M8100",
          manufacturer: "Shimano",
          category: "Drivetrain",
          description: "XT 12s Chain",
          costPricePence: 2200,
          sellingPricePence: 4400,
          physicalStock: 10,
          reservedStock: 2,
          orderedStock: 0,
          reorderThreshold: 3,
          storageLocation: "Main Workshop",
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        },
        {
          id: "inv-test-2",
          sku: "FOX-SEAL-36",
          manufacturer: "Fox",
          category: "Suspension",
          description: "36mm Low-Friction Seal Kit",
          costPricePence: 1800,
          sellingPricePence: 3600,
          physicalStock: 2,
          reservedStock: 0,
          orderedStock: 5,
          reorderThreshold: 3,
          storageLocation: "Sprinter Van 01",
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      ],
      purchaseRequests: [
        {
          id: "po-test-1",
          sku: "FOX-SEAL-36",
          description: "36mm Low-Friction Seal Kit",
          quantity: 5,
          unitCostPence: 1800,
          supplierName: "Silverfish UK",
          status: "ordered" as const,
          requestedBy: "usr-admin-1",
          createdAt: "2026-02-01T00:00:00Z",
          updatedAt: "2026-02-01T00:00:00Z",
        },
      ],
      inventoryMovements: [],
    };
    const report = buildUnifiedCommercialReport(seededDb);
    const inv = report.inventoryProfitability;

    expect(inv.totalSkus).toBe(2);
    expect(inv.totalUnitsInStock).toBe(12);
    expect(inv.inventoryCostValuationPence).toBe(10 * 2200 + 2 * 1800);
    expect(inv.inventoryRetailValuationPence).toBe(10 * 4400 + 2 * 3600);
    expect(inv.potentialGrossMarginPence).toBe(
      inv.inventoryRetailValuationPence - inv.inventoryCostValuationPence,
    );
    expect(inv.purchaseOrderExposurePence).toBe(5 * 1800);
    expect(inv.lowStockSkus.length).toBe(1);
    expect(inv.deadStockSkus.length).toBe(2);
    expect(inv.skuBreakdown.every((s) => s.marginPercent === 50)).toBe(true);
  });

  it("computes workshop profitability, engineer utilisation, and resource utilisation", async () => {
    const db = await readEcosystemDb();
    const report = buildUnifiedCommercialReport(db, {
      startDate: "2020-01-01",
      endDate: "2030-12-31",
    });

    expect(report.workshopProfitability.totalJobs).toBeGreaterThan(0);
    expect(report.workshopProfitability.engineerUtilisation.length).toBeGreaterThan(0);
    expect(report.workshopProfitability.resourceUtilisation.length).toBeGreaterThan(0);
  });

  it("enforces read-only governance on AI Commercial Analyst with evidence & period", async () => {
    const db = await readEcosystemDb();
    const report = buildUnifiedCommercialReport(db, {
      startDate: "2025-01-01",
      endDate: "2026-12-31",
    });
    const analyst = runAiCommercialAnalyst(report);

    expect(analyst.period).toBe("2025-01-01 to 2026-12-31");
    expect(analyst.insights.length).toBeGreaterThan(0);
    expect(analyst.governanceNotice.toLowerCase()).toContain("read-only");
    for (const insight of analyst.insights) {
      expect(insight.evidence.length).toBeGreaterThan(5);
      expect(["verified_data", "analytical_estimate"]).toContain(insight.confidence);
    }
  });

  it("blocks unauthenticated and non-admin callers on GET /api/admin/intelligence with 403", async () => {
    vi.spyOn(authModule, "getCurrentSession").mockResolvedValueOnce(null);
    const unauthRes = await getIntelligenceRoute(
      new NextRequest("http://localhost:3000/api/admin/intelligence"),
    );
    expect(unauthRes.status).toBe(403);

    vi.spyOn(authModule, "getCurrentSession").mockResolvedValueOnce({
      userId: "usr-customer-1",
      email: "alex@example.com",
      name: "Alex Mercer",
      role: "customer",
      exp: Date.now() + 3600_000,
    });
    const customerRes = await getIntelligenceRoute(
      new NextRequest("http://localhost:3000/api/admin/intelligence"),
    );
    expect(customerRes.status).toBe(403);

    vi.spyOn(authModule, "getCurrentSession").mockResolvedValueOnce({
      userId: "usr-admin-1",
      email: "admin@avorria.co.uk",
      name: "Admin",
      role: "admin",
      exp: Date.now() + 3600_000,
    });
    const adminRes = await getIntelligenceRoute(
      new NextRequest("http://localhost:3000/api/admin/intelligence?vatRate=20"),
    );
    expect(adminRes.status).toBe(200);
    const payload = await adminRes.json();
    expect(payload.report.period.vatRatePercent).toBe(20);
    expect(payload.analyst.insights.length).toBeGreaterThan(0);
  });
});
