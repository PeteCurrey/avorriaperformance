# DIRECTIVE 010 — FINANCIAL RECONCILIATION REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 010 — Database Integration, Security & Production Acceptance

---

## 1. Source-to-Report Reconciliation

Verified in `tests/integration/directive-009-intelligence.test.ts` and `tests/integration/directive-010-assurance.test.ts`:

- **VAT vs. Net Revenue Separation:** `extractVatFromGross(grossPence, vatRatePercent)` guarantees `netRevenueExVatPence + vatPositionPence === collectedCashPence` across `0%` and `20%` regimes.
- **Cash vs. Booked Pipeline Separation:** `sum(channels.collectedCashPence) === financialPerformance.collectedCashPence` and `sum(channels.bookedOrCommittedPence) === financialPerformance.bookedUncollectedPipelinePence`. Unpaid job quotes and unbilled fleet contract balances never inflate collected cash or net revenue.
- **Inventory Valuation & PO Exposure:** `inventoryCostValuationPence`, `inventoryRetailValuationPence`, `potentialGrossMarginPence`, and `purchaseOrderExposurePence` reconcile deterministically to `inventoryItems` and `purchaseRequests`.

---

## 2. Ledger Idempotency & Partial Refund Investigation

- **Finding:** `0009_commercial_intelligence.sql` defines `financial_ledger_entries.idempotency_key text unique not null` (rather than `UNIQUE (source_type, source_id, entry_type)`).
- **Assessment:** Using a unique `idempotency_key` (e.g., `stripe:evt_123` or `refund:pi_123:re_456`) **does** support partial refunds, multiple instalment payments, and repeated adjustments without colliding, while still preventing duplicate webhook/event postings.
- **Tax Accounting Caveat:** `financial-engine.ts` applies a uniform configurable `vatRatePercent` across collected receipts for executive reporting. When mixed VAT-rated items (e.g., zero-rated vs. 20% standard-rated parts/services) are introduced, transaction-level `vat_pence` from `financial_ledger_entries` should be summed directly rather than derived from a single aggregate rate.
