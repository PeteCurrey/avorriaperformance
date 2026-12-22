# AVORRIA_DIRECTIVE_010_DESIGN_SYSTEM.md
## Phase 2 — Brand & Digital Design System Specification

**Brand:** AVORRIA Performance Engineering  
**Aesthetic Direction:** Specialist British Performance Engineering · Editorial Dark · Precision Mobile Workshop  

---

### 1. Colour Palette (Strictly Approved Tokens)

No new accent colours are introduced. Every surface, border, text, and interactive state derives from the approved palette:

| Token | Hex | Usage |
|---|---|---|
| `--color-obsidian` | `#161819` | Deepest structural ground, footer, high-contrast dark sections, CTA button text |
| `--color-deep-graphite` | `#202324` | Primary page background, alternating section ground |
| `--color-graphite` | `#292C2D` | Elevated editorial surfaces, cards, panels, secondary section ground |
| `--color-hairline` | `#3A3E40` | 1px structural borders, grid dividers, rule lines |
| `--color-sage` | `#89917A` | Primary brand accent: CTAs, active indicators, section indices, badges |
| `--color-soft-white` | `#F4F4F0` | Primary headlines, body highlights, high-contrast text |
| `--color-supporting-grey` | `#A7AAA5` | Body copy, technical notes, secondary labels |

**Prohibitions:**
- No neon or saturated accent colours.
- No generic multi-colour SaaS gradients or heavy frosted-glass cards.
- Atmospheric image scrims use calibrated dark charcoal gradients (`from-[#161819]/90 via-[#161819]/60 to-transparent`) solely for typographic legibility over photography.

---

### 2. Typography Hierarchy

**Typefaces (Loaded via `next/font/google` in `src/app/layout.tsx`):**
- **Display & Body:** `Work Sans` (`200`, `300`, `400`, `500`) — `--font-work-sans`
- **Technical & Index Labels:** `IBM Plex Mono` (`400`, `500`) — `--font-ibm-plex-mono`

| Role | Class / Spec | Weight | Tracking | Leading |
|---|---|---|---|---|
| Hero Display (`h1`) | `font-editorial text-4xl sm:text-6xl lg:text-[72px]` | `200` (ExtraLight) | `-0.03em` | `1.02` |
| Section Display (`h2`) | `text-3xl sm:text-4xl lg:text-[44px]` | `300` (Light) | `-0.025em` | `1.12` |
| Card / Sub-heading (`h3`) | `text-xl sm:text-2xl` | `300` (Light) | `-0.02em` | `1.22` |
| Lead Body | `text-base sm:text-lg text-[#A7AAA5]` | `400` | `0` | `1.65` |
| Standard Body | `text-sm sm:text-[15px] text-[#A7AAA5]` | `400` | `0` | `1.6` |
| Mono Index / Label | `.mono-label` (`0.72rem`, uppercase) | `400` / `500` | `0.14em` | `1.3` |

---

### 3. Layout, Grids & Spacing

- **Max Container Width:** `1360px` (`mx-auto max-w-[1360px]`)
- **Horizontal Padding:** `px-5 sm:px-8 lg:px-12`
- **Section Vertical Rhythm:**
  - Standard editorial section: `py-20 sm:py-24 lg:py-32`
  - Compact utility / CTA band: `py-16 lg:py-24`
  - Hero: `min-h-[82vh] lg:min-h-[88vh]` with bottom-aligned editorial content over full-bleed Sprinter photography.
- **Section Alternation:** Strict alternation between `#161819` (Obsidian), `#202324` (Deep Graphite), and `#292C2D` (Graphite) separated by `border-b border-[#3A3E40]`.

---

### 4. Image Ratios, Cropping & Framing

- **Cinematic Hero / Full-Bleed Feature:** `16:9` or full-bleed container with `object-cover object-center`, subtle dark scrim for WCAG AA contrast.
- **Editorial Feature Tiles (Large):** `16:10` or `4:3` with `1px solid #3A3E40` hairline framing.
- **Discipline Grid Tiles (Asymmetric):** `4:3` (desktop wide/feature tiles) and `3:2` / `4:3` (standard tiles), zero border radius (`rounded-none`) to preserve crisp architectural precision.
- **Hover Image Scale:** `transition-transform duration-700 ease-out group-hover:scale-[1.035]`.

---

### 5. Interactive Controls, Buttons & Cards

- **Primary CTA Button:**
  - Solid `#89917A` fill, `#161819` text, `12px` uppercase `tracking-[0.14em]` `font-medium`, `px-7 py-4`, sharp architectural corners (`rounded-none`).
  - Hover: transitions to `#F4F4F0` background with `#161819` text + directional arrow translation (`group-hover:translate-x-1`).
- **Secondary CTA Button:**
  - `1px solid rgba(244, 244, 240, 0.35)` border, transparent fill, `#F4F4F0` text.
  - Hover: `border-[#89917A] text-[#89917A]`.
- **Navigation Links:**
  - `12px` uppercase `tracking-[0.12em]` with animated bottom hairline indicator (`scale-x-0` → `scale-x-100` in `#89917A`).
- **Editorial Cards / Tiles:**
  - Sharp `1px solid #3A3E40` border, `#202324` or `#292C2D` surface, hover border transition to `#89917A/70`, subtle title colour shift to `#89917A`, and animated arrow cue.

---

### 6. Responsive Breakpoints

- **Mobile (`< 640px`):** Single-column stacked editorial flow, `min-h-[78vh]` hero, touch-friendly `44px+` tap targets, zero horizontal overflow.
- **Tablet (`640px – 1023px`):** 2-column grids, intelligent span adjustments, full-width feature banners.
- **Desktop (`1024px+`, `1280px+`):** 12-column asymmetric grids, staggered editorial photography, sticky header with scroll-reactive backdrop.

---

### 7. Motion & Interaction System (GSAP + ScrollTrigger)

- **Engine:** `gsap` + `gsap/ScrollTrigger` registered once in a client `MotionConfig` / reveal system.
- **Accessibility:** Full `gsap.matchMedia()` check for `(prefers-reduced-motion: reduce)` — when enabled, all elements render immediately at `opacity: 1, y: 0` with zero scroll-jacking or transform motion.
- **Timings & Easing:**
  - Entrance & Scroll Reveals: `duration: 0.75`, `ease: "power3.out"`, `y: 20 -> 0`, `opacity: 0 -> 1`.
  - Staggered Grid Reveals: `stagger: 0.08` (capped to avoid sluggishness on mobile).
  - Subtle Image Parallax: `yPercent: -6` to `6` scrubbed smoothly (`scrub: 1.2`) on desktop only.
  - Hover Micro-interactions: CSS `duration-300` to `duration-700` `cubic-bezier(0.22, 1, 0.36, 1)`.
