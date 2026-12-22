# DIRECTIVE 012 — TRANSACTION AND CONCURRENCY REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 012 — Hosted Supabase Staging, Integration & Production Release Rehearsal

---

## 1. Execution Status

- **Hosted PostgreSQL Concurrency:** **BLOCKED (Not Executed)** — Pending isolated staging Supabase project.
- **Local PostgreSQL & Application Concurrency (Verified):**
  - `schedule_engineering_job(...)` + partial unique indexes reject overlapping active engineer/bay reservations.
  - `allocate_inventory_to_job(...)` with `SELECT ... FOR UPDATE` and `idempotency_key` prevents negative stock and duplicate deductions.
  - `post_financial_ledger_entry(...)` supports multiple partial refunds (`refund:evt_1:part1`, `refund:evt_1:part2`) and deduplicates replays.
  - Explicit `BEGIN` / `ROLLBACK` leaves zero uncommitted rows.
