# AVORRIA_DIRECTIVE_010C_BRAND_AUDIT.md
## Brand Experience, Creative Identity & Photography Asset Audit

**Project:** AVORRIA Performance Engineering (`avorria-cycles`)  
**Directive:** 010C  
**Date:** 22 December 2026  

---

### 1. Strategic Brand Critique

While Directive 010B elevated layout variety and visual craft, the overall brand proposition remains **Sprinter-first** rather than **cycling-performance-first**:
1. **Hero Proposition**: Opening with the Sprinter van positions Avorria immediately as a mobile repair van service rather than a specialist cycling performance engineering brand.
2. **Navigation Hierarchy**: A flat 7-item top bar (`Services`, `Performance`, `Workshop`, `Plans`, `AI Doctor`, `Events`, `Business`) dilutes brand focus and treats `AI Doctor` as a competing top-level pillar.
3. **Photography Mismatches**:
   - `essential-check`, `essential-service`, and `drivetrain` all share `service-essential.jpg`.
   - `performance-overhaul` and `bike-setup` share `service-performance.jpg`.
   - `bike-assembly` uses `workshop-van` instead of bicycle assembly/workshop imagery.
   - `mobile-workshop` repeats `workshop-interior.jpg` in both Section 02 and Stage 01 of the pinned sequence.
4. **Digital Ownership Gap**: `Avorria Care` (`/memberships`) presents membership tiers without visualising the three digital ownership artefacts that differentiate Avorria: **Avorria Build Record**, **Avorria Performance Report**, and **Digital Bike Passport**.

---

### 2. Pricing Consistency Audit

All prices across Homepage, `/services`, `/performance`, `/services/[slug]`, `/performance/[slug]`, and `/book` derive from `src/data/services.ts` (`SERVICE_CATALOGUE`) and `src/data/memberships.ts` (`MEMBERSHIP_PLANS`). No invented prices exist; minor copy alignment ensures every "From £X" vs fixed price label matches `priceType` (`fixed` | `from` | `quote`).
