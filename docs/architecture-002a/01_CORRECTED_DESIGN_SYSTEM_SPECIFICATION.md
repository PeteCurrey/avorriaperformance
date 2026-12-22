# 01 — Corrected Design System Specification (LOCKED)

**Master Visual Reference:** Mercedes-Benz Sprinter L3H2 (`public/images/avorria-sprinter-van.jpg`)

## 1. Locked Colour Tokens (`src/app/globals.css`)
- **Graphite:** `#292C2D` (Elevated surfaces, cards, navigation drawers)
- **Deep Graphite:** `#202324` (Primary page canvas)
- **Obsidian:** `#161819` (Footer, contrast headers, dark badges)
- **Muted Sage:** `#89917A` (Restrained brand accent, primary CTAs, active indicators)
- **Soft White:** `#F4F4F0` (Primary typography & headings)
- **Supporting Grey:** `#A7AAA5` (Secondary copy, metadata)
- **Hairline Border:** `#3A3E40` (Architectural 1px borders)

Legacy Signal Orange (`#ED5B35`), Technical White (`#F7F7F5`), and unapproved blues/purples are **completely removed** (`0` occurrences in `src/`).

## 2. Wordmark & Typography
- **Wordmark:** `src/components/brand/AvorriaWordmark.tsx` reproducing the geometric uppercase `AVORRIA` letterforms (crossbar-free `A`s) and `PERFORMANCE ENGINEERING` descriptor.
- **Display & Body:** `Work Sans` (`200` ExtraLight / `300` Light / `400` Regular).
- **Technical Labels:** `IBM Plex Mono` (`400` / `500`), uppercase `0.14em` tracking.
