# DIRECTIVE 009 — Commercial Intelligence & Financial Control Audit & Architecture

**Date:** 2026-12-22  
**Project:** AVORRIA Performance Engineering

---

## 1. Pre-Implementation Audit

| Module | Existing Data Source | Identified Gaps & Duplication Risks | Directive 009 Resolution |
|---|---|---|---|
| Bookings & Services | `db.bookings`, `SERVICE_CATALOGUE` | Bookings store VAT-inclusive or pre-launch estimates (`estimatedTotalPence`) with `paymentStatus: not_charged_prelaunch` | Never count uncollected bookings as collected cash; compute VAT position explicitly (`vatRateBps = 2000` configurable, default UK 20% only where VAT-registered) |
| Workshop & Engineering | `db.engineeringJobs`, `db.workshopResources` | `OperationsCentreClient` summed booked value inline | Centralise into `computeWorkshopProfitability()` in `src/lib/intelligence/financial-engine.ts`; separate `quotedLabourPence` from actual `labourCostPence` |
| Inventory & Purchasing | `db.inventoryItems`, `db.inventoryMovements`, `db.purchaseRequests` | No SKU valuation, PO financial exposure, or dead-stock analysis | Add `computeInventoryProfitability()` reading directly from canonical `inventoryItems` & `purchaseRequests` |
| Memberships & Service Plans | `db.memberships`, `db.servicePlanEntitlements`, `db.invoices` | `api/admin/commercial` computed MRR inline | Centralise into `computeUnifiedFinancialSummary()` separating `collected` invoices from `contracted` MRR/ARR |
| Events & Ticketing | `db.events`, `db.eventRegistrations` | `api/admin/events` computed gross/net/cost inline | Unify into channel breakdown (`events` channel) with refund & direct-cost reconciliation |
| Fleet Contracts | `db.fleets`, `db.fleetContracts` | `collectedSpendPence` vs `annualContractPence` | Include in unified commercial ledger as `fleet_contracts` channel |

## 2. Architecture
- **Single Aggregation Layer:** `src/lib/intelligence/financial-engine.ts` (all KPIs have explicit source and formula definitions).
- **Governed AI Analyst:** `src/lib/intelligence/ai-analyst.ts` (read-only, evidence-backed, period-scoped).
- **Executive BI Route:** `/admin/intelligence` + `GET /api/admin/intelligence` (strictly `role === "admin"`, confidential supplier costs never exposed to customers or non-admin staff).
