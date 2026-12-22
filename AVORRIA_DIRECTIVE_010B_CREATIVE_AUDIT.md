# AVORRIA_DIRECTIVE_010B_CREATIVE_AUDIT.md
## Creative Direction, Editorial Design & Experience Refinement Audit

**Project:** AVORRIA Performance Engineering (`avorria-cycles`)  
**Directive:** 010B  
**Date:** 22 December 2026  

---

### 1. Honest Creative Critique of Directive 010 Baseline

While Directive 010 established technical reliability, cohesive dark palette discipline, and GSAP motion primitives, visual inspection of the `before-*` screenshots reveals that the experience still suffers from **structural predictability**:

1. **Repeated "Eyebrow + Heading + Card Grid" Cadence**:
   - Almost every section on `/`, `/services`, `/performance`, and `/memberships` follows an identical rhythm: `mono-label` eyebrow → `h2` → short paragraph → uniform bordered rectangular card grid.
   - This makes the site read like a clean dark SaaS template rather than an editorial cycling & automotive performance brand.

2. **Homepage Composition**:
   - **Engineering Disciplines**: Currently 9 tiles with identical dark-overlay text-at-bottom treatments. They lack true editorial variation (e.g., wide panoramic strips, overlapping typographic callouts, split-frame pairings, and breathing room).
   - **Service Packages**: Essential, Complete, and Performance appear as 3 identical vertical pricing columns—indistinguishable from a SaaS pricing table. They need photographic anchoring, distinct typographic hierarchy, and editorial differentiation.
   - **How It Works**: 3 identical boxed columns (`border-r border-b`) feel static and uninspired. Needs a connected horizontal desktop narrative with large editorial numerals and supporting photography.
   - **Mobile Workshop**: Currently a single 7/5 split. Fails to separate **the exterior presence of the Sprinter L3H2** from **the interior precision engineering bay**.
   - **Avorria Care**: Looks like 3 generic subscription cards rather than a bespoke ownership programme.
   - **Trust & Proof**: 3 identical icon-above-heading boxes (`ShieldCheck`, `Wrench`, `FileText`)—specifically flagged to be replaced with an editorial specification/charter layout.

3. **Mobile Workshop (`/mobile-workshop`)**:
   - Currently a simple 2-section page. Lacks the flagship 6-stage narrative (**01 Exterior → 02 Interior → 03 Engineered for the Job → 04 The Experience → 05 Coverage → 06 Conversion**) and lacks GSAP ScrollTrigger pinned/scrubbed storytelling.

4. **Performance Engineering (`/performance`)**:
   - Currently 5 identical 2-column cards. Needs alternating editorial bands with large numerals, close-up mechanical photography, restrained engineering annotations, and clear technical specifications.

5. **Service Catalogue (`/services`)**:
   - Currently a 12-card wall. Needs clear visual hierarchy separating **Core Service Tiers (Essential / Complete / Performance)** from **Specialist Mechanical Disciplines** and **Bespoke Builds & E-Bike Care**, paired with clean rider-discipline discovery.

6. **Memberships (`/memberships`)**:
   - Currently 3 equal-height dark boxes. Needs an editorial ownership narrative explaining *why* preventative maintenance protects drivetrain and suspension longevity, paired with a high-contrast tier comparison.

---

### 2. Creative Direction Principles for Directive 010B

- **Break the Grid:** Alternate between full-bleed cinema panels, overlapping image/text compositions, asymmetric split screens, horizontal spec strips, and controlled negative space.
- **Photography as Architecture:** Use high-impact, consistent dark-toned imagery (`workshop-sunrise`, `workshop-interior`, `workshop-tools`, `rider-trail-action`, `sprinter-van`, `van-mountains`, `service-*`) so images carry emotional and technical weight.
- **Restrained Motion:** Add editorial image mask reveals (`clip-path` / `scale`), subtle parallax, and a pinned ScrollTrigger sequence on `/mobile-workshop`—always respecting `prefers-reduced-motion`.
- **Zero Brand Drift:** Strictly `#161819`, `#202324`, `#292C2D`, `#3A3E40`, `#89917A`, `#F4F4F0`, `#A7AAA5`, `Work Sans`, and `IBM Plex Mono`.
