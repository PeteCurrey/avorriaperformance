# DIRECTIVE 004 — Memberships, Service Plans & Recurring Revenue Report

**Date:** 2026-12-22  
**Status:** PASS (Test-mode Stripe webhook lifecycle, Entitlement Engine, Booking integration & Commercial Analytics verified)

---

## 1. Delivered Capabilities

1. **Database Migration (`supabase/migrations/0004_recurring_revenue_entitlements.sql`):**
   - Adds `membership_plans_config`, `service_plans_config`, `promotional_codes`, `entitlement_transactions` (with unique `(entitlement_id, booking_reference)` partial index preventing duplicate redemption), `subscription_invoices`, and `stripe_webhook_events` (for idempotent webhook deduplication).
   - **Not applied remotely** per governance; live billing remains gated behind Stripe test-mode configuration.
2. **Central Server-Side Entitlement Engine (`src/lib/entitlements.ts`):**
   - Computes verified membership labour discounts (`AVORRIA Free` 0%, `AVORRIA Plus` 15%, `AVORRIA Performance` 20%) and active service plan remaining visits.
   - Enforces bicycle eligibility, bike-specific binding, expiry checks, non-negative balances, and duplicate booking redemption prevention.
3. **Stripe Test-Mode Subscription Lifecycle (`src/app/api/subscriptions/route.ts`, `src/app/api/stripe/webhook/route.ts`):**
   - Supports `checkout.session.completed`, `invoice.payment_succeeded` (renewal), `invoice.payment_failed` (revokes verified benefits & logs failed invoice), `customer.subscription.deleted` (cancellation), and event deduplication via `processedStripeEvents`.
   - Never grants paid benefits from client-side state.
4. **Booking Engine Integration (`/book`, `src/app/api/bookings/route.ts`):**
   - Identifies active verified memberships and eligible service plan entitlements server-side, applies member labour discounts or included service credits, records `entitlement_transactions`, and prevents browser-supplied discount tampering.
5. **12-Section Commercial Customer Account (`/account`):**
   - `Overview`, `Membership`, `Service Plans`, `My Bikes`, `Bike Passports`, `Service History`, `Maintenance`, `Bookings`, `Payments & Invoices`, `AI Assistant`, `Events`, `Account Settings`.
6. **Administrative Commercial Controls & Revenue Analytics (`src/app/api/admin/commercial/route.ts`):**
   - Allows admins to update future membership pricing (preserving `contractPricePence` on existing active subscriptions) and create promotional codes.
   - Separates **Collected Subscription Revenue**, **Contracted MRR / ARR**, **Projected Booking Pipeline**, **Failed Payments**, and **Entitlement Utilisation**.

## 2. Verification Results

| Check | Result | Scope |
|---|---|---|
| TypeScript (`tsc --noEmit`) | **0 errors** | Full workspace |
| Vitest (`vitest run`) | **19 / 19 passed** | Booking calculator, APIs, RBAC, Passport isolation, Stripe test-mode lifecycle, entitlement allocation/redemption & duplicate prevention |
| Production Build (`next build`) | **65 / 65 routes built** | All public, portal, and API routes |
| Playwright E2E (`playwright test`) | **12 / 12 passed (19.0s)** | Desktop (`1440×900`), Tablet (`768×1024`), Mobile (`Pixel 7`) |
