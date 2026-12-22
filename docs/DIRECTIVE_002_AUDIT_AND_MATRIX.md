# DIRECTIVE 002 — Repository Audit & Feature Implementation Matrix

**Date:** 2026-12-22  
**Project:** AVORRIA Performance — Complete Digital Ecosystem

---

## 1. Phase One — Repository & Architecture Audit

| Layer | Existing State | Missing / Target State |
|---|---|---|
| Public Website | 35 routes (`/` to `/areas/[slug]`), locked matte graphite `#292C2D` & sage `#89917A` identity, `AVORRIA` wordmark, Sprinter L3H2 asset | Add `/service-plans`, `/ai-bike-doctor`, `/events` public routes; link into primary navigation and conversion journeys |
| Booking & Enquiries | `POST /api/bookings`, `POST /api/enquiries`, `GET /api/services`, Zod validation, postcode zone calculator | Connect booking flow with registered bike selection & verified entitlement rules |
| Auth & RBAC | None active (only SQL schema draft in `0001_avorria_core_schema.sql`) | Implement signed `httpOnly` session auth + RBAC (`customer`, `fleet_manager`, `technician`, `admin`), `/login`, `/account`, `/engineer`, `/admin`, `/fleet` |
| Digital Bike Passport | Static specimen page `/passport` | Full multi-bike registry, unique `AV-BIKE-XXXX` ID, QR code (`/passport/[bikeId]`), privacy redaction on public QR, ownership transfer requests, auditable service records |
| AI Cycling Intelligence | None | AI Bike Doctor, Service Advisor, Maintenance Assistant, Bike Builder, Suspension Advisor, Workshop Assistant, Service Reporting + rate limiting & safety governance |
| Memberships & Service Plans | Static `/memberships` proposed plans | Separate `AVORRIA Free / Plus / Performance` memberships and 5 `Service Plans` (`Essential Bike Care`, `Performance Maintenance`, `Complete Bike Care`, `Suspension Care`, `E-bike Maintenance`) with server-side entitlement tracking & Stripe-ready webhook verification |
| Fleet Management | `/fleet-maintenance` brochure page | Full `/fleet` portal: business accounts, multi-site locations, fleet asset IDs, QR codes, defect reporting, downtime & expenditure reporting, downloadable CSV |
| Events Platform | None | `/events` calendar, categories, capacity, waitlist, member-exclusive events, registration & cancellation, admin management |
| Engineer & Admin Portals | None | `/engineer` (assigned jobs, checklists, parts, voice-to-text notes, customer sign-off, immutable historic records) & `/admin` (control centre + Commercial Reporting distinguishing collected vs projected revenue) |

## 2. External Integration Status

- **Supabase / Postgres:** No `.env` credentials linked yet; full RLS SQL migrations (`0001` + `0002`) provided alongside local server-side store for full end-to-end testing.
- **Stripe:** No `STRIPE_SECRET_KEY` configured yet; server-side Stripe checkout & webhook verification module implemented with strict `verified_payment_required` entitlement guardrails.
- **LLM Provider:** No external LLM key configured; deterministic bike-data-grounded AI engine implemented with rate limiting and strict separation of AI suggestions vs technician-confirmed findings.
