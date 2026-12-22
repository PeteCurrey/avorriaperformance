# DIRECTIVE 007 — Events, Community & Experiences Platform Readiness Report

**Date:** 2026-12-22  
**Status:** PASS (Event Lifecycle, Capacity Concurrency, QR Check-In, Membership Gating & AI Event Intelligence Verified)

---

## 1. Delivered Capabilities

1. **Audit & Architecture (`docs/DIRECTIVE_007_AUDIT_AND_ARCHITECTURE.md`):**
   - Extended existing `AvorriaEvent`, `EventRegistration`, membership entitlement, Bike Passport, and Stripe webhook modules without duplicating customer or subscription records.
2. **Additive Database Migration (`supabase/migrations/0007_events_and_ticketing.sql`):**
   - Extends `events` and `event_registrations` and adds `event_ticket_types`, `event_feedback`, and `corporate_event_enquiries` with RLS policies.
   - **Not applied remotely** per production governance.
3. **Events Engine, Capacity Lock & QR Check-In (`src/lib/events/service.ts`):**
   - Transaction-safe per-event concurrency locking (`withEventCapacityLock`) preventing overbooking under simultaneous registrations.
   - Automatic waitlist placement when full and automatic waitlist promotion with fresh `AV-TKT-XXXX` QR ticket generation upon cancellation.
   - Server-side membership discount & member-exclusive gating (`AVORRIA Plus` / `Performance`).
   - Optional Bike Passport association on registration (never misrepresented as a mechanical service record).
   - Organiser/admin-scoped QR ticket check-in (`/api/events/checkin`) rejecting duplicate check-ins (`409 Conflict`) and unauthorised roles (`403 Forbidden`).
4. **Public Discovery, Detail Pages, Feedback & Corporate Enquiries:**
   - `/events` with category and location filters, `/events/[slug]` detail pages with full venue, skill/equipment, accessibility, cancellation policy, and QR ticket display.
   - `/api/events/feedback` for post-event ratings and technical issue notes (stored separately from verified service records).
   - `/api/events/corporate` for private/corporate/club event enquiries without auto-confirming bookings.
   - `/api/admin/events` for event creation, publication gating (requires venue & cancellation policy), cancellation, and net ticket revenue vs direct cost contribution reporting.
5. **AI Event Intelligence (`src/lib/events/ai-events.ts`):**
   - Recommends events from disclosed interests and Bike Passport maintenance status without inferring health/fitness or auto-registering users.

## 2. Verification Results

| Check | Result | Scope |
|---|---|---|
| TypeScript (`tsc --noEmit`) | **0 errors** | Full workspace |
| Vitest (`vitest run`) | **27 / 27 passed** | All 8 test suites including concurrent capacity lock, waitlist promotion, member gating, QR check-in & AI Event Intelligence |
| Production Build (`next build`) | **77 / 77 routes built** | All public, portal, and API routes |
| Playwright E2E (`playwright test`) | **12 / 12 passed (14.8s)** | Desktop (`1440×900`), Tablet (`768×1024`), Mobile (`Pixel 7`) |
