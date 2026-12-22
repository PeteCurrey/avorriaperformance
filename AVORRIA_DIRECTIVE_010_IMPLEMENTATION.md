# AVORRIA_DIRECTIVE_010_IMPLEMENTATION.md
## Frontend Experience, Service Architecture & Motion Upgrade Report

**Project:** AVORRIA Performance Engineering (`avorria-cycles`)  
**Directive:** 010  
**Completion Date:** 22 December 2026  

---

### 1. Summary of Implemented Changes

The website has been upgraded across its visual architecture, editorial photography, service discovery, and motion choreography while preserving 100% of the approved Avorria brand identity (`#161819` / `#202324` / `#292C2D` / `#3A3E40` / `#89917A` / `#F4F4F0` / `#A7AAA5`), `Work Sans` + `IBM Plex Mono` typography, and all backend/database/booking/pricing integrations.

---

### 2. Modified & Created Files

#### Design System & Motion Infrastructure
- **`package.json` / `pnpm-lock.yaml`**: Added `gsap` (`3.15.1`) for scroll-triggered reveals, hero entrance choreography, and subtle desktop parallax.
- **`src/app/globals.css`**: Added `overflow-x: clip` on `html` and `body`, `prefers-reduced-motion` scroll-behavior handling, and `.editorial-scrim` / `.editorial-scrim-side` utility classes.
- **`src/components/motion/MotionPrimitives.tsx`** *(new)*: Implemented `HeroEntrance`, `RevealSection`, and `ParallaxMedia` using `gsap` + `ScrollTrigger` wrapped in `gsap.matchMedia()` so all motion is disabled automatically when `prefers-reduced-motion: reduce` is active.

#### Image Assets & Register
- **`public/images/avorria-workshop-sunrise.jpg`** *(new)*: Converted from master `Avorria Mobile Workshop at Sunrise.png`.
- **`public/images/avorria-van-mountains.jpg`** *(new)*: Converted from master `Avorria Performance Van in Misty Mountains.png`.
- **`public/images/service-brakes.jpg`** *(new)*: Dark-toned hydraulic brake bleeding photography.
- **`public/images/service-wheelbuilding.jpg`** *(new)*: Precision wheel truing and spoke tensioning photography.
- **`public/images/service-ebike.jpg`** *(new)*: E-bike mechanical servicing on workshop stand.
- **`public/images/events-community.jpg`** *(new)*: Dawn cycling club & mobile support van photography.
- **`src/data/assets.ts`**: Registered all new assets (`workshop-sunrise`, `van-mountains`, `service-brakes`, `service-wheelbuilding`, `service-ebike`, `events-community`).
- **`src/data/services.ts`**: Updated `imageAssetId` mappings for `brake-bleeding`, `wheel-and-bearing`, `custom-builds`, and `e-bike` so every service displays discipline-accurate photography. All prices, durations, exclusions, and eligibility rules remain unchanged.

#### Navigation & Footer
- **`src/components/layout/SiteHeader.tsx`**:
  - Added scroll-reactive backdrop and elevation transition (`h-[74px]` → `h-16`, `#202324/90` → `#161819/95`).
  - Added animated `#89917A` underline indicators on desktop links.
  - Added `/mobile-workshop` (`Workshop`) to primary navigation.
  - Upgraded mobile drawer with clear hierarchy, Passport & Coverage links, and full-width Booking CTA.
- **`src/components/layout/SiteFooter.tsx`**: Added direct Mobile Workshop booking prompt and links to `/service-plans`, `/events`, and `/ai-bike-doctor`.

#### Homepage Redesign (`src/app/page.tsx`)
Rebuilt around all 10 Directive 010 sections:
1. **Navigation** (`SiteHeader`).
2. **Hero**: Full-bleed `avorria-workshop-sunrise.jpg` Sprinter L3H2 interior/exterior hero with `PRECISION IN EVERY RIDE.`, primary `BOOK YOUR SERVICE` CTA, secondary `EXPLORE OUR SERVICES` CTA, and coverage/platform/passport metadata bar.
3. **Engineering Disciplines**: 9-tile asymmetric 12-column photographic grid covering General Servicing, Suspension, Drivetrain, Brake Servicing & Bleeding, Wheel Building & Truing, Bearings & Frame Maintenance, E-Bike Mechanical Servicing, Component Upgrades & Setup, and New Bike Assembly & Custom Builds.
4. **Service Packages**: 3-tier comparison (**Essential**, **Complete**, **Performance**) sourced directly from `getServiceBySlug()` with audience framing, inclusions, additional work notes, and direct `/book?service=...` links.
5. **How It Works**: Connected 3-stage editorial flow (**01 — BOOK**, **02 — WE ARRIVE**, **03 — RIDE**).
6. **Mobile Workshop Feature**: Full-width Sprinter L3H2 editorial showcase with desktop parallax media and direct fitout/coverage CTAs.
7. **Membership & Preventative Ownership**: Elevated Avorria Care programme presentation retaining all `MEMBERSHIP_PLANS` data, prices, and `proposed_stripe_gated` status.
8. **Events & Community**: Dedicated section covering cycling club support, group servicing, race/event support, community rides, and corporate/workplace clinics with `events-community.jpg`.
9. **Trust & Proof**: Customer Approval Charter, Capability-Controlled Scope, and Digital Bike Passport & Verified Launch Reviews (zero fabricated testimonials or stats).
10. **Final Conversion Section**: Atmospheric `avorria-van-mountains.jpg` backdrop with single focused `BOOK YOUR SERVICE` CTA.

#### Service Catalogue & Detail Pages
- **`src/components/services/ServiceCatalogueClient.tsx`** *(new)* & **`src/app/services/page.tsx`**: Added interactive rider-discipline entry filters (*All Riders*, *Road Cyclists*, *Mountain Bikers*, *Gravel Riders*, *Commuters*, *E-Bike Owners*), category tabs, photographic cards, and entry links to `/ai-bike-doctor`, `/business`, and `/mobile-workshop`.
- **`src/app/services/[slug]/page.tsx`**: Upgraded hero framing, bicycle-type tags, indicative pricing card, scope/exclusions layout, and photographic related-services grid.
- **`src/app/performance/page.tsx` & `src/app/performance/[slug]/page.tsx`**: Upgraded with photographic cards and consistent editorial detail layout.
- **`src/app/mobile-workshop/page.tsx`**: Updated to showcase `workshop-sunrise` alongside `sprinter-van` and direct technician workflow.
