# Reference Style DNA — Kinetic Typography UI / 3D Motion Graphics PMV

> **Phase 1 Visual & Motion Analysis Report**
> Derived from frame-by-frame inspection (including 6 FPS transition contact-sheet analysis and full audio-visual review) across all **9 reference videos**:
> `6zarr`, `Angkin`, `dapieee`, `dimas`, `itzy`, `Lia`, `yodaee`, `yvrtify`, and `zeemo`.

---

## 1. Corpus Technical Summary

| Reference | Resolution | Native FPS | Duration | Audio | Dominant Creative Archetype |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `6zarr` | 960×720 | 24 fps | 24.28s | 44.1kHz Stereo | 3D Social OS Ecosystem (IG Notes, Profile, iOS Notes, X, YouTube, Spotify Lyrics, Chat) |
| `yvrtify` | 576×576 | 24 fps | 20.76s | 44.1kHz Stereo | Graphic Design Viewport (Figma/AE bounding boxes, animated cursors, red guides, Venetian bar reveals) |
| `itzy` | 576×576 | 30 fps | 25.39s | 44.1kHz Stereo | Cream/Dark Hybrid OS (iOS Lockscreen, Apple Music widget, WhatsApp banners, 3D warp-zoom, whip-pan reel) |
| `yodaee` | 576×576 | 18 fps | 25.08s | 44.1kHz Stereo | Dreamy Editorial Collage (Cutout white/blue stickers, spinning CD/Vinyl frame, camcorder REC HUD, rack focus) |
| `dapieee` | 768×576 | 20 fps | 15.16s | 44.1kHz Stereo | Minimalist White Studio Cutout (Z-depth text occlusion behind subject, solid+outline type, vertical stack, DOF) |
| `dimas` | 576×576 | 24 fps | 31.18s | 44.1kHz Stereo | Y2K Scrapbook & 3D Object Pop (Calm matte intro -> drop explosion, 3D torus ring, pixel stars, pie-wipe iris) |
| `zeemo` | 576×720 | 30 fps | 16.97s | 44.1kHz Stereo | Prismatic Airy 3D Grid (Rainbow lens flare, pink bokeh, 5-strip sliced photo mosaic, diagonal shatter wipe) |
| `Angkin` | 576×576 | 30 fps | 17.02s | 44.1kHz Stereo | High-Contrast Beat-Flip (Full-frame White↔Black beat inversions, tilted black label bars, persistent bottom waveform) |
| `Lia` | 576×768 | 24 fps | 24.94s | 44.1kHz Stereo | Rounded Viewport & 3D Floor (3D perspective floor grid, 3D color-blocked cube, pill badges, Figma dashed box) |

*Note: Although source reference clips come in 1:1, 4:3, and 4:5 social formats, this skill outputs production **1080×1920 (9:16) at 30 FPS H.264** while faithfully preserving every proportional hierarchy, UI layout, and 3D depth cue.*

---

## 2. Core Visual Identity (7-Pillar Analysis)

### 2.1 Visual Identity & Color Grammar
Unlike generic dark "cyberpunk neon" templates, the reference DNA is **editorial, crisp, high-contrast, and UI-native**:
- **Canvas discipline**: Clean pure white (`#FFFFFF`), warm cream/sage (`#F4F6F1` / `#FAF5EB`), pearlescent silver-white (`#F8F7FA`), or sleek dark-mode OS obsidian (`#0E0E13`) — never muddy clutter.
- **2-to-3 color discipline per video**: Every reference anchors on 1 canvas color + 1 strong ink color + 1–2 punchy accents (e.g., Signal Red `#E63329` in `yvrtify`, Electric Royal Blue `#2356FF` + Yellow `#FFD21F` in `yodaee`, Rose Magenta `#D9467A` in `zeemo`, Indigo `#5B64F6` + Crimson `#D62849` in `6zarr`, Hot Pink `#FF2E93` + Cyan `#00D4E5` in `Lia`).
- **UI & Geometric Vocabulary**:
  - Live bounding boxes with corner resize anchor nodes & animated OS arrow/hand cursors (`yvrtify`, `Lia`).
  - OS app chrome: iOS Dynamic Island + clock, Now Playing widget, Notification banners, Social Profile grid, Spotify lyric cards, Camcorder `REC` viewfinder (`6zarr`, `itzy`, `yodaee`).
  - Structural framing: Rounded outer viewport border (`Lia`, `6zarr`), 3D perspective floor/wall grids (`Lia`, `zeemo`), halftone dot accents (`Angkin`), curved directional vector arrows (`yvrtify`, `zeemo`), persistent real-time bottom audio waveform (`Angkin`, `itzy`, `Lia`).

### 2.2 Camera Movement & True 3D Space
Every scene lives in an active **3D camera rig**, never static slides:
- **Continuous micro-drift + beat punctuation**: Between beats, the camera breathes with smooth slow dolly push-in/pull-out and gentle roll (`±1.5°–4°`). On kick/snare/drop hits, it executes sharp Z-dolly punches, Dutch tilt snaps (`-12° -> 0°`), or whip-pans.
- **Multi-plane Z-Parallax**:
  - **Far Z (`-320` to `-180`)**: Perspective grids, oversized ghost/watermark typography, bokeh circles, halftone fields.
  - **Mid Z (`-60` to `0`)**: Primary photo stage (sliced mosaics, UI frames, CD/Vinyl, polaroids), Three.js 3D geometric objects (rotating color cube, metallic torus, orbital rings).
  - **Near Z (`+50` to `+140`)**: Segmented foreground subject cutouts with sticker outlines, kinetic hero typography badges, bounding boxes + cursors, floating notifications.
