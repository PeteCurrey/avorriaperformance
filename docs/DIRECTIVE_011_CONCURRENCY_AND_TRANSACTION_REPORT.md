# DIRECTIVE 011 — CONCURRENCY AND TRANSACTION REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 011 — Supabase Production Architecture & Persistence Engine

---

## 1. Database-Enforced Concurrency (`0010_database_security_and_integrity.sql`)

1. **Scheduling Exclusion:**
   - Added partial unique indexes `idx_engineering_jobs_engineer_slot` and `idx_engineering_jobs_resource_slot` on `public.engineering_jobs` for active statuses (`status NOT IN ('completed', 'closed', 'cancelled')`).
   - Added `public.schedule_engineering_job(...)` using `SELECT ... FOR UPDATE` and recording `job_status_history`.
   - Verified in real PostgreSQL (`PGlite`): double-booking the same engineer/bay/slot raises a PostgreSQL unique constraint error.
2. **Atomic Inventory Allocation & PO Reconciliation:**
   - Added `ordered_stock` (`CHECK (ordered_stock >= 0)`) and `inventory_movements.idempotency_key text unique`.
   - Added `public.allocate_inventory_to_job(...)` and `public.reconcile_goods_received(...)` using `SELECT ... FOR UPDATE`.
   - Verified in real PostgreSQL (`PGlite`): replay of the same `idempotency_key` does not double-deduct stock, and over-allocation raises `Insufficient available stock` leaving `physical_stock` unchanged.
3. **Transaction Rollback:** Verified `BEGIN` -> `INSERT` -> `ROLLBACK` leaves zero uncommitted rows.
