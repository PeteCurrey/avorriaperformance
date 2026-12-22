# AVORRIA_DIRECTIVE_010C_IMPLEMENTATION.md
## Brand Experience, Creative Identity & Digital Product Presentation Report

**Project:** AVORRIA Performance Engineering (`avorria-cycles`)  
**Directive:** 010C  
**Date:** 22 December 2026  

---

### 1. Strategic Brand Transformation

Directive 010C shifted Avorria from a mobile-repair-led presentation to a **cycling performance engineering brand first**, with the Mercedes-Benz Sprinter L3H2 mobile workshop positioned as the delivery infrastructure.

### 2. Implemented Changes

#### Four-Pillar Navigation & IA (`src/components/layout/SiteHeader.tsx`, `src/components/layout/SiteFooter.tsx`)
- Consolidated primary navigation from 7 flat links to 4 brand pillars: **Service** (`/services`), **Performance** (`/performance`), **Experience** (`/events` with dropdown access to `/mobile-workshop`, `/events`, `/business`, `/areas`), and **Avorria Care** (`/memberships` with dropdown access to `/memberships`, `/passport`, `/ai-bike-doctor`, `/service-plans`).
- Kept **Account** (`/account`) and **Book Service** (`/book`) distinct.
- Preserved 100% of existing public URLs and SEO routes.

#### Cycling-Led Homepage (`src/app/page.tsx`)
Rebuilt around the 8-stage Directive 010C narrative:
1. **01 — THE BRAND (Hero)**: Full-bleed Peak District dawn cycling photography (`hero-cycling-performance.jpg`), `PRECISION IN EVERY RIDE.`, primary `BOOK YOUR SERVICE` CTA, secondary `EXPLORE PERFORMANCE LAB` CTA, and 3-row Service / Performance / Delivery index.
2. **02 — THE RIDER**: `rider-trail-action.jpg` paired with the 5 rider platforms Avorria engineers for (Road & Endurance, Gravel & All-Road, Trail & Enduro MTB, Time Trial & Aero, E-Bike & Utility).
3. **03 — THE ENGINEERING**: Differentiated Essential / Complete / Performance product bands + 4 targeted mechanical discipline cards with unique 1-to-1 photography (`service-safety-check.jpg`, `service-drivetrain.jpg`, `service-brakes.jpg`, `service-wheelbuilding.jpg`).
4. **04 — THE PERFORMANCE LAB**: Specialist spotlight linking to Suspension Engineering, Geometry & Bike Setup, Custom Frame-Up Builds, and E-Bike Engineering.
5. **05 — THE MOBILE WORKSHOP**: Introduced as Avorria's delivery infrastructure (`avorria-workshop-sunrise.jpg` + `workshop-interior.jpg`).
6. **06 — THE OWNERSHIP EXPERIENCE**: Avorria Care & Digital Bike Passport ownership manifesto and tier ledger.
7. **07 — THE COMMUNITY**: Technical clinics, club support and workplace days (`events-community.jpg`).
8. **08 — THE CONVERSION**: Atmospheric final CTA with pathways to `/book` and `/performance`.

#### Performance Lab (`src/app/performance/page.tsx`)
- Rebuilt as a measurement-led specialist destination featuring alternating editorial bands, technical annotations (`SAG · DAMPING · LOWER-LEG · AIR-CAN`, `POSTURE · CLEAT ALIGNMENT · COCKPIT`, etc.), structured specification boxes, and direct booking actions.

#### Service Product Pages (`src/app/services/[slug]/page.tsx`)
- Added **Rider Problem Addressed** and **Designed For** product framing blocks above the Included Scope, Service Exclusions, and Optional Add-Ons, backed by `SERVICE_CATALOGUE` as the single source of truth.

#### Avorria Care & Digital Ownership (`src/app/memberships/page.tsx`)
- Added visual **Digital Ownership Artefacts** (clearly labelled as illustrative examples) for **Avorria Build Record**, **Avorria Performance Report**, and **Digital Bike Passport** alongside the existing Stripe-gated membership tiers.

#### Photography Asset Corrections (`src/data/assets.ts`, `src/data/services.ts`, `src/app/mobile-workshop/page.tsx`)
- Added `hero-cycling-performance.jpg`, `service-safety-check.jpg`, and `service-drivetrain.jpg`.
- Updated `essential-check` → `service-safety-check`, `drivetrain` → `service-drivetrain`, `performance-overhaul` → `workshop-tools`, `bike-assembly` → `workshop-interior`, and `mobile-workshop` Stage 01 → `sprinter-van` to eliminate repetitive image reuse.
- Note: `service-bike-setup` generation hit a temporary image-model quota limit (`RESOURCE_EXHAUSTED`), so `bike-setup` retains the dedicated cockpit detail photograph `service-performance.jpg`.
