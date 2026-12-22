"use client";

import React, { useState } from "react";
import Link from "next/link";
import { formatGBP } from "@/data/services";
import type { UnifiedCommercialReport } from "@/lib/intelligence/financial-engine";
import type { AiCommercialInsight } from "@/lib/intelligence/ai-analyst";

interface IntelligenceCentreClientProps {
  initialReport: UnifiedCommercialReport;
  initialAnalyst: AiCommercialInsight;
}

export function IntelligenceCentreClient({
  initialReport,
  initialAnalyst,
}: IntelligenceCentreClientProps) {
  const [report, setReport] = useState<UnifiedCommercialReport>(initialReport);
  const [analyst, setAnalyst] = useState<AiCommercialInsight>(initialAnalyst);
  const [startDate, setStartDate] = useState(initialReport.period.startDate);
  const [endDate, setEndDate] = useState(initialReport.period.endDate);
  const [vatRate, setVatRate] = useState(String(initialReport.period.vatRatePercent));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        startDate,
        endDate,
        vatRate,
      });
      const res = await fetch(`/api/admin/intelligence?${params.toString()}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Unable to refresh intelligence report");
      }
      const data = await res.json();
      setReport(data.report);
      setAnalyst(data.analyst);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load report");
    } finally {
      setLoading(false);
    }
  }

  const fp = report.financialPerformance;
  const inv = report.inventoryProfitability;
  const ws = report.workshopProfitability;
  const cust = report.customerIntelligence;

  return (
    <div className="space-y-12 text-[#F4F4F0]">
      {/* Header & Controls */}
      <div className="flex flex-col gap-6 border-b border-[#3A3E40] pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#89917A]">
            AVORRIA Executive Control · Directive 009
          </p>
          <h1 className="mt-2 text-3xl font-extralight tracking-tight text-[#F4F4F0] sm:text-4xl">
            Commercial Intelligence Centre
          </h1>
          <p className="mt-2 max-w-2xl text-sm font-light text-[#A7AAA5]">
            Unified financial control across workshop engineering, mobile servicing, memberships,
            events, fleet contracts, and parts inventory. Collected cash is strictly separated from
            booked/committed pipeline and VAT.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/operations"
            className="border border-[#3A3E40] bg-[#202324] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4F4F0] transition hover:border-[#89917A]"
          >
            Operations Centre
          </Link>
          <Link
            href="/account"
            className="border border-[#3A3E40] bg-[#202324] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#A7AAA5] transition hover:border-[#89917A] hover:text-[#F4F4F0]"
          >
            Account
          </Link>
        </div>
      </div>

      {/* Period & VAT Filter Bar */}
      <form
        onSubmit={applyFilters}
        className="grid gap-4 border border-[#3A3E40] bg-[#202324] p-5 sm:grid-cols-4 sm:items-end"
      >
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#A7AAA5]">
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1.5 w-full border border-[#3A3E40] bg-[#161819] px-3 py-2 font-mono text-xs text-[#F4F4F0] focus:border-[#89917A] focus:outline-none"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#A7AAA5]">
            End Date
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="mt-1.5 w-full border border-[#3A3E40] bg-[#161819] px-3 py-2 font-mono text-xs text-[#F4F4F0] focus:border-[#89917A] focus:outline-none"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#A7AAA5]">
            VAT Regime
          </label>
          <select
            value={vatRate}
            onChange={(e) => setVatRate(e.target.value)}
            className="mt-1.5 w-full border border-[#3A3E40] bg-[#161819] px-3 py-2 font-mono text-xs text-[#F4F4F0] focus:border-[#89917A] focus:outline-none"
          >
            <option value="20">20% UK Standard VAT</option>
            <option value="0">0% Non-VAT Registered</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="border border-[#89917A] bg-[#89917A] px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#161819] transition hover:bg-[#9BA38C] disabled:opacity-50"
        >
          {loading ? "Recalculating..." : "Apply Period"}
        </button>
      </form>

      {error && (
        <div className="border border-red-500/40 bg-red-950/30 p-4 font-mono text-xs text-red-200">
          {error}
        </div>
      )}

      {/* TODAY */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[#89917A]">
            Today · {report.today.date}
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="border border-[#3A3E40] bg-[#202324] p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A7AAA5]">
              Bookings Created Today
            </p>
            <p className="mt-2 text-3xl font-extralight text-[#F4F4F0]">
              {report.today.bookingsCount}
            </p>
          </div>
          <div className="border border-[#3A3E40] bg-[#202324] p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A7AAA5]">
              Completed Engineering Jobs
            </p>
            <p className="mt-2 text-3xl font-extralight text-[#F4F4F0]">
              {report.today.completedJobsCount}
            </p>
          </div>
          <div className="border border-[#3A3E40] bg-[#202324] p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A7AAA5]">
              Collected Payments Today
            </p>
            <p className="mt-2 text-3xl font-extralight text-[#89917A]">
              {formatGBP(report.today.collectedPaymentsPence)}
            </p>
          </div>
        </div>
      </section>

      {/* FINANCIAL PERFORMANCE */}
      <section className="space-y-4">
        <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[#89917A]">
          Financial Performance · {report.period.startDate} to {report.period.endDate} (VAT{" "}
          {report.period.vatRatePercent}%)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <MetricCard label="Gross Sales" value={formatGBP(fp.grossSalesPence)} />
          <MetricCard label="Discounts" value={formatGBP(fp.discountsPence)} />
          <MetricCard label="Refunds" value={formatGBP(fp.refundsPence)} />
          <MetricCard label="VAT Position" value={formatGBP(fp.vatPositionPence)} />
          <MetricCard
            label="Net Revenue (Ex-VAT)"
            value={formatGBP(fp.netRevenueExVatPence)}
            accent
          />
          <MetricCard label="COGS (Parts)" value={formatGBP(fp.cogsPence)} />
          <MetricCard label="Gross Profit" value={formatGBP(fp.grossProfitPence)} accent />
          <MetricCard label="Gross Margin" value={`${fp.grossMarginPercent}%`} />
          <MetricCard
            label="Collected Cash"
            value={formatGBP(fp.collectedCashPence)}
            sub="Verified paid receipts only"
          />
          <MetricCard
            label="Booked / Committed Pipeline"
            value={formatGBP(fp.bookedUncollectedPipelinePence)}
            sub={`Contracted ARR: ${formatGBP(fp.contractedRecurringArrPence)}`}
          />
        </div>
      </section>

      {/* COMMERCIAL PERFORMANCE (CHANNELS) */}
      <section className="space-y-4">
        <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[#89917A]">
          Commercial Channel Breakdown
        </h2>
        <div className="overflow-x-auto border border-[#3A3E40] bg-[#202324]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#3A3E40] bg-[#161819] font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7AAA5]">
              <tr>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3 text-right">Gross</th>
                <th className="px-4 py-3 text-right">Discounts</th>
                <th className="px-4 py-3 text-right">Refunds</th>
                <th className="px-4 py-3 text-right">VAT</th>
                <th className="px-4 py-3 text-right">Net Ex-VAT</th>
                <th className="px-4 py-3 text-right">COGS</th>
                <th className="px-4 py-3 text-right">Gross Profit</th>
                <th className="px-4 py-3 text-right">Collected Cash</th>
                <th className="px-4 py-3 text-right">Booked / Committed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3A3E40]">
              {report.channels.map((ch) => (
                <tr key={ch.channel} className="hover:bg-[#292C2D]/60">
                  <td className="px-4 py-3 font-medium text-[#F4F4F0]">{ch.channel}</td>
                  <td className="px-4 py-3 text-right font-mono">{formatGBP(ch.grossSalesPence)}</td>
                  <td className="px-4 py-3 text-right font-mono text-[#A7AAA5]">
                    {formatGBP(ch.discountsPence)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#A7AAA5]">
                    {formatGBP(ch.refundsPence)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#A7AAA5]">
                    {formatGBP(ch.vatPence)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#F4F4F0]">
                    {formatGBP(ch.netRevenuePence)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#A7AAA5]">
                    {formatGBP(ch.cogsPence)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#89917A]">
                    {formatGBP(ch.grossProfitPence)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#F4F4F0]">
                    {formatGBP(ch.collectedCashPence)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#A7AAA5]">
                    {formatGBP(ch.bookedOrCommittedPence)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* OPERATIONS & INVENTORY */}
      <section className="grid gap-8 lg:grid-cols-2">
        {/* Workshop Profitability */}
        <div className="space-y-4 border border-[#3A3E40] bg-[#202324] p-6">
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[#89917A]">
            Workshop &amp; Engineering Profitability
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <p className="font-mono text-[10px] uppercase text-[#A7AAA5]">Total / Completed</p>
              <p className="mt-1 font-mono text-lg">
                {ws.totalJobs} / {ws.completedJobs}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-[#A7AAA5]">Authorised Value</p>
              <p className="mt-1 font-mono text-lg">
                {formatGBP(ws.invoicedOrAuthorisedPence)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-[#A7AAA5]">Collected Job Cash</p>
              <p className="mt-1 font-mono text-lg text-[#89917A]">
                {formatGBP(ws.collectedJobRevenuePence)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-[#A7AAA5]">Quoted Labour</p>
              <p className="mt-1 font-mono text-lg">{formatGBP(ws.quotedLabourValuePence)}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-[#A7AAA5]">Parts Cost</p>
              <p className="mt-1 font-mono text-lg">{formatGBP(ws.partsCostPence)}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-[#A7AAA5]">Gross Contribution</p>
              <p className="mt-1 font-mono text-lg text-[#89917A]">
                {formatGBP(ws.grossContributionPence)}
              </p>
            </div>
          </div>

          <div className="border-t border-[#3A3E40] pt-4">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7AAA5]">
              Engineer Utilisation
            </p>
            <div className="space-y-2 text-xs">
              {ws.engineerUtilisation.map((eng) => (
                <div
                  key={eng.engineerId}
                  className="flex items-center justify-between border border-[#3A3E40] bg-[#161819] px-3 py-2"
                >
                  <span>{eng.engineerName}</span>
                  <span className="font-mono text-[#A7AAA5]">
                    {eng.completedJobs}/{eng.assignedJobs} jobs ·{" "}
                    {formatGBP(eng.authorisedRevenuePence)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-[#3A3E40] pt-4">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7AAA5]">
              Workshop &amp; Mobile Resource Utilisation
            </p>
            <div className="space-y-2 text-xs">
              {ws.resourceUtilisation.map((res) => (
                <div
                  key={res.resourceId}
                  className="flex items-center justify-between border border-[#3A3E40] bg-[#161819] px-3 py-2"
                >
                  <span>
                    {res.resourceName}{" "}
                    <span className="font-mono text-[10px] uppercase text-[#89917A]">
                      ({res.resourceType})
                    </span>
                  </span>
                  <span className="font-mono text-[#A7AAA5]">{res.assignedJobs} job(s)</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Inventory Profitability */}
        <div className="space-y-4 border border-[#3A3E40] bg-[#202324] p-6">
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[#89917A]">
            Inventory Valuation &amp; Exposure
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <p className="font-mono text-[10px] uppercase text-[#A7AAA5]">SKUs / Units</p>
              <p className="mt-1 font-mono text-lg">
                {inv.totalSkus} / {inv.totalUnitsInStock}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-[#A7AAA5]">Cost Valuation</p>
              <p className="mt-1 font-mono text-lg">
                {formatGBP(inv.inventoryCostValuationPence)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-[#A7AAA5]">Retail Valuation</p>
              <p className="mt-1 font-mono text-lg">
                {formatGBP(inv.inventoryRetailValuationPence)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-[#A7AAA5]">Potential Margin</p>
              <p className="mt-1 font-mono text-lg text-[#89917A]">
                {formatGBP(inv.potentialGrossMarginPence)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-[#A7AAA5]">PO Exposure</p>
              <p className="mt-1 font-mono text-lg">
                {formatGBP(inv.purchaseOrderExposurePence)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-[#A7AAA5]">
                Low / Unallocated SKUs
              </p>
              <p className="mt-1 font-mono text-lg">
                {inv.lowStockSkus.length} / {inv.deadStockSkus.length}
              </p>
            </div>
          </div>

          <div className="border-t border-[#3A3E40] pt-4">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7AAA5]">
              SKU Margin Ledger (Admin Confidential)
            </p>
            <div className="max-h-64 overflow-y-auto border border-[#3A3E40] bg-[#161819]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#3A3E40] font-mono text-[10px] uppercase text-[#A7AAA5]">
                  <tr>
                    <th className="px-3 py-2">SKU</th>
                    <th className="px-3 py-2 text-right">Stock</th>
                    <th className="px-3 py-2 text-right">Cost</th>
                    <th className="px-3 py-2 text-right">Sell</th>
                    <th className="px-3 py-2 text-right">Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3A3E40]/60">
                  {inv.skuBreakdown.map((sku) => (
                    <tr key={sku.sku}>
                      <td className="px-3 py-2">
                        <div className="font-mono text-[11px] text-[#F4F4F0]">{sku.sku}</div>
                        <div className="text-[11px] text-[#A7AAA5]">{sku.description}</div>
                      </td>
                      <td className="px-3 py-2 text-right font-mono">{sku.physicalStock}</td>
                      <td className="px-3 py-2 text-right font-mono text-[#A7AAA5]">
                        {formatGBP(sku.costPricePence)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">
                        {formatGBP(sku.sellingPricePence)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-[#89917A]">
                        {sku.marginPercent}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* CUSTOMERS & AI COMMERCIAL ANALYST */}
      <section className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4 border border-[#3A3E40] bg-[#202324] p-6">
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[#89917A]">
            Customer &amp; Retention Intelligence
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <MetricCard label="Total Customers" value={String(cust.totalCustomers)} />
            <MetricCard label="Registered Bikes" value={String(cust.activeRegisteredBikes)} />
            <MetricCard
              label="Repeat Customers"
              value={`${cust.repeatCustomers} (${cust.repeatRatePercent}%)`}
            />
            <MetricCard
              label="Paid Memberships"
              value={`${cust.paidMembershipsCount} (${cust.membershipConversionPercent}%)`}
            />
            <MetricCard
              label="Avg Transaction Value"
              value={formatGBP(cust.averageTransactionValuePence)}
            />
            <MetricCard
              label="Avg Customer LTV"
              value={formatGBP(cust.averageCustomerLifetimeValuePence)}
              accent
            />
          </div>
        </div>

        <div className="space-y-4 border border-[#3A3E40] bg-[#202324] p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[#89917A]">
              Governed AI Commercial Analyst
            </h2>
            <span className="border border-[#89917A]/50 px-2 py-0.5 font-mono text-[10px] uppercase text-[#89917A]">
              Read-Only
            </span>
          </div>
          <p className="border border-[#3A3E40] bg-[#161819] p-3 font-mono text-[11px] text-[#A7AAA5]">
            {analyst.governanceNotice}
          </p>
          <div className="space-y-3">
            {analyst.insights.map((item) => (
              <div key={item.title} className="border border-[#3A3E40] bg-[#161819] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-medium text-[#F4F4F0]">{item.title}</h3>
                  <span className="font-mono text-[10px] uppercase text-[#89917A]">
                    {item.confidence}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#A7AAA5]">{item.evidence}</p>
                <p className="mt-2 font-mono text-[11px] text-[#F4F4F0]">
                  Action: {item.recommendation}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* KPI AUDIT DEFINITIONS */}
      <section className="space-y-4">
        <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[#89917A]">
          Auditable KPI Definitions &amp; Data Sources
        </h2>
        <div className="overflow-x-auto border border-[#3A3E40] bg-[#202324]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#3A3E40] bg-[#161819] font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7AAA5]">
              <tr>
                <th className="px-4 py-3">KPI</th>
                <th className="px-4 py-3">Authoritative Source</th>
                <th className="px-4 py-3">Calculation Formula</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3A3E40]">
              {report.kpiDefinitions.map((def) => (
                <tr key={def.kpi}>
                  <td className="px-4 py-3 font-medium text-[#F4F4F0]">{def.kpi}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#89917A]">{def.source}</td>
                  <td className="px-4 py-3 text-[#A7AAA5]">{def.formula}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className="border border-[#3A3E40] bg-[#161819] p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7AAA5]">{label}</p>
      <p className={`mt-2 text-2xl font-extralight ${accent ? "text-[#89917A]" : "text-[#F4F4F0]"}`}>
        {value}
      </p>
      {sub && <p className="mt-1 font-mono text-[10px] text-[#A7AAA5]">{sub}</p>}
    </div>
  );
}