- **True Depth Occlusion & Rack Focus**: Text sits *behind* a foreground cutout subject (`dapieee`, `Lia`), while background layers soften with animated Gaussian blur (`blur(0px -> 6px)`) to direct viewer attention (`dapieee`, `yodaee`, `6zarr`).

### 2.3 Typography Animation
Typography is a **primary architectural actor**, never passive subtitles:
- **Zero fabricated lyrics**: When no user lyrics are supplied, typography uses real track metadata, editorial section markers, BPM/timecode HUD, photo sequence labels, and expressive kinetic motifs — strictly avoiding invented song lyrics.
- **7 Signature Kinetic Engines**:
  1. *Typewriter + Blinking Caret (`|`)* synced to rhythmic cadence (`6zarr`).
  2. *Vector Bounding Box + Animated Cursor Drag/Resize* (`yvrtify`, `Lia`).
  3. *Solid + Hollow Outlined Stacked Display Type* (`dapieee`).
  4. *Angled High-Contrast Label Bars & Rounded Pill Badges* (`Angkin`, `Lia`).
  5. *Staggered Character/Word Spring Pop* with overshoot (`itzy`, `yvrtify`).
  6. *Extreme Tracking Expansion & Ghost Echo Layers* (`zeemo`).
  7. *Highlighter Strip & Color Block Wipe Reveal* (`6zarr`, `yodaee`).

### 2.4 Animation Graph & Motion Physics (After Effects Graph Editor)
**Linear interpolation is forbidden.** Every animation follows authentic AE Speed Graph curves:
- **Whip-In / Snappy Out (`cubic-bezier(0.16, 1.0, 0.30, 1.0)`)**: Explosive initial velocity decaying gracefully to a dead-smooth stop (used for card entries, word slams, and camera settles).
- **S-Curve Whip Transition (`cubic-bezier(0.85, 0.0, 0.15, 1.0)`)**: Slow anticipation -> violent midpoint velocity spike (triggering directional motion blur!) -> silky landing.
- **Spring / Overshoot Pop**: Elements scale past target (`0.0 -> 1.08 -> 0.98 -> 1.0`) on beat hits using physical damped spring physics (`stiffness`, `damping`, `mass`).
- **Follow-Through & Stagger**: Child elements (UI widgets, secondary labels, decorative arrows, sliced photo strips) trail primary motion by `2–5 frames` (`66–166ms`), creating organic layered weight.

### 2.5 Transitions
Scene boundaries are choreographed as continuous motion, never dead cuts:
1. **Directional Whip-Pan + Velocity Motion Blur** (`6zarr`, `itzy`, `Angkin`): Outgoing scene accelerates off-axis with directional blur; incoming scene decelerates along the same vector.
2. **3D Z-Axis Zoom Punch-Through** (`6zarr`, `itzy`): Camera plunges forward through the focal point with radial scale wrap and chromatic fringe pulse.
3. **Venetian Bar / Blinds Mask Reveal** (`yvrtify`, `zeemo`): Crisp accent bars retract (`scaleY: 1 -> 0`) or slice diagonally across `45°` to unveil photos.
4. **Concentric Iris / Radial Pie Wipe** (`dimas`, `Lia`): Expanding accent circles or circular wedge sweep (`OUT OF STYLE` signature).
5. **High-Contrast Beat Flash / Color Inversion** (`Angkin`, `yodaee`, `zeemo`): 2–3 frame crisp exposure/accent flash precisely on a downbeat or drop.
6. **3D Perspective Plane Flip** (`itzy`, `Lia`): Scene tumbles across Y or X axis in perspective space.

### 2.6 Visual Effects (Restrained & Purposeful)
- **Velocity-coupled Directional Motion Blur**: Applied proportionally to instantaneous camera/layer speed.
- **Chromatic Aberration Pulse**: Brief RGB channel separation (`2–6px`) strictly on strong kick/drop impacts.
- **Prismatic Rainbow Lens Leak & Soft Bokeh**: Used on airy/dreamy tracks (`zeemo`, `yodaee`).
- **Subtle Film Grain (`3–6%` opacity)**: Unifies crisp vector graphics with photographic textures.
- **Colored Drop-Shadow Echoes & Sticker Strokes**: Separates foreground subjects cleanly from busy backgrounds (`zeemo`, `yodaee`, `dapieee`).

### 2.7 Composition & Scene Arrangement
- **Asymmetric editorial balance** with generous intentional negative space (especially in intro/outro and typographic breathers).
- **Dynamic layout rotation**: Alternating between full-bleed photo impact, floating OS UI frame, dual overlapping Figma frames, 5-strip sliced 3D mosaic, circular vinyl disc, cutout sticker over 3D grid, and bold typographic beat-flip so no two adjacent scenes ever repeat the same spatial composition.

---

## 3. DNA Invariants vs. Creative Variation Matrix

| Must Preserve (Style DNA Invariants) | Must Vary Per Song & User (Creative Freedom) |
| :--- | :--- |
| True 3D perspective camera with Z-depth parallax | Color palette preset (auto-selected from audio mood + photo colors) |
| After Effects cubic-Bezier / spring graph physics (zero linear motion) | Scene pacing, cut density, and section choreography from real audio timestamps |
| Crisp editorial UI & geometric motion graphics vocabulary | Choice & sequence of photo archetypes (8 distinct archetypes) |
| Real audio-driven waveform, beat punches, and drop choreography | Typography style rotation & metadata/user-text layout |
| Restrained, cohesive VFX matching theme mood | 3D WebGL hero geometry (`color-cube`, `torus-ring`, `floating-rings`, `prism-spheres`, `wire-grid-and-stars`) |
| Subject-aware photo framing (never clipping faces/subjects) | Transition choreography matching kick/snare/build-up/drop energy |
