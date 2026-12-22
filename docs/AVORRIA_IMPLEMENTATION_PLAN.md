# AVORRIA — Implementation Plan

## Phase 1: Foundation & Design System
- Initialise Next.js App Router + TypeScript + Tailwind CSS v4 + Vitest + Playwright.
- Configure `Work Sans` and `IBM Plex Mono` via `next/font/google`.
- Implement design tokens in `src/app/globals.css` and shared layout primitives (`SiteHeader`, `SiteFooter`, `Breadcrumbs`).

## Phase 2: Domain Data & Asset Register
- Build `src/types/domain.ts` covering Services, Areas, Memberships, Bookings, Enquiries, Digital Bike Passport, and Customers.
- Build `src/data/services.ts` with all 19 indicative services, categories, durations, capability tiers, exclusions, and publication flags.
- Build `src/data/areas.ts` for the 8 South Yorkshire and East Midlands locations with genuine postcode prefixes, travel zones, and minimum booking rules.
- Generate high-craft editorial photography assets and log them in `src/data/assets.ts`.

## Phase 3: Public Routes & Editorial Homepage
- Implement the 14-section editorial homepage (`/`).
- Implement core pages (`/about`, `/services`, `/performance`, `/mobile-workshop`, `/memberships`, `/business`, `/fleet-maintenance`, `/workplace`, `/areas`, `/contact`, `/faq`, `/terms`, `/passport`).
- Implement dynamic detail routes (`/services/[slug]`, `/performance/[slug]`, `/areas/[slug]`).

## Phase 4: Booking Engine, Commercial Forms & APIs
- Implement `src/lib/booking-calculator.ts` (postcode matching, zone travel fee, multi-bike calculation, minimum booking value enforcement).
- Implement `POST /api/bookings` and `POST /api/enquiries` with strict server-side validation and persistence.
- Build `/book` multi-step booking & quotation flow and `/business` commercial enquiry form.

## Phase 5: SEO, Security & Quality Assurance
- Add unique metadata, canonical URLs, Open Graph, `sitemap.ts`, `robots.ts`, and `LocalBusiness` / `Service` JSON-LD.
- Write Supabase/PostgreSQL RLS schema (`supabase/migrations/0001_avorria_core_schema.sql`).
- Run `tsc --noEmit`, Vitest unit/integration tests, `next build`, and Playwright E2E + visual screenshot QA across desktop and mobile.
