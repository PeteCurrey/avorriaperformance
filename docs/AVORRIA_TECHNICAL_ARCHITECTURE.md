# AVORRIA — Technical Architecture

**Version:** 1.0  
**Stack:** Next.js (App Router) · React · TypeScript · Tailwind CSS v4 · Vitest · Playwright

---

## 1. Architectural Principles

1. **Public Commercial Foundation First:** All public-facing marketing, service catalogue, geographic, membership, commercial, and booking routes render fast, accessible semantic HTML with Server Components by default.
2. **Centralised Configurable Catalogue:** Service definitions, pricing, durations, bicycle eligibility, technician capability requirements, exclusions, and publication status live in a single typed source (`src/data/services.ts`), never hardcoded in UI components.
3. **Genuine Appointment-Request Workflow:** Until a live calendar/dispatch backend and Stripe payment gateway are provisioned and tested, `/book` operates as a validated appointment-request workflow that persists bookings via `POST /api/bookings`, returns a server-generated booking reference only after persistence succeeds, and never simulates real-time calendar slots or charges cards.
4. **Capability & Safety Guardrails:** Specialist work (hydraulic brakes, suspension, e-bike diagnostics) is explicitly separated from routine mobile servicing, with customer-approval requirements for parts and additional work built into both the data model and UI.
5. **Admin & Digital Bike Passport Separation:** Data models (`Customer`, `Bicycle`, `DigitalBikePassport`, `ServiceRecord`, `BookingRequest`, `CommercialEnquiry`, `MembershipPlan`) are typed in `src/types/domain.ts` with PostgreSQL/Supabase RLS SQL migrations in `supabase/migrations/0001_avorria_core_schema.sql`. No privileged keys or unauthenticated admin mutations are exposed to the browser.

## 2. Directory Structure

```text
src/
  app/
    (public)/ or root routes:
      page.tsx                          # Homepage
      about/page.tsx
      services/page.tsx
      services/[slug]/page.tsx          # 8 service detail routes
      performance/page.tsx
      performance/[slug]/page.tsx       # 4 performance routes
      mobile-workshop/page.tsx
      memberships/page.tsx
      business/page.tsx
      fleet-maintenance/page.tsx
      workplace/page.tsx
      areas/page.tsx
      areas/[slug]/page.tsx             # 8 South Yorkshire & East Midlands pages
      contact/page.tsx
      book/page.tsx                     # Multi-step booking & quotation journey
      faq/page.tsx
      terms/page.tsx                    # Booking, cancellation, parts, warranty, e-bike terms
      passport/page.tsx                 # Digital Bike Passport overview & specimen record
    api/
      bookings/route.ts                 # POST validated booking request
      enquiries/route.ts                # POST validated commercial/contact enquiry
      services/route.ts                 # GET published service catalogue
    sitemap.ts
    robots.ts
  components/
    layout/                             # Header, Footer, Breadcrumbs, Container
    sections/                           # Editorial homepage & landing sections
    booking/                            # Interactive multi-step booking engine
    forms/                              # Commercial & contact enquiry forms
    seo/                                # JSON-LD structured data helpers
  data/
    services.ts                         # Central editable service catalogue
    areas.ts                            # Geographic coverage & zone rules
    memberships.ts                      # Proposed membership plans & fair-use rules
    assets.ts                           # Provisional asset register
  lib/
    booking-calculator.ts               # Postcode zone, travel charge, multi-bike & min-value logic
    validation.ts                       # Zod/runtime schemas for bookings & enquiries
    store.ts                            # Server-side JSON persistence for local/staging verification
  types/
    domain.ts                           # Core TypeScript domain models
```
