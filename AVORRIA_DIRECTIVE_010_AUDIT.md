# AVORRIA_DIRECTIVE_010_AUDIT.md
## Phase 1 — Full Experience, Technical & Asset Audit

**Project:** AVORRIA Performance Engineering (`avorria-cycles`)  
**Directive:** 010 — Premium Digital Experience, Service Architecture & Motion Design  
**Audit Date:** 22 December 2026  

---

### 1. Application Architecture & Public Route Inventory

The application is built on **Next.js 15.3.2 (App Router)**, **React 19.1.0**, **Tailwind CSS v4 (`@tailwindcss/postcss`)**, **TypeScript 5.8.3**, and **Vitest / Playwright** for testing.

**Public Routes Inspected:**
- `/` — Homepage (`src/app/page.tsx`)
- `/services` — Service Catalogue (`src/app/services/page.tsx`)
- `/services/[slug]` — 8 service detail pages (`essential-check`, `essential-service`, `complete-service`, `performance-overhaul`, `brake-bleeding`, `drivetrain`, `wheel-and-bearing`, `bike-assembly`)
- `/performance` — Performance Division Hub (`src/app/performance/page.tsx`)
- `/performance/[slug]` — 4 specialist pages (`suspension`, `bike-setup`, `custom-builds`, `e-bike`)
- `/mobile-workshop` — Sprinter L3H2 Mobile Workshop (`src/app/mobile-workshop/page.tsx`)
- `/memberships` — Avorria Care Membership Tiers (`src/app/memberships/page.tsx`)
- `/service-plans` — Preventative Maintenance Service Plans (`src/app/service-plans/page.tsx`)
- `/ai-bike-doctor` — AI Bike Doctor & Engineering Advisor (`src/app/ai-bike-doctor/page.tsx`)
- `/events` & `/events/[slug]` — Technical Clinics & Ride-Outs (`src/app/events/page.tsx`)
- `/business`, `/workplace`, `/fleet-maintenance` — Commercial, Employer & Fleet pages
- `/areas` & `/areas/[slug]` — 8 South Yorkshire & East Midlands coverage pages
- `/passport` & `/passport/[id]` — Digital Bike Passport specimen & live lookup
- `/book` — Multi-step Postcode, Quote & Appointment Booking Flow (`src/components/booking/BookingFlow.tsx`)
- `/about`, `/contact`, `/faq`, `/terms`, `/login`, `/forgot-password`, `/account`

**Baseline Verification:**
- `tsc --noEmit`: Passing (0 errors)
- `vitest run`: 11 test files, 41 tests passing
- `tests/e2e/avorria.spec.ts`: Verifies HTTP 200 and visible `h1` across 43 public routes, plus booking flow and customer passport registration.

---

### 2. UX, Visual Design & Conversion Audit Findings

1. **Homepage Hero (`src/app/page.tsx`)**:
   - Currently uses a narrow 5/7 split grid (`py-14 lg:py-20`) with a static bordered box on the right. It lacks the cinematic, full-bleed editorial impact expected of a flagship specialist engineering brand.
   - Photography is confined inside a small `aspect-[16/10]` frame rather than carrying atmospheric visual weight.

2. **Navigation (`src/components/layout/SiteHeader.tsx`)**:
   - Static sticky bar (`bg-[#202324]/95`) with no scroll-reactive elevation/background transition, no animated underline indicator, and a basic un-animated mobile drawer.
   - Missing direct quick access to `/mobile-workshop` and `/areas` in primary/secondary nav hierarchy.

3. **Service Architecture & Discovery (`src/app/page.tsx`, `src/app/services/page.tsx`)**:
   - Homepage currently displays only 4 discipline cards (`HOME_CARDS`) in a uniform 2×2 grid, omitting key commercial disciplines requested in Directive 010 (Brake Servicing, Wheel Building & Truing, Bearings & Frame Maintenance, E-Bike Mechanical Servicing, Component Upgrades, New Bike Assembly & Custom Builds).
   - `/services` presents uniform text-only bordered boxes (`bg-[#292C2D] p-7`) with no photography, no rider-discipline entry points (Road, MTB, Gravel, Commuter, E-Bike), and no clear visual tier comparison between **Essential**, **Complete**, and **Performance** levels.

4. **Service & Performance Detail Pages (`src/app/services/[slug]/page.tsx`, `src/app/performance/[slug]/page.tsx`)**:
   - Functional and well-structured, but visually flat and repetitive: identical 6/6 split at the top, followed by plain lists.
   - Lack of a consistent editorial header treatment, clearer rider-suitability framing, and a unified visual booking bar.

5. **How It Works & Mobile Workshop Feature**:
   - Currently 4 uniform boxed cards (`WORKFLOW_STEPS`) in a 4-column grid that feels transactional rather than an editorial 3-stage narrative (**01 — BOOK**, **02 — WE ARRIVE**, **03 — RIDE**).
   - Mobile Workshop section uses a generic garage road-bike image (`hero-workshop.jpg`) instead of the flagship Sprinter L3H2 workshop interior/exterior photography.

6. **Memberships, Events, Trust & Final Conversion**:
   - Membership cards feel like standard SaaS pricing boxes rather than a curated ownership experience tied to preventative maintenance and the Digital Bike Passport.
   - Events/Community presence is missing from the homepage.
   - Trust section (`09 / Quality Assurance`) is 3 plain icon cards; needs stronger editorial weight while strictly avoiding fabricated testimonials or statistics.
   - Final CTA section is text-centered on flat `#161819` without atmospheric photography.

