# Module 06 — True Multi-Target 3D Movecam & WebGL Depth System

**Implementation**: `engine/remotion/src/motion/camera3d.ts`, `engine/remotion/src/components/ThreeScene3D.tsx`

## True After Effects 3D Null-Camera Architecture
Instead of centering photos and text on flat sliding cards, every scene places Typography and Photos at **distinct 3D World Coordinates `(x, y, z, rotateY, rotateZ)`** and choreographs a 4-waypoint 6-DOF 3D Camera that **actively flies, zooms, pans, tilts, and orbits between targets** synced to musical beats:

### 5 Spatial Movecam Blueprints
1. **`text-to-photo-swoop`** (`6zarr`, `dapieee`, `zeemo`): Camera opens tightly framed on the animating off-axis kinetic typography (`Z = +340..+385`, `yaw = ±14°`), then swoops smoothly via AE S-curve directly onto the photo subject and pushes toward their face (`focusX, focusY`).
2. **`photo-to-text-pullout`** (`yodaee`, `Lia`): Opens in intimate close-up on the photo subject (`Z = +430`), then pulls back & tilts down in 3D space to unveil the full composition and foreground kinetic typography.
3. **`dual-photo-track`** (`yvrtify`, `Angkin`): Camera sweeps laterally across 3D space from the left photo/frame to the right photo/frame and kinetic badge with smooth yaw/roll banking.
4. **`ui-scroll-dive`** (`6zarr`, `itzy`): Vertical 3D crane starting zoomed in on the top OS/typing headline, then tilting and diving smoothly down into the tilted 3D photo card below.
5. **`orbital-showcase-arc`** (`dimas`, `zeemo`, `yodaee`): Dramatic 3D orbital arc (`rotateY: -20° -> +22°`) around the subject and foreground text so every Z-plane visibly separates in real perspective parallax.

## Match-Velocity 3D Camera Transitions
Consecutive scenes link `scene[i].transitionOut = scene[i+1].transitionIn` (`cam-whip-orbit-left/right`, `cam-dolly-plunge`, `cam-dolly-pull-spin`, `cam-tilt-crane-down/up`, `iris-reveal-zoom`, `blinds-mask-cut`, `clean-beat-cut`) so outgoing camera momentum flows seamlessly into incoming camera deceleration.

## Smooth Editorial Default (Zero Unwanted Jedag-Jedug)
`--beat-pump` defaults to **`off`** (`beatPumpIntensity = 0.0`): beats govern **timing** (when camera swoops start, when words reveal, and when scenes cut), keeping camera movement silky-smooth and cinematic. Only enable `--beat-pump on` if the user explicitly requests jedag-jedug, or `--beat-pump auto` for high-energy EDM drops.
