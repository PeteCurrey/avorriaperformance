# DIRECTIVE 008 — Engineer Operations & Workshop Management Readiness Report

**Date:** 2026-12-22  
**Status:** PASS (Unified Job Engine, Scheduling Locks, Independent QC, Variations, Inventory & Passport Integration Verified)

---

## 1. Delivered Capabilities

1. **Audit & Architecture (`docs/DIRECTIVE_008_AUDIT_AND_ARCHITECTURE.md`):**
   - Connected existing booking, postcode/travel-zone calculator, Bike Passport, entitlement, fleet, and AI systems into one unified job-management lifecycle.
2. **Additive Database Migration (`supabase/migrations/0008_operations_and_workshop.sql`):**
   - Adds `workshop_resources`, `engineering_jobs`, `job_status_history`, `job_inspections`, `job_variations`, `inventory_items`, `inventory_movements`, `purchase_requests`, and `job_quality_reviews` with RLS policies.
   - **Not applied remotely** per production governance.
3. **Unified Engineering Job Engine & Scheduling (`src/lib/operations/jobs.ts`):**
   - 14-stage validated state machine (`request_received` → `closed` / `cancelled`) with auditable `statusHistory`.
   - Grouped bookings create individual per-bicycle `EngineeringJob` records.
   - Concurrency-locked scheduling (`withScheduleLock`) preventing engineer and workshop bay/mobile unit double-booking, plus postcode coverage validation.
   - Structured inspection items (`pass`, `advisory`, `fail`, `not_applicable`, `not_inspected`) with safety-critical failure gating before completion.
   - Independent Quality Control (`submitQualityReview`) rejecting self-approval by the assigned engineer (`403 Forbidden`).
   - Customer additional-work variations (`/api/operations/variations`) rejecting engineer self-approval (`403`) and updating job financials only upon customer approval.
   - Automatic Bike Passport service-record creation upon job completion (`completeJobAndUpdatePassport`).
4. **Parts Inventory & Purchasing (`src/lib/operations/inventory.ts`, `/api/operations/inventory`):**
   - Concurrency-locked stock allocation (`withStockLock`) preventing negative stock, return-to-stock movements, purchase request approval, and goods-received reconciliation.
5. **Operations Centre, Mobile Engineer Workspace & Customer Tracking:**
   - `/admin/operations` (`OperationsCentreClient.tsx`): Today's Operations, Resource Scheduling, Job Queue & QC Approval, Commercial Financials (booked vs collected vs gross contribution), Inventory SKUs, Purchase Orders, and advisory AI Operations Assistant.
   - `/engineer` (`EngineerPortalClient.tsx`): Mobile-first digital job cards with large touch controls, explicit inspection outcomes, variation requests, and passport completion.
   - `/api/account/jobs`: Customer-facing job tracking with `internalNotes` and `partsCostPence` redacted.

## 2. Verification Results

| Check | Result | Scope |
|---|---|---|
| TypeScript (`tsc --noEmit`) | **0 errors** | Full workspace |
| Vitest (`vitest run`) | **30 / 30 passed** | All 9 test suites including Directive 008 job lifecycle, concurrent scheduling locks, safety-critical inspection gating, independent QC, variation approvals, negative-stock prevention, and AI Ops advisory boundary |
| Production Build (`next build`) | **81 / 81 routes built** | All public, portal, operations, and API routes |
| Playwright E2E (`playwright test`) | **12 / 12 passed (14.2s)** | Desktop (`1440×900`), Tablet (`768×1024`), Mobile (`Pixel 7`) |
