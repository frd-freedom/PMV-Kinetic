# Module 05 — Kinetic Typography Animation System

**Implementation**: `engine/remotion/src/components/KineticTypography.tsx`

## 7 Signature Typography Engines (From Reference DNA)
All typography uses locally bundled `@fontsource` fonts (`Syne`, `Space Grotesk`, `Inter`, `Playfair Display`, `JetBrains Mono`) for **100% offline deterministic rendering** on Windows & macOS.

1. **`typewriter-cursor`** (`6zarr`): Monospace/clean grotesque text typing sequentially with blinking accent caret `|` and subtle beat bounce.
2. **`figma-bbox`** (`yvrtify`, `Lia`): Bold editorial type framed inside an active vector bounding box with 4 corner resize handles, dashed/solid guide border, and an animated OS cursor dragging/clicking into place.
3. **`outline-stack`** (`dapieee`): Dual-layer giant typography combining solid high-contrast primary line + crisp hollow stroke-outlined secondary line positioned across distinct Z-depths (allowing foreground cutouts to overlap cleanly).
4. **`label-bars`** (`Angkin`, `Lia`): Angled (`-3°` to `+3.5°`) high-contrast solid pill/bar callouts slamming in sequentially with AE snappy-out Bezier easing and staggered `3-frame` follow-through.
5. **`word-spring-pop`** (`itzy`, `yvrtify`): Word-by-word staggered spring pop with physical overshoot (`scale 0 -> 1.09 -> 1.0`) and subtle rotation settle.
6. **`tracking-expand`** (`zeemo`): Minimalist ultra-clean display type with smooth animated letter-spacing expansion (`0.02em -> 0.28em`), horizontal framing rules, and soft colored ghost shadow behind.
7. **`highlight-wipe`** (`6zarr`, `yodaee`): Editorial serif+sans mixed phrase revealed behind an animated accent highlighter bar wipe (`scaleX: 0 -> 1`) synced to snare/beat hits.

## Safe-Zone & Readability Guarantees
- All text containers enforce strict horizontal padding (`≥ 64px` margin inside `1080px` width) and `maxWidth` wrapping so text **never overflows the 9:16 frame**.
- Dynamic safe-zone placement checks each photo's `focusY` so hero typography anchors in complementary vertical thirds (`top`, `bottom`, or `split-margin`) rather than obscuring faces.
