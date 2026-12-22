# DIRECTIVE 010 — PERFORMANCE REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 010 — Database Integration, Security & Production Acceptance

---

## 1. Current Performance Profile

- **Vitest Suite (`41` tests across `11` files):** Completes in `~5.4s` (`fileParallelism: false` to prevent JSON file lock contention).
- **Playwright E2E Suite (`12` tests):** Completes in `~13.9s` across desktop, tablet, and mobile viewports.
- **Next.js Production Build:** `82` static/SSG pages prerendered; shared first-load JS bundle is `103 kB`; `/admin/intelligence` first-load JS is `115 kB`.

## 2. Scaling & Database Optimisation Notes (Pre-Production)

1. **JSON Store Bottleneck:** `readEcosystemDb()` / `writeEcosystemDb()` reads and serialises the full `ecosystem.json` file per request. This is suitable for single-node development/assurance, not concurrent production traffic.
2. **Postgres Indexing:** `0009_commercial_intelligence.sql` includes `idx_ledger_occurred_channel (occurred_at, channel)`. Once migrated to Postgres, add composite indexes on `engineering_jobs (scheduled_date, assigned_engineer_id)` and `inventory_movements (item_id, movement_type)` to avoid sequential scans on dashboard aggregations.
3. **N+1 Avoidance:** `buildUnifiedCommercialReport` performs single-pass in-memory reductions; when ported to SQL, implement via `GROUP BY` aggregate queries or Postgres views rather than per-job/per-SKU loops.
