# AVORRIA_DIRECTIVE_010B_DESIGN_REFINEMENT.md
## Editorial Composition & Motion Refinement Specification

### 1. Varied Editorial Composition Patterns
1. **Cinematic Full-Bleed Opener**: Asymmetric bottom-left/bottom-right split over full-viewport photography (`min-h-[88vh] lg:min-h-[92vh]`), oversized `Work Sans 200` display type, restrained 3-column technical telemetry bar.
2. **Editorial Split Feature (Alternating Left/Right)**: 60/40 or 55/45 split where photography bleeds to container edge and copy sits in generous negative space with oversized index numerals (`01`, `02`, `03`).
3. **Asymmetric Photographic Mosaic**: Mixed-height, mixed-ratio tiles (`16:9` panoramic lead, `4:5` or `4:3` vertical/square accents, horizontal list-with-preview) instead of uniform card grids.
4. **Tiered Product Bands**: Horizontal/split product rows or differentiated architectural columns where Essential, Complete, and Performance each have distinct visual weight and photographic headers.
5. **Pinned Scroll-Driven Sequence (`/mobile-workshop`)**: Desktop `ScrollTrigger` pin on the workshop engineering showcase, transitioning smoothly between Exterior, Interior Bay, Calibrated Tooling, and Digital Passport Logging as the user scrolls.

### 2. Motion Choreography Refinements
- **`ImageMaskReveal`**: Smooth vertical/clip-path mask reveal (`clipPath: inset(12% 0% 0% 0%)` → `inset(0% 0% 0% 0%)` + subtle image scale `1.06` → `1.0`) triggered once on scroll.
- **`PinnedWorkshopSequence`**: Desktop-only (`min-width: 1024px`) pinned split container with `ScrollTrigger` scrubbing stage progress and active photographic frame transitions; degrades gracefully to stacked editorial sections on mobile/tablet and `prefers-reduced-motion`.
- **Hover Refinement**: Directional arrow slide, hairline border illumination (`#3A3E40` → `#89917A`), and `duration-700` image scale.
