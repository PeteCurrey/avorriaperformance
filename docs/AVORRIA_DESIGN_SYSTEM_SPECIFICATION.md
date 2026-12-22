# AVORRIA — Design System Specification

**Brand:** AVORRIA — *Precision in every ride.*

---

## 1. Colour Palette

| Token | Hex | Usage |
|---|---|---|
| `--color-technical-white` | `#F7F7F5` | Primary page canvas background |
| `--color-pure-white` | `#FFFFFF` | Elevated editorial surfaces, cards, form panels |
| `--color-graphite` | `#191D22` | Primary typography, dark contrast bands, primary buttons |
| `--color-aluminium` | `#D9DEE2` | Hairline borders, architectural dividers, table rules |
| `--color-steel` | `#6D7780` | Secondary copy, captions, metadata |
| `--color-mist` | `#E9ECEE` | Subtle tinted bands, hover states, input backgrounds |
| `--color-signal-orange` | `#ED5B35` | Sparingly for primary CTAs, active indicators, technical accents |

## 2. Typography

- **Display:** `Work Sans` (`200` ExtraLight / `300` Light), tight tracking (`-0.025em`), generous line-height (`1.05`–`1.15`). No excessive bold weights.
- **Body:** `Work Sans` (`400` Regular / `500` Medium for subtle UI labels), `16px`–`18px`, line-height `1.6`.
- **Technical / Specifications / Labels:** `IBM Plex Mono` (`400` / `500`), uppercase with `0.08em`–`0.12em` letter-spacing for section indices, prices, durations, postcode zones, and service codes.

## 3. Layout & Surface Rules

- Sharp or minimally radiused architectural edges (`0px`–`2px` radius) — avoid rounded SaaS pill cards.
- Hairline `1px` borders (`#D9DEE2`) instead of drop shadows.
- Controlled whitespace: generous vertical rhythm (`py-20` to `py-32` on desktop) and crisp 12-column editorial grid.
- Purposeful, restrained motion (`200ms–350ms cubic-bezier(0.22, 1, 0.36, 1)`), respecting `prefers-reduced-motion`.
