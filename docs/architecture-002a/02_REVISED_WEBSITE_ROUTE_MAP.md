# 02 — Revised Website Route Map & Canonical Strategy

## 1. Canonical Public Routes
- **Core:** `/`, `/about`, `/services`, `/performance`, `/mobile-workshop`, `/memberships`, `/service-plans`, `/ai-bike-doctor`, `/events`, `/business`, `/fleet-maintenance`, `/workplace`, `/areas`, `/contact`, `/book`, `/faq`, `/terms`
- **Service Details:** `/services/[slug]` (8 routes)
- **Performance Details:** `/performance/[slug]` (4 routes)
- **Geographic Areas:** `/areas/[slug]` (8 routes)
- **Passport:** `/passport` (overview & specimen), `/passport/[id]` (live QR target, `noindex`)

## 2. Authenticated Portals (`noindex`)
- `/login` — Sign in & registration
- `/account` — Unified Customer Dashboard (`/account/[section]` redirects cleanly to `/account` without duplicating UI)
- `/fleet` — Commercial Fleet Management Portal (`/business-portal` redirects to `/fleet`)
- `/engineer` — Technician / Engineer Portal (`/engineer-portal` redirects to `/engineer`)
- `/admin` — Operational Control Centre & Commercial Reporting

## 3. Canonical De-Duplication Strategy
- `/bike-passport` issues a `308 Permanent Redirect` (`permanentRedirect("/passport")`) to canonical `/passport`, preventing duplicate SEO pages or competing URLs.
- `/business-portal` -> `/fleet` and `/engineer-portal` -> `/engineer` prevent route fragmentation.
