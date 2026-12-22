# AVORRIA Performance — Brand Alignment Audit & Implementation Plan

## 1. Repository & Design System Audit
- **Existing Reusable Components:** `SiteHeader`, `SiteFooter`, `Breadcrumbs`, `BookingFlow`, `CommercialEnquiryForm`, `JsonLd`.
- **Existing Working Systems Preserved:** `src/data/services.ts`, `src/data/areas.ts`, `src/data/memberships.ts`, `src/lib/booking-calculator.ts`, `src/lib/validation.ts`, `src/lib/store.ts`, `/api/bookings`, `/api/enquiries`, `/api/services`, `sitemap.ts`, `robots.ts`, and `supabase/migrations/0001_avorria_core_schema.sql`.

## 2. Inconsistencies Identified Against Master Visual Reference
1. **Colour Palette Mismatch:** Existing build used Technical White (`#F7F7F5`), Pure White (`#FFFFFF`), and Signal Orange (`#ED5B35`) instead of the approved Sprinter van identity: Matte Graphite (`#292C2D`), Deep Graphite (`#202324`), Muted Sage (`#89917A`), Soft White (`#F4F4F0`), and Supporting Grey (`#A7AAA5`).
2. **Wordmark & Descriptor:** Header and footer used plain text `AVORRIA` with an orange square rather than the geometric `AVORRIA` wordmark and `PERFORMANCE ENGINEERING` descriptor.
3. **Master Vehicle Reference:** The supplied Mercedes-Benz Sprinter L3H2 image (`avorria-sprinter-van.jpg`) was not yet integrated into `public/images/`, `src/data/assets.ts`, the Homepage, or `/mobile-workshop`.

## 3. Implementation Plan
1. Copy `media_1797965220966_25a2ef36.jpg` to `public/images/avorria-sprinter-van.jpg` and register it in `src/data/assets.ts`.
2. Build `src/components/brand/AvorriaWordmark.tsx` matching the geometric uppercase `AVORRIA` letterforms and `PERFORMANCE ENGINEERING` descriptor.
3. Update `src/app/globals.css`, `src/app/layout.tsx`, `SiteHeader`, `SiteFooter`, and `Breadcrumbs` to the matte graphite / deep graphite / muted sage / soft white palette.
4. Redesign `src/app/page.tsx` and `/mobile-workshop` to feature the Sprinter L3H2 prominently, and align all 25 route/component files consistently.
5. Run `tsc --noEmit`, `vitest run`, `next build`, and Playwright Desktop (1440×900), Tablet (768×1024), and Mobile (Pixel 7) visual QA.