7. **Motion & Interaction**:
   - Zero motion choreography currently exists (no GSAP, no scroll reveals, no staggered entrances, no `prefers-reduced-motion` orchestration). Only basic `hover:scale-[1.02]` on 4 cards.

---

### 3. Image Asset Audit

**Existing Assets in `public/images/`:**
- `avorria-sprinter-van.jpg` (1536×1024) — Commissioned Sprinter L3H2 exterior
- `hero-workshop.jpg` (1344×756) — Matte carbon road bike on stand
- `service-essential.jpg` (1248×832) — Rear derailleur & torque wrench
- `service-complete.jpg` (1152×864) — Gravel wheelset & rotor on truing stand
- `service-performance.jpg` (1152×864) — Integrated carbon cockpit & hydraulic lever
- `service-suspension.jpg` (1152×864) — MTB suspension fork stanchion & bench vice

**Unused Master Assets Found in Project Root:**
- `Avorria Mobile Workshop at Sunrise.png` (1672×941) — High-impact Sprinter L3H2 with sliding door open showing illuminated workshop interior & MTB on stand at sunrise. Ideal for **Hero** and **Mobile Workshop Feature**.
- `Avorria Performance Van in Misty Mountains.png` (1536×1024) — Sprinter L3H2 in misty mountain terrain. Ideal for **Final Conversion / Coverage / How It Works**.

**Identified Gaps (To Be Generated):**
- `service-brakes.jpg` — Hydraulic brake bleeding & calliper servicing
- `service-wheelbuilding.jpg` — Precision wheel building & spoke tensioning
- `service-ebike.jpg` — E-bike mechanical servicing on workshop stand
- `events-community.jpg` — Dawn cycling club & mobile support van atmosphere

---

### 4. Backend, Database & Pricing Integrity Check

- **Authoritative Catalogue:** `src/data/services.ts` (`SERVICE_CATALOGUE`, `PRICING_SNAPSHOT_ITEMS`, `formatGBP`) serves `/services`, `/performance`, `/api/services`, and `BookingFlow`.
- **Memberships & Plans:** `src/data/memberships.ts` and `src/data/service-plans.ts` define all plan names, prices, and Stripe-gated entitlements.
- **Coverage Areas:** `src/data/areas.ts` defines the 8 launch towns/cities, postcode prefixes, and zone travel fees.
- **Persistence:** `src/lib/ecosystem-store.ts` and `supabase/migrations/0001`–`0009` manage bookings, passports, memberships, AI Doctor, fleet, events, and operations.
- **Preservation Rule:** All pricing, eligibility, booking calculations (`src/lib/booking-calculator.ts`), API routes, auth, and Supabase/store logic remain 100% intact.

---

### 5. Services Requiring Operational Confirmation Before Publication

- **Full Custom Wheel Lacing / Spokes:** Currently listed as an exclusion in `wheel-and-bearing` (`AV-WHL-07`); Directive 010 highlights "Wheel building and truing". Copy will accurately reflect *wheel truing, spoke tensioning, and hub bearing care*, while noting bespoke wheel builds by enquiry until full wheel-lacing tooling/stock is confirmed.
- **Nitrogen-Charged Damper Rebuilds:** Already marked as specialist bench / quoted separately in `suspension` (`AV-SUS-09`). Preserved as-is.
- **Brand-Proprietary E-Bike Firmware Diagnostics:** Marked as subject to drive-unit verification in `e-bike` (`AV-EBK-12`). Preserved as-is.
- **Paid Memberships (`AVORRIA Plus` / `AVORRIA Performance`):** Marked as `proposed_stripe_gated` pending live Stripe activation. Preserved as-is.

---

### 6. Implementation Plan

1. **Design System & Motion Foundation:** Establish formal tokens in `globals.css`, install `gsap`, and create `MotionProvider` + reusable reveal/parallax primitives respecting `prefers-reduced-motion`.
2. **Asset Register Upgrade:** Convert root Sprinter PNGs into `public/images/`, add generated specialist photography, and register all assets in `src/data/assets.ts`.
3. **Navigation & Footer Upgrade:** Scroll-reactive `SiteHeader` with animated active/hover underline indicators and refined mobile drawer; polished `SiteFooter`.
4. **Homepage Redesign (`src/app/page.tsx`):** Rebuild all 10 sections with full-bleed cinematic Hero, 9-discipline asymmetric editorial grid, 3-tier Service Packages (Essential / Complete / Performance), 3-stage How It Works (01 BOOK / 02 WE ARRIVE / 03 RIDE), full-width Sprinter Mobile Workshop feature, elevated Membership experience, Events & Community editorial section, genuine Trust & Proof, and atmospheric Final Conversion CTA.
5. **Service Catalogue & Detail Pages:** Upgrade `/services` with rider-discipline entry filters (Road, MTB, Gravel, Commuter, E-Bike), Velofix-inspired commercial breadth, and photographic tiles; elevate `/services/[slug]`, `/performance`, `/performance/[slug]`, `/mobile-workshop`, `/memberships`, `/events`, `/business`, and `/about`.
6. **QA & Verification:** Run `tsc --noEmit`, `vitest run`, `next build`, and Playwright across desktop (1440×900), tablet (768×1024), and mobile (Pixel 7), capturing screenshots.
