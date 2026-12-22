# DIRECTIVE 010 — OPERATIONAL CONCURRENCY REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 010 — Database Integration, Security & Production Acceptance

---

## 1. Concurrency & Safety Controls Verified

All operational concurrency tests in `tests/integration/directive-008-operations.test.ts` and `tests/integration/directive-010-assurance.test.ts` execute against the in-process mutex/lock layer (`src/lib/operations/jobs.ts`, `src/lib/operations/inventory.ts`):

| Scenario | Mechanism | Observed Result |
| :--- | :--- | :--- |
| Simultaneous engineer scheduling | In-process slot lock (`scheduleEngineeringJob`) | **PASS** — `Promise.all` returns 1 success and 1 `409 Conflict`. |
| Simultaneous workshop bay / mobile unit scheduling | Resource conflict check (`resourceId` + `scheduledDate` + `scheduledWindow`) | **PASS** — Double-booking blocked (`409`). |
| Simultaneous inventory allocation | Stock guard (`getAvailableStock` + atomic decrement) | **PASS** — `physicalStock` floors at `0`, never negative. |
| Self-QC approval attempt | `submitQualityReview` compares `reviewerId !== job.assignedEngineerId` | **PASS** — Returns `403 Forbidden`. |
| Safety-critical inspection failure | `transitionJobStatus` checks unresolved `safetyCritical` failures | **PASS** — Blocks completion (`400`) until resolved. |
| Completed job silent reopen | `VALID_TRANSITIONS` state machine | **PASS** — Rejects `completed -> in_progress`. |
| Customer variation replay | `variation.status !== "pending"` guard | **PASS** — Second approval rejected (`400`). |

---

## 2. Database-Level Concurrency Gap (Pending Postgres)

- In a multi-instance serverless deployment (e.g., Vercel Functions + Supabase Postgres), in-memory Node.js locks do not coordinate across isolated instances.
- **Required for Production:** Enforce row-level `SELECT ... FOR UPDATE` inside Postgres RPCs for inventory allocation and partial unique indexes on `engineering_jobs` for engineer/resource slot reservations (captured in `DIRECTIVE_010_PRODUCTION_RELEASE_PLAN.md`).
