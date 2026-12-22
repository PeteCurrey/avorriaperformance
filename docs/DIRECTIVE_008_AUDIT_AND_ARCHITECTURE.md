# DIRECTIVE 008 — Engineer Operations & Workshop Management Audit & Architecture

**Date:** 2026-12-22  
**Project:** AVORRIA Performance Engineering

---

## 1. Initial Audit of Existing Reusable Infrastructure

| Domain | Existing State | Directive 008 Extension |
|---|---|---|
| Engineer Portal & Jobs | `EngineerJob` in `src/types/domain.ts`, `/engineer`, `/api/engineer/jobs` | Upgrade into `EngineeringJob` with 14-stage validated state machine, status audit history, inspection outcomes (`pass`, `advisory`, `fail`, `not_applicable`, `not_inspected`), independent QC review, variations, parts allocation & costing |
| Scheduling & Coverage | `lookupPostcodeArea` in `src/lib/booking-calculator.ts` | Reuse postcode/travel-zone rules; add resource-locked scheduling for Workshop Bays + Engineers (`withScheduleLock`) preventing double-booking |
| Bike Passport & Service Records | `addServiceEntryToPassport`, `DigitalBikePassport` | On approved job completion & QC sign-off, create a verified `PassportServiceEntry` without overwriting historic records |
| Bookings, Fleet & Events | `BookingRecord`, `FleetServiceRequest`, `AvorriaEvent` | Unified `createJobFromOrigin` creates 1 individual job per bicycle (even from grouped customer or fleet bookings) |
| Inventory & Purchasing | None | Add `InventoryItem`, `InventoryMovement`, `PurchaseRequest` with concurrency-safe reservation/deduction & non-negative stock enforcement |
| Admin & Operational RBAC | `UserRole` (`customer`, `fleet_manager`, `technician`, `admin`) | Add granular `OperationalRole` (`operations_admin`, `workshop_manager`, `engineer`, `quality_reviewer`, `parts_manager`) enforced server-side |

## 2. Database Migration (`supabase/migrations/0008_operations_and_workshop.sql`)
Additive, non-destructive schema for `workshop_resources`, `engineering_jobs`, `job_status_history`, `job_inspections`, `job_variations`, `inventory_items`, `inventory_movements`, `purchase_requests`, `job_quality_reviews`, and `operational_notifications`. **Not applied remotely.**
