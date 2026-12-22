# DIRECTIVE 003 — Digital Bike Identity & Passport Platform Report

**Date:** 2026-12-22  
**Status:** PASS (End-to-End Customer Journey, Security & Responsive QA Verified)

---

## 1. Delivered Capabilities

1. **Database Migration (`supabase/migrations/0003_digital_bike_identity.sql`):**
   - Extends `bicycles` with frame colour, SHA-256 `serial_hash` unique active index, purchase retailer/price, e-bike classification/motor/battery, draft status, photos, and documents.
   - Adds normalised `bicycle_components`, `maintenance_schedules`, and `bicycle_ownership_history` tables with Row-Level Security (RLS) policies.
   - **Not applied remotely** per Architecture Governance.
2. **Customer Accounts & Authentication (`/login`, `/forgot-password`, `/account`):**
   - Full 9-section account navigation (`Overview`, `My Bikes`, `Bike Passports`, `Bookings`, `Service History`, `Maintenance`, `Membership`, `AI Assistant`, `Account Settings`), profile/password updates (`PATCH /api/auth/profile`), and password recovery (`POST /api/auth/recover`).
3. **Guided Bike Registration & Duplicate Prevention (`/account`, `POST /api/passports`):**
   - 3-step guided registration capturing make, model, year, category, size, colour, serial number, purchase details, description, drivetrain/brakes/tyres, and e-bike motor/battery specs.
   - Supports saving incomplete `draft` registrations and blocks duplicate active serial numbers (`409 Conflict`).
4. **Editable 21-Category Component Inventory & Maintenance Intelligence (`/passport/[id]`, `/api/passports/[id]/components`, `/api/passports/[id]/maintenance`):**
   - Supports all 21 bicycle component categories, replacement history, and configurable `time_based`, `usage_based`, `service_specific`, and `technician_recommended` intervals with `optimal`, `upcoming`, and `overdue` status calculation.
5. **Digital Bike Passport, QR Code, Ownership Transfer & Service Integration (`/passport/[id]`, `/book`, `/engineer`):**
   - Unique `AV-BIKE-XXXX` IDs and QR codes (`PassportQrCode`) resolving to `/passport/[id]`.
   - Public QR views strictly redact owner contact details, serial numbers, and purchase pricing.
   - Ownership transfers support initiation and recipient consent/acceptance (`POST /api/passports/[id]/transfer`) while preserving historic technician-attributed service records.
   - `/book` links bookings to registered bikes (`registeredBikeId`), and `/engineer` sign-off updates the Digital Bike Passport automatically.

## 2. Verification & Security Results

| Check | Result | Scope |
|---|---|---|
| TypeScript (`tsc --noEmit`) | **0 errors** | Full workspace |
| Vitest (`vitest run`) | **17 / 17 passed** | Booking calculator, APIs, RBAC isolation, QR privacy redaction, serial hashing, maintenance status, ownership transfer record preservation, AI safety, Stripe HMAC |
| Production Build (`next build`) | **64 / 64 routes built** | All public, portal, and API routes |
| Playwright E2E (`playwright test`) | **12 / 12 passed (29.4s)** | Desktop (`1440×900`), Tablet (`768×1024`), Mobile (`Pixel 7`) including full login → guided bike registration → QR Bike Passport journey |

## 3. QA Screenshots
- `tests/e2e/screenshots/passport-desktop-chrome.png`
- `tests/e2e/screenshots/passport-tablet-chrome.png`
- `tests/e2e/screenshots/passport-mobile-chrome.png`
