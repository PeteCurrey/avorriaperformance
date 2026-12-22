# DIRECTIVE 011 — FINANCIAL PERSISTENCE REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 011 — Supabase Production Architecture & Persistence Engine

---

## 1. Transactional Ledger & Partial Refund Support

- Preserved `public.financial_ledger_entries.idempotency_key text unique not null` from `0009`.
- Added `public.post_financial_ledger_entry(...)` (`ON CONFLICT (idempotency_key) DO NOTHING`) in `0010_database_security_and_integrity.sql`.
- **Verified in Real PostgreSQL (`PGlite`):**
  - Distinct partial refunds (`refund:evt_1:part1`, `refund:evt_1:part2`) for the same `reference_id` persist as separate immutable ledger rows without key collision.
  - Replaying `refund:evt_1:part1` returns the existing ledger UUID without creating a duplicate posting.
- Combined with `src/lib/intelligence/financial-engine.ts`, Gross Sales, Discounts, Refunds, VAT, Net Revenue (Ex-VAT), COGS, Gross Profit, Collected Cash, Booked Pipeline, and Contracted ARR remain reconciled to underlying records.
