# DIRECTIVE 009 — FINANCIAL CONTROL MATRIX

**Project:** AVORRIA Performance Engineering  
**Directive:** 009 — Commercial Intelligence, Financial Control & Business Performance

---

## 1. Revenue, Cash & Tax Controls

| Metric | Authoritative Source | Calculation Rule | Control / Guardrail |
| :--- | :--- | :--- | :--- |
| **Gross Sales** | `engineeringJobs`, `invoices`, `eventRegistrations`, `fleets` | Sum of quoted/authorised job totals, paid membership invoices, paid event ticket gross, and collected fleet spend in period. | Includes discounts prior to deduction; never conflated with net revenue. |
| **Discounts & Entitlements** | `engineeringJobs.discountPence`, `entitlementCoveredPence`, `eventRegistrations.discountAppliedPence` | Sum of explicit discounts and redeemed membership/plan entitlements. | Tracked separately so gross demand and promotional cost remain visible. |
| **Refunds** | `eventRegistrations` (`paymentStatus === "refunded"`) | Sum of refunded ticket amounts in period. | Deducted from gross collected event receipts before VAT extraction. |
| **Collected Cash** | `engineeringJobs.collectedAmountPence`, `invoices` (`paid`), net `eventRegistrations` (`paid` minus `refunded`), `fleets.collectedSpendPence` | Verified cash receipts only. | Unpaid bookings, pending invoices, and unbilled contract balances are excluded. |
| **Booked / Committed Pipeline** | `engineeringJobs` (`gross - discounts - collected`), active `fleetContracts` (`agreedPricePence - collected`) | Uncollected committed or quoted value. | Never added to `collectedCashPence` or `netRevenueExVatPence`. |
| **VAT Position** | `extractVatFromGross(collectedCashPence, vatRatePercent)` | `collectedCashPence - Math.round(collectedCashPence / (1 + vatRate / 100))` | Configurable (`0%` non-VAT registered or `20%` UK standard); never treats VAT-inclusive receipts as net revenue. |
| **Net Revenue (Ex-VAT)** | Derived per channel | `collectedCashPence - vatPositionPence` | Strictly ex-VAT and strictly based on collected receipts. |
| **COGS (Parts & Direct Costs)** | `engineeringJobs.partsCostPence`, `events.directCostPence` | Sum of actual recorded parts/direct costs. | Booked labour value is never treated as actual labour cost. |
| **Gross Profit & Margin** | Derived | `netRevenueExVatPence - cogsPence`; margin `= Math.round((grossProfit / netRevenue) * 100)` | Returns `0%` when `netRevenueExVatPence === 0`. |

---

## 2. Inventory & Purchasing Controls

| Control | Implementation | Purpose |
| :--- | :--- | :--- |
| **Cost vs. Retail Valuation** | `sum(costPricePence * physicalStock)` vs `sum(sellingPricePence * physicalStock)` | Separates balance-sheet cost exposure from potential retail value. |
| **Purchase Order Exposure** | `purchaseRequests` in `approved` or `ordered` state | Tracks committed supplier spend separately from received stock. |
| **Low-Stock & Dead-Stock** | `getAvailableStock(item) <= reorderThreshold` / stocked SKUs with zero `allocate` movements | Prevents over-ordering and highlights slow-moving capital. |

---

## 3. AI Commercial Analyst Controls

| Prohibited Action | Enforcement |
| :--- | :--- |
| Invent missing financial figures | `runAiCommercialAnalyst` accepts only `UnifiedCommercialReport` fields and outputs `evidence` citing exact period figures. |
| Change product pricing | Read-only function; no write access to `services`, `inventoryItems`, or `ecosystem-store`. |
| Authorise refunds or POs | Read-only function; recommendations explicitly state authorised human approval is required. |
| Modify accounting records | No mutation methods or ledger write capabilities exposed to the analyst. |
