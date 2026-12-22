import { UnifiedCommercialReport } from "@/lib/intelligence/financial-engine";

export interface AiCommercialInsight {
  period: string;
  insights: Array<{
    title: string;
    evidence: string;
    confidence: "verified_data" | "analytical_estimate";
    recommendation: string;
  }>;
  governanceNotice: string;
}

/**
 * Governed AI Commercial Analyst.
 * Read-only analytical assistant:
 * - NEVER invents missing financial data.
 * - NEVER changes product pricing, authorises refunds, makes purchases, or modifies accounting records.
 */
export function runAiCommercialAnalyst(
  report: UnifiedCommercialReport,
): AiCommercialInsight {
  const insights: AiCommercialInsight["insights"] = [];
  const periodLabel = `${report.period.startDate} to ${report.period.endDate}`;

  if (report.financialPerformance.bookedUncollectedPipelinePence > report.financialPerformance.collectedCashPence) {
    insights.push({
      title: "High Booked-to-Collected Gap",
      evidence: `Booked/committed pipeline is £${(
        report.financialPerformance.bookedUncollectedPipelinePence / 100
      ).toFixed(2)} vs £${(
        report.financialPerformance.collectedCashPence / 100
      ).toFixed(2)} collected cash in ${periodLabel}.`,
      confidence: "verified_data",
      recommendation:
        "Review completed engineering jobs and fleet milestones ready for invoice settlement once live billing is enabled.",
    });
  }

  if (report.inventoryProfitability.lowStockSkus.length > 0) {
    insights.push({
      title: "Low Stock Threshold Alert",
      evidence: `${report.inventoryProfitability.lowStockSkus.length} SKU(s) are at or below reorder threshold.`,
      confidence: "verified_data",
      recommendation:
        "Review Purchase Requests in Operations Centre; purchasing requires authorised approval.",
    });
  }

  if (report.inventoryProfitability.deadStockSkus.length > 0) {
    insights.push({
      title: "Unallocated / Slow-Moving Inventory",
      evidence: `${report.inventoryProfitability.deadStockSkus.length} stocked SKU(s) have zero job allocations recorded.`,
      confidence: "verified_data",
      recommendation:
        "Audit slow-moving SKUs before placing further supplier replenishment orders.",
    });
  }

  if (report.financialPerformance.refundsPence > 0) {
    insights.push({
      title: "Refund Activity Detected",
      evidence: `£${(report.financialPerformance.refundsPence / 100).toFixed(2)} refunded in ${periodLabel}.`,
      confidence: "verified_data",
      recommendation: "Inspect event cancellation logs and customer variation decisions.",
    });
  }

  if (insights.length === 0) {
    insights.push({
      title: "Baseline Financial Position Verified",
      evidence: `Collected cash: £${(
        report.financialPerformance.collectedCashPence / 100
      ).toFixed(2)}; Net Ex-VAT: £${(
        report.financialPerformance.netRevenueExVatPence / 100
      ).toFixed(2)}.`,
      confidence: "verified_data",
      recommendation:
        "Continue tracking job completion and membership conversion as live billing activates.",
    });
  }

  return {
    period: periodLabel,
    insights,
    governanceNotice:
      "Read-only AI Commercial Analyst: cannot change prices, authorise refunds, issue purchase orders, or alter accounting records.",
  };
}
