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
    <div className="space-y-12 text-ink">
      {/* Header & Controls */}
      <div className="flex flex-col gap-6 border-b border-line pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] text-accent">
            AVORRIA Executive Control · Directive 009
          </p>
          <h1 className="mt-2 text-3xl font-normal tracking-tight text-ink sm:text-4xl">
            Commercial Intelligence Centre
          </h1>
          <p className="mt-2 max-w-2xl text-sm font-light text-muted">
            Unified financial control across workshop engineering, mobile servicing, memberships,
            events, fleet contracts, and parts inventory. Collected cash is strictly separated from
            booked/committed pipeline and VAT.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/operations"
            className="border border-line bg-page px-4 py-2 font-mono text-[11px] text-ink transition hover:border-accent"
          >
            Operations Centre
          </Link>
          <Link
            href="/account"
            className="border border-line bg-page px-4 py-2 font-mono text-[11px] text-muted transition hover:border-accent hover:text-ink"
          >
            Account
          </Link>
        </div>
      </div>

      {/* Period & VAT Filter Bar */}
      <form
        onSubmit={applyFilters}
        className="rounded-card grid gap-4 border border-line bg-page p-5 sm:grid-cols-4 sm:items-end"
      >
        <div>
          <label className="block font-mono text-[10px] text-muted">
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1.5 w-full border border-line bg-panel px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] text-muted">
            End Date
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="mt-1.5 w-full border border-line bg-panel px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] text-muted">
            VAT Regime
          </label>
          <select
            value={vatRate}
            onChange={(e) => setVatRate(e.target.value)}
            className="mt-1.5 w-full border border-line bg-panel px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value="20">20% UK Standard VAT</option>
            <option value="0">0% Non-VAT Registered</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="border border-accent bg-accent-fill px-5 py-2.5 font-mono text-[11px] text-on-fill transition hover:bg-accent-fill disabled:opacity-50"
        >
          {loading ? "Recalculating..." : "Apply Period"}
        </button>
      </form>

      {error && (
        <div className="rounded-card border border-red-500/40 bg-red-950/30 p-4 font-mono text-xs text-red-200">
          {error}
        </div>
      )}

      {/* TODAY */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs text-accent">
            Today · {report.today.date}
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-card border border-line bg-page p-5">
            <p className="font-mono text-[10px] text-muted">
              Bookings Created Today
            </p>
            <p className="mt-2 text-3xl font-normal text-ink">
              {report.today.bookingsCount}
            </p>
          </div>
          <div className="rounded-card border border-line bg-page p-5">
            <p className="font-mono text-[10px] text-muted">
              Completed Engineering Jobs
            </p>
            <p className="mt-2 text-3xl font-normal text-ink">
              {report.today.completedJobsCount}
            </p>
          </div>
          <div className="rounded-card border border-line bg-page p-5">
            <p className="font-mono text-[10px] text-muted">
              Collected Payments Today
            </p>
            <p className="mt-2 text-3xl font-normal text-accent">
              {formatGBP(report.today.collectedPaymentsPence)}
            </p>
          </div>
        </div>
      </section>

      {/* FINANCIAL PERFORMANCE */}
      <section className="space-y-4">
        <h2 className="font-mono text-xs text-accent">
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
        <h2 className="font-mono text-xs text-accent">
          Commercial Channel Breakdown
        </h2>
        <div className="rounded-card overflow-x-auto border border-line bg-page">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line bg-panel font-mono text-[10px] text-muted">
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
            <tbody className="divide-y divide-line">
              {report.channels.map((ch) => (
                <tr key={ch.channel} className="hover:bg-raised/60">
                  <td className="px-4 py-3 font-medium text-ink">{ch.channel}</td>
                  <td className="px-4 py-3 text-right font-mono">{formatGBP(ch.grossSalesPence)}</td>
                  <td className="px-4 py-3 text-right font-mono text-muted">
                    {formatGBP(ch.discountsPence)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-muted">
                    {formatGBP(ch.refundsPence)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-muted">
                    {formatGBP(ch.vatPence)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-ink">
                    {formatGBP(ch.netRevenuePence)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-muted">
                    {formatGBP(ch.cogsPence)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-accent">
                    {formatGBP(ch.grossProfitPence)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-ink">
                    {formatGBP(ch.collectedCashPence)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-muted">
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
        <div className="rounded-card space-y-4 border border-line bg-page p-6">
          <h2 className="font-mono text-xs text-accent">
            Workshop &amp; Engineering Profitability
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <p className="font-mono text-[10px] text-muted">Total / Completed</p>
              <p className="mt-1 font-mono text-lg">
                {ws.totalJobs} / {ws.completedJobs}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] text-muted">Authorised Value</p>
              <p className="mt-1 font-mono text-lg">
                {formatGBP(ws.invoicedOrAuthorisedPence)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] text-muted">Collected Job Cash</p>
              <p className="mt-1 font-mono text-lg text-accent">
                {formatGBP(ws.collectedJobRevenuePence)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] text-muted">Quoted Labour</p>
              <p className="mt-1 font-mono text-lg">{formatGBP(ws.quotedLabourValuePence)}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] text-muted">Parts Cost</p>
              <p className="mt-1 font-mono text-lg">{formatGBP(ws.partsCostPence)}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] text-muted">Gross Contribution</p>
              <p className="mt-1 font-mono text-lg text-accent">
                {formatGBP(ws.grossContributionPence)}
              </p>
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <p className="mb-2 font-mono text-[10px] text-muted">
              Engineer Utilisation
            </p>
            <div className="space-y-2 text-xs">
              {ws.engineerUtilisation.map((eng) => (
                <div
                  key={eng.engineerId}
                  className="rounded-card flex items-center justify-between border border-line bg-panel px-3 py-2"
                >
                  <span>{eng.engineerName}</span>
                  <span className="font-mono text-muted">
                    {eng.completedJobs}/{eng.assignedJobs} jobs ·{" "}
                    {formatGBP(eng.authorisedRevenuePence)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <p className="mb-2 font-mono text-[10px] text-muted">
              Workshop &amp; Mobile Resource Utilisation
            </p>
            <div className="space-y-2 text-xs">
              {ws.resourceUtilisation.map((res) => (
                <div
                  key={res.resourceId}
                  className="rounded-card flex items-center justify-between border border-line bg-panel px-3 py-2"
                >
                  <span>
                    {res.resourceName}{" "}
                    <span className="font-mono text-[10px] text-accent">
                      ({res.resourceType})
                    </span>
                  </span>
                  <span className="font-mono text-muted">{res.assignedJobs} job(s)</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Inventory Profitability */}
        <div className="rounded-card space-y-4 border border-line bg-page p-6">
          <h2 className="font-mono text-xs text-accent">
            Inventory Valuation &amp; Exposure
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <p className="font-mono text-[10px] text-muted">SKUs / Units</p>
              <p className="mt-1 font-mono text-lg">
                {inv.totalSkus} / {inv.totalUnitsInStock}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] text-muted">Cost Valuation</p>
              <p className="mt-1 font-mono text-lg">
                {formatGBP(inv.inventoryCostValuationPence)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] text-muted">Retail Valuation</p>
              <p className="mt-1 font-mono text-lg">
                {formatGBP(inv.inventoryRetailValuationPence)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] text-muted">Potential Margin</p>
              <p className="mt-1 font-mono text-lg text-accent">
                {formatGBP(inv.potentialGrossMarginPence)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] text-muted">PO Exposure</p>
              <p className="mt-1 font-mono text-lg">
                {formatGBP(inv.purchaseOrderExposurePence)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] text-muted">
                Low / Unallocated SKUs
              </p>
              <p className="mt-1 font-mono text-lg">
                {inv.lowStockSkus.length} / {inv.deadStockSkus.length}
              </p>
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <p className="mb-2 font-mono text-[10px] text-muted">
              SKU Margin Ledger (Admin Confidential)
            </p>
            <div className="rounded-card max-h-64 overflow-y-auto border border-line bg-panel">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-line font-mono text-[10px] text-muted">
                  <tr>
                    <th className="px-3 py-2">SKU</th>
                    <th className="px-3 py-2 text-right">Stock</th>
                    <th className="px-3 py-2 text-right">Cost</th>
                    <th className="px-3 py-2 text-right">Sell</th>
                    <th className="px-3 py-2 text-right">Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {inv.skuBreakdown.map((sku) => (
                    <tr key={sku.sku}>
                      <td className="px-3 py-2">
                        <div className="font-mono text-[11px] text-ink">{sku.sku}</div>
                        <div className="text-[11px] text-muted">{sku.description}</div>
                      </td>
                      <td className="px-3 py-2 text-right font-mono">{sku.physicalStock}</td>
                      <td className="px-3 py-2 text-right font-mono text-muted">
                        {formatGBP(sku.costPricePence)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">
                        {formatGBP(sku.sellingPricePence)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-accent">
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
        <div className="rounded-card space-y-4 border border-line bg-page p-6">
          <h2 className="font-mono text-xs text-accent">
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

        <div className="rounded-card space-y-4 border border-line bg-page p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs text-accent">
              Governed AI Commercial Analyst
            </h2>
            <span className="rounded-card border border-accent/50 px-2 py-0.5 font-mono text-[10px] text-accent">
              Read-Only
            </span>
          </div>
          <p className="rounded-card border border-line bg-panel p-3 font-mono text-[11px] text-muted">
            {analyst.governanceNotice}
          </p>
          <div className="space-y-3">
            {analyst.insights.map((item) => (
              <div key={item.title} className="rounded-card border border-line bg-panel p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-medium text-ink">{item.title}</h3>
                  <span className="font-mono text-[10px] text-accent">
                    {item.confidence}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-muted">{item.evidence}</p>
                <p className="mt-2 font-mono text-[11px] text-ink">
                  Action: {item.recommendation}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* KPI AUDIT DEFINITIONS */}
      <section className="space-y-4">
        <h2 className="font-mono text-xs text-accent">
          Auditable KPI Definitions &amp; Data Sources
        </h2>
        <div className="rounded-card overflow-x-auto border border-line bg-page">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line bg-panel font-mono text-[10px] text-muted">
              <tr>
                <th className="px-4 py-3">KPI</th>
                <th className="px-4 py-3">Authoritative Source</th>
                <th className="px-4 py-3">Calculation Formula</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {report.kpiDefinitions.map((def) => (
                <tr key={def.kpi}>
                  <td className="px-4 py-3 font-medium text-ink">{def.kpi}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-accent">{def.source}</td>
                  <td className="px-4 py-3 text-muted">{def.formula}</td>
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
    <div className="rounded-card border border-line bg-panel p-4">
      <p className="font-mono text-[10px] text-muted">{label}</p>
      <p className={`mt-2 text-2xl font-normal ${accent ? "text-accent" : "text-ink"}`}>
        {value}
      </p>
      {sub && <p className="mt-1 font-mono text-[10px] text-muted">{sub}</p>}
    </div>
  );
}
