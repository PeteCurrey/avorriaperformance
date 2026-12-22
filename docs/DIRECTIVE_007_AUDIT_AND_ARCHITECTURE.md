# DIRECTIVE 007 — Events, Community & Experiences Audit & Architecture

**Date:** 2026-12-22  
**Project:** AVORRIA Performance Engineering

---

## 1. Existing Reusable Functionality & Gaps

| Layer | Existing State | Directive 007 Extension |
|---|---|---|
| Events & Registrations | Basic `AvorriaEvent` & `EventRegistration` in `src/types/domain.ts`, `/events`, `/api/events` | Extend with `EventTicketType[]`, venue/postcode, registration window, `EventStatus`, `pricePaidPence`, cryptographic `ticketCode` for QR check-in, optional `passportId`, waitlist, refunds, and `EventFeedback` |
| Membership & Entitlements | `getUserEntitlementSummary` in `src/lib/entitlements.ts` | Enforce server-side member event discounts (`AVORRIA Plus` / `Performance`), early access, and member-only ticket eligibility |
| Stripe Test-Mode Webhooks | `src/lib/stripe.ts` & `src/app/api/stripe/webhook/route.ts` | Extend to handle `productType: "event_ticket"` checkout completion, capacity release on expiry, and `charge.refunded` |
| Bike Passport & AI | `DigitalBikePassport`, `src/lib/ai/` | Optional bicycle association on registration (never forced, never written as a mechanical service record); add AI Event Intelligence |
| Corporate & Fleet | `FleetOrganisation`, `CommercialEnquiryRecord` | Connect private/corporate event enquiries (`/api/events/corporate`) without auto-confirming bookings |

## 2. Database Migration Plan (`supabase/migrations/0007_events_and_ticketing.sql`)
Additive, non-destructive extension of `events` and `event_registrations`, plus `event_ticket_types`, `event_feedback`, `corporate_event_enquiries`, and `event_costs`. **Not applied remotely.**
