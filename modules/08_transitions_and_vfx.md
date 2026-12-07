# Module 08 — Creative Transitions & Purposeful VFX

**Implementation**: `engine/remotion/src/components/Transitions.tsx`, `engine/remotion/src/components/VisualEffects.tsx`

## 6 Signature Transitions (Reference-Derived)
1. **`whip-pan`** (`left` / `right` / `up`): Outgoing & incoming scenes bridge across a `7-frame` overlap using `aeWhipCurve` with velocity-proportional directional blur.
2. **`zoom-punch-through`**: 3D camera surges along `+Z` with scale warp (`1.0 -> 2.4` out, `0.45 -> 1.0` in) + brief chromatic aberration fringe.
3. **`iris-pie-wipe`**: Concentric expanding accent circles or radial clock-wedge reveal (`dimas`, `Lia`).
4. **`blinds-slice-wipe`**: Crisp horizontal Venetian bars or `45°` diagonal slices retracting to unveil the incoming frame (`yvrtify`, `zeemo`).
5. **`beat-flash-invert`**: 2-frame crisp white/black or accent color inversion flash locked to a downbeat or drop (`Angkin`, `yodaee`).
6. **`card-flip-3d`**: Perspective `rotateY` (`-88° -> 0°`) tumble across 3D space with midpoint motion blur (`itzy`, `Lia`).

## Restrained Visual Effects Stack
- **Velocity-Coupled Motion Blur**: Driven by actual per-frame camera/transition speed; zero blur when settled so text and faces stay razor sharp.
- **Chromatic Aberration Pulse**: Subtle RGB channel separation triggered only on strong kick/drop beats (`2–5px` peak, exponential decay).
- **Rack-Focus Depth of Field**: Smooth animated Gaussian blur on background/ghost planes while keeping hero layer sharp.
- **Prismatic Rainbow Lens Leak & Floating Bokeh**: Enabled selectively on dreamy/airy presets (`prism-airy`, `collage-dreamy`).
- **Organic Film Grain**: Fine animated monochrome noise (`3–6%` opacity) binding vector UI and photography together.
- **Comic Speed Lines / Halftone Accents**: Triggered selectively on peak drop moments (`6zarr`, `Angkin`).
