# AVORRIA_DIRECTIVE_010B_IMPLEMENTATION.md
## Creative Direction, Editorial Design & Experience Refinement Report

**Project:** AVORRIA Performance Engineering (`avorria-cycles`)  
**Directive:** 010B  
**Date:** 22 December 2026  

---

### 1. Creative Direction & Structural Changes

Directive 010B broke the repetitive "eyebrow + heading + uniform card grid" cadence across the site's flagship public pages, establishing varied editorial compositions, bespoke dark-toned workshop photography, and choreographed GSAP motion.

#### Homepage (`src/app/page.tsx`)
- **Cinematic Hero**: Asymmetric 8/4 bottom-anchored layout over full-bleed `avorria-workshop-sunrise.jpg` with oversized `PRECISION IN EVERY RIDE.` display typography and a restrained 3-row right-hand telemetry column.
- **Engineering Disciplines**: Replaced 9 identical overlay cards with a 3-tier asymmetric editorial mosaic:
  - Panoramic lead (`General Bicycle Servicing`, 8 cols) + vertical anchor (`Suspension Servicing`, 4 cols) with `ImageMaskReveal`.
  - 3 unboxed editorial columns (`Drivetrain`, `Brake Servicing & Bleeding`, `Wheel Building & Truing`).
  - Alternating 5/7 photographic panels (`Bearings & Frame Maintenance`, `E-Bike Mechanical Servicing`) + 2 horizontal split spec cards (`Component Upgrades & Precision Setup`, `New Bike Assembly & Custom Frame-Up Builds`).
- **Service Packages**: Transformed **Essential**, **Complete**, and **Performance** from 3 SaaS-style columns into 3 distinct horizontal product bands (`4 / 5 / 3` split) with dedicated photography, clear inclusions, and anchored pricing.
- **How It Works**: Panoramic `rider-trail-action.jpg` parallax banner paired with a connected 3-column horizontal rail (**01 BOOK**, **02 WE ARRIVE**, **03 RIDE**).
- **Mobile Workshop**: Two-part editorial showcase separating **Part A: Exterior Sprinter L3H2 Flagship** from **Part B: Inside the Engineering Bay** (`workshop-interior.jpg` + `workshop-tools.jpg`).
- **Avorria Care**: Replaced 3 identical pricing cards with a 5/7 editorial ownership manifesto and hairline-ruled tier ledger.
- **Events & Community**: Editorial split with `events-community.jpg` and clean club/workplace/event rows.
- **Trust & Standards**: Replaced generic icon boxes with a 5/7 numbered engineering charter ledger.

#### Mobile Workshop Flagship (`src/app/mobile-workshop/page.tsx`, `src/components/workshop/PinnedWorkshopSequence.tsx`)
- Rebuilt around the 6-stage sequence:
  - **01 — THE EXTERIOR**: Full-width Sprinter L3H2 hero (`THE WORKSHOP COMES TO YOU.`).
  - **02 — THE INTERIOR**: Full-width `workshop-interior.jpg` bay showcase + 4-column technical spec bar.
  - **03 — ENGINEERED FOR THE JOB**: Desktop sticky/scroll-triggered GSAP sequence (`PinnedWorkshopSequence`) stepping through standing-height bay, calibrated torque (2–50 Nm), hydraulic bleed stations, and wheel truing/tensioning.
  - **04 — THE EXPERIENCE**: Arrival-to-signoff 3-step ledger paired with Sprinter exterior photography.
  - **05 — COVERAGE**: 8-area South Yorkshire & East Midlands zone matrix.
  - **06 — CONVERSION**: Atmospheric mountain Sprinter final CTA.

#### Performance Engineering (`src/app/performance/page.tsx`)
- Rebuilt with an editorial mechanical hero (`service-performance.jpg`) followed by 5 alternating left/right split-screen engineering bands (`01` Suspension Engineering, `02` Precision Bike Setup, `03` Custom Frame-Up Builds, `04` Drivetrain & Overhaul Optimisation, `05` E-Bike Mechanical Engineering) with technical annotations, `ImageMaskReveal`, authoritative pricing, and direct booking links.

#### Service Catalogue (`src/components/services/ServiceCatalogueClient.tsx`)
- Replaced the 12-card wall with clear commercial hierarchy:
  - Interactive riding-discipline filter rail (*All Riders*, *Road Cyclists*, *Mountain Bikers*, *Gravel Riders*, *Commuters*, *E-Bike Owners*).
  - **01 / Routine & Comprehensive Servicing**: Horizontal specification rows.
  - **02 / Brakes, Drivetrain, Wheels & Assembly**: 2-column horizontal photographic split cards.
  - **03 / Performance, Suspension & E-Bike Engineering**: 4-column tall editorial tiles.

#### Memberships (`src/app/memberships/page.tsx`)
- Rebuilt with a trail-riding hero banner (`rider-trail-action.jpg`) and full-width horizontal architectural tier panels retaining all `MEMBERSHIP_PLANS` data, prices, and `proposed_stripe_gated` status.

#### Photography & Motion Assets Added
- `public/images/workshop-interior.jpg`
- `public/images/workshop-tools.jpg`
- `public/images/rider-trail-action.jpg`
- Registered in `src/data/assets.ts`; `ImageMaskReveal` added to `src/components/motion/MotionPrimitives.tsx`.
