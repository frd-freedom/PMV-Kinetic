---
name: kinetic-typography-pmv-creator
description: >-
  Act as an autonomous Senior Motion Graphics Artist, After Effects Editor & Creative
  Director to code a 100% original, zero-template, lyric-synchronized 3D Kinetic Typography
  Photo Music Video (PMV) from any song video and user photos. Listens to the actual song
  to transcribe real word-by-word lyrics, inspects user photos, invents a completely unique
  visual world per song, writes bespoke React/TSX/SVG/CSS-3D/Three.js motion graphics code
  from scratch using low-level AE camera/graph/audio SDK primitives (NEVER reusing canned
  templates), renders 1080x1920 30fps H.264 MP4 with original audio, and verifies via
  automated QC + visual frame inspection.
---

# Kinetic Typography PMV Creator (v5.0 — Zero-Template Bespoke Code Studio)

Transform **1 song video (audio source)** + **any user photos** into a **100% original, non-template, lyric-synchronized, 1080×1920 30 FPS H.264 MP4** 3D Kinetic Typography PMV.

> **STRICT ZERO-TEMPLATE CREATIVE MANDATE**:
> 1. **NEVER USE TEMPLATES OR PRESETS!** When acting as the AI Creative Director, you are **STRICTLY FORBIDDEN** from filling out a JSON form for pre-made template scenes (`render_from_plan.py`, `create_pmv.py`, or importing from `src/scenes/*` / `src/components/ui_stages/*`).
> 2. **CODE EVERY SONG FROM SCRATCH!** Every song MUST get its own **100% original, hand-crafted React/TSX/SVG/CSS-3D/Three.js code** authored directly in `engine/remotion/src/compositions/BespokePMV.tsx` using **ONLY** the low-level physics/camera/audio primitives in `engine/remotion/src/sdk` (`Camera3D`, `Layer3D`, `useAudioSync`, `jobAsset`, `flowRange`, `splineTrack`, `aeLiquidWhip`, `aeLiquidOut`, `aeCoastGlide`, `dampedSpring`, `anticipateOut`, `computeAudioFlow`, `beatImpulse`).
> 3. **EVERY SONG MUST LOOK COMPLETELY DIFFERENT!** Invent a fresh visual world, color system, typography pairing, scene pacing, bespoke SVG illustrations, and continuous seamless transitions driven by *that specific song's* genre, mood, vocal cadence, lyrics, and the user's photos.
> 4. **SYNC TO REAL LYRICS + FLUID AE GRAPHS + TRUE 3D MOVECAM!** Always listen to the uploaded song audio to transcribe exact real word-by-word timestamps. Never use linear/stiff animations. Keep motion silky-smooth (**NO jedag-jedug** unless the user explicitly asks for it!).

---

## Mandatory 5-Stage Zero-Template AI Workflow

### Stage 1 — Prepare Audio, 30 FPS Audio Envelopes, Beats & Photo Contact Sheet
First verify environment (`python3 scripts/check_dependencies.py`, or run `python3 scripts/setup_env.py` once if missing). Then run:
```bash
python3 scripts/prepare_project.py \
  --video "/path/to/song video.mp4" \
  --photos "/path/to/photos folder"
```
This automatically generates:
- `engine/remotion/src/generated/project_data.json` — typed `ProjectDataSchema` directly importable by `BespokePMV.tsx`, containing `jobId`, `durationSec`, `totalFrames`, `fps` (30), `bpm`, `beats[]`, `downbeats[]`, `kicks[]`, `snares[]`, `sections[]`, 30 FPS `frameEnvelope` (`rms[]`, `bass[]`, `mid[]`, `high[]`), and `photos[]` (with `assetFile`, `cutoutFile`, `hasCutout`, `focusX`, `focusY`, `orientation`, `dominantColors`).
- `engine/remotion/public/<jobId>/original_audio.m4a` — lossless-preserved original song audio.
- `engine/remotion/public/<jobId>/photos_contact_sheet.jpg` — numbered visual contact sheet (`p000`, `p001`, ...).
- `engine/remotion/public/<jobId>/creative_brief.json` — compact summary of beats, sections, and photo metadata.

### Stage 2 — Listen to the Song & Transcribe Real Word-by-Word Lyrics
Use `read_file` on the user's uploaded song video (or `original_audio.m4a`) to listen directly to the music:
1. Feel the **exact mood, genre, tempo feel, vocal emotion, and dynamic arcs** (whispered verse vs soaring chorus vs intimate bridge vs instrumental break).
2. Transcribe the **real word-by-word timestamps** (`startSec`, `endSec`, `text`, `emphasis`) directly into structured TypeScript constants inside your bespoke `BespokePMV.tsx`.
3. **Rule**: NEVER fabricate or hallucinate lyrics! For purely instrumental sections, design atmospheric typographic/visual/photo motion without fake words.

### Stage 3 — Inspect User Photos & Design a One-of-a-Kind Art Direction
1. Open `engine/remotion/public/<jobId>/photos_contact_sheet.jpg` with `read_file` and inspect `creative_brief.json`.
2. Study the photos' subjects, facial framing (`focusX`/`focusY`), outfits, lighting, and color harmonies.
3. Reference [Reference Style DNA](../../../references/REFERENCE_STYLE_DNA.md) purely for **After Effects craft quality** (camera fluidity, graph curves, negative space, visual polish) — **NEVER copy a previous video's layout or palette**.
4. Design a unique visual concept specifically for THIS track, deciding:
   - **Original Color System & Mood Arc** (e.g., shifts dynamically between intro, verse, pre-chorus, chorus, bridge, and outro).
   - **Typography Personality** using the 5 pre-bundled offline fonts (zero network calls!):
     - `'Syne'` (weights 700, 800 — bold architectural kinetic display)
     - `'Space Grotesk'` (weights 500, 700 — modern Swiss neo-grotesk)
     - `'Inter'` (weights 400, 600, 700, 900 — clean UI & brutalist headlines)
     - `'Playfair Display'` (weights 600 italic, 700 — lyrical editorial serif contrast)
     - `'JetBrains Mono'` (weights 500, 700 — timecode, micro-HUD, typewriter metadata)
   - **Scene Rhythm & Variety**: Mix **pure kinetic typography + custom animated SVG illustrations** (no photo needed in every scene!), **cutout/masked 3D hero photo compositions**, and **bespoke song-appropriate visual metaphors** (vintage cinema viewfinder, vinyl/cassette deck, analog magazine spread, neon glass reflections, liquid ink, custom UI only when it genuinely fits the song's vibe).

### Stage 4 — Author 100% Bespoke Code in `engine/remotion/src/compositions/BespokePMV.tsx`
Replace `engine/remotion/src/compositions/BespokePMV.tsx` with original, song-specific React/TSX/SVG/CSS-3D (and optional `@remotion/three` Three.js) code.

#### Low-Level SDK Primitives (`import { ... } from '../sdk'`)
| Primitive | Purpose |
|---|---|
| `Camera3D` | True 6-DOF AE Null-Camera (`targetX`, `targetY`, `zoomZ`, `rotateX`, `rotateY`, `rotateZ`, `fov`, `motionBlurPx`) |
| `evaluateCameraRig(keyframes, frame, opts)` | **AE Additive Overlapping S-Curve Camera Rig (v5.2)!** Pass `CameraKeyframe[]` (`{ frame, x, y, z, rx, ry, rz, leadIn, glideFrames, driftX, driftY, driftZ, curve: 'velvetInOut' \| 'whipS' \| 'silkGlide' }`). Every move starts gently BEFORE the beat (`leadIn: 6–10f`) with **zero-slope smooth Ease-In**, hits liquid velocity right on the vocal onset, and settles with a **long velvety Ease-Out tail** that overlaps into curved Bezier arcs! |
| `Layer3D` | Places any photo, word, SVG, or UI element at 3D world `(x, y, z, rotateX, rotateY, rotateZ, scale, opacity, blurPx)` centered at `(540, 960)` |
| `AEText` | **7 Pro After Effects Text Animators (v5.3)** built on Velvet Ease-In/Out graphs: `'charWave'` (per-char wave), `'focusDrift'` (dreamy rack-focus + tracking squeeze), `'flip3D'` (per-char 3D hinge unfold), `'ghostConverge'` (converging outline echoes), `'inkHighlight'` (color-block wipe), `'splitWipe'` (center hairline reveal), `'typewriter'` (rhythmic caret). Supports `exitFrame` & `vocalEnergy`! |
| `useAudioSync(data, startFrame, durFrames)` | Live 30 FPS real audio metrics: `frame`, `globalFrame`, `sec`, `localSec`, `rms`, `bass`, `mid`, `high`, `vocalFlow` (0→1 monotonic integral driven by vocal energy!), `vocalEnergy`, `kickHit`, `snareHit`, `beatHit` |
| `jobAsset(jobId, filename)` | Resolves staged photo (`photo.assetFile` or `photo.cutoutFile`) or `data.audioAsset` via Remotion `staticFile` |
| `flowRange(frame, start, dur, from, to, curve)` | Velvet AE Speed Graph curves with **smooth Ease-In AND long Ease-Out**: `'silkyEase'` (default for text/UI/photos: 42% in / 86% out — zero frame-1 snap!), `'smoothInOut'` (76% in / 84% out S-curve for portals & transitions), `'expoInOut'` (84% AE bell whip), `'spring'` (eased-in elastic), `'anticipate'` |
| `splineTrack(points, tNorm)` | Smooth C1 Catmull-Rom continuous camera spline across arbitrary `[{ t, v }]` waypoints |
| `computeAudioFlow`, `cubicBezier`, `dampedSpring`, `aeLiquidWhip`, `aeLiquidOut`, `aeCoastGlide`, `beatImpulse` | Direct math functions for custom graph curves & physics |

#### Mandatory Pro After Effects Craft Checklist for Your Code
1. **Audio Playback**: Always render `<Audio src={jobAsset(projectData.jobId, projectData.audioAsset)} />` at root level so original audio stays 100% frame-locked.
2. **ACTIVE PER-WORD & TEXT↔PHOTO 3D MOVECAM (NEVER PARK THE CAMERA AT `(0, 0)`!)**:
   - **FORBIDDEN**: Keeping the camera still at `(0, 0)` while words just pop up in a static vertical list!
   - **MANDATORY**: Scatter words/phrases, animated illustrations, and photos across a **wide 3D spatial world canvas** (left, right, diagonal steps, vertical climbs, 90°-rotated words, and Z-depth layers) and drive `<Camera3D {...cam}>` with **`evaluateCameraRig(keyframes, frame, { vocalFlow: audio.vocalFlow })`** so the camera physically **whip-glides from word → word → word → swoops smoothly into a photo → orbits the subject → whips back to kinetic typography!**
   - Alternate organically between pure kinetic typography sequences (with fast, silky word-to-word camera lock-ons) and sculpted photo moments so the pacing feels cinematic, alive, and never stiff.
3. **VELVET EASE-IN & EASE-OUT AE GRAPHS FOLLOWING VOICE (NEVER STIFF, NEVER HARSH FRAME-1 JERK!)**:
   - **Rule**: NEVER use linear motion OR harsh 1-frame snap starts (`y'(0) >> 0`)! Every camera move, word entrance, scale, opacity, mask rise, portal, and SVG draw MUST have **BOTH smooth Ease-In AND long velvety Ease-Out** (`'silkyEase'`, `'smoothInOut'`, `'velvetInOut'`, `'silkGlide'`) over generous durations (`22–34` frames for camera glides with `leadIn: 6–10`, `20–26` frames for text/UI reveals starting `3–5` frames early so peak motion lands right on the vocal!).
   - Because `evaluateCameraRig` sums overlapping S-curves additively, consecutive camera targets automatically carve liquid curved Bezier arcs instead of robotic stop-and-go corners!
4. **MOOD-MATCHED PRO AE TEXT ANIMATORS + SELECTIVE TIMING ("BOLEH PAKE / TIDAK")**:
   - **Never repeat a single boring slide-up for every lyric!** Match `<AEText animator="...">` (and custom hand-coded SVG/per-char animations) to the song's exact mood & vocal delivery:
     - *Dreamy / R&B / Emotional / Ballad*: `'focusDrift'`, `'ghostConverge'`, airy `'charWave'`
     - *Editorial / Groovy / Playful Pop*: `'charWave'`, `'inkHighlight'`, `'typewriter'`
     - *Dramatic / Bold Chorus / Drop*: `'flip3D'`, `'splitWipe'`, `'ghostConverge'`
   - **Selective Text Presence (Optional — Only at the Right Moments!)**: You do NOT need to plaster text onto every second or every photo! Let hero photo swoops, emotional glances, instrumental pockets, or animated SVG moments breathe **completely text-free**, and bring animated typography in ONLY at the exact lyrical/musical moments where it elevates the story (with clean `exitFrame` exits when appropriate).
   - Whenever the lyrics mention vivid imagery or emotions (e.g., *eyes, trouble, heart, fire, rain, night, mirror, midnight, wings, ocean, phone, clock, stars, crown, shadow*), **hand-code bespoke animated `<svg>` illustrations** synced to the exact vocal timestamp and audio envelope!
5. **Continuous Seamless Scene Transitions (No Monotonous Hard Cuts or Repeated Slides!)**:
   - Overlap adjacent acts/scenes by `12–18` frames or keep multiple scenes living inside one continuous 3D world `<Camera3D>` where the camera literally flies from one zone to the next!
   - Invent varied, bespoke transitions matching the song: camera diving through a giant hollowed letter or expanding SVG iris/portal, morphing shape/ribbon wipes, match-velocity 3D whip-pan/orbit, parallax curtain peel, or 3D card flip-through into the next world. Never repeat the same transition consecutively!
6. **Smart Photo Integration**:
   - Use `projectData.photos` intelligently (use `photo.cutoutFile` when `photo.hasCutout` for 3D depth layering behind/in front of giant typography; use `objectPosition: \`${photo.focusX * 100}% ${photo.focusY * 100}%\`` on framed photos so faces are never cropped!).
   - Not every scene needs a photo — alternate pure kinetic/illustrated lyric moments with sculptural photo showcases so the pacing breathes like a real music video.
7. **No Unsolicited Jedag-Jedug**:
   - Do NOT add harsh shake, flashing strobes, or aggressive zoom-pumping on every beat unless the user explicitly requested *jedag-jedug*. Let vocal energy (`audio.vocalFlow`, `audio.rms`) modulate subtle breathing, glow intensity, and smooth camera momentum instead.
8. **1080×1920 Safe Framing & Performance**:
   - Keep all text readable with generous padding (`x` within `[-440, 440]`, `y` within `[-780, 780]`).
   - Avoid heavy per-frame CSS `filter: blur(...)` on giant full-screen images (keep any blur lightweight) so renders stay crisp and fast across both macOS and Windows.

### Stage 5 — Typecheck, Render, Automated QC & Visual Inspection (MANDATORY!)
Run the unified build & verification script:
```bash
python3 scripts/render_bespoke.py --output "/path/to/final_pmv.mp4"
```
This automatically runs:
1. `tsc --noEmit` — fails fast if there are any TypeScript errors in `BespokePMV.tsx`.
2. `node scripts/render_pmv.mjs --composition BespokePMV --output <out.mp4>` — renders 1080×1920 30 FPS H.264 + original AAC audio (with automatic GPU/software WebGL fallback).
3. Automated Quality Control — verifies resolution, FPS, codec, audio/video sync, audio non-silence, zero accidental black frames, and visual motion/contrast variance.
4. Generates `<output>.qc_sheet.jpg` (16-frame 4×4 contact sheet).

**MANDATORY VISUAL VERIFICATION**:
1. Open `<output>.qc_sheet.jpg` using `read_file`.
2. Inspect every single frame: Is typography crisp, inside bounds, and synced to real lyrics? Are custom SVG illustrations cleanly drawn? Do scenes look genuinely varied and continuous rather than templated? Are photo faces properly framed?
3. If ANY frame looks stiff, cluttered, clipped, dark, or repetitive — edit `BespokePMV.tsx` and re-run `scripts/render_bespoke.py` until it looks like a real After Effects motion designer made it!
4. Clean up temporary staging assets (`--cleanup` on final render or remove `engine/remotion/public/_job_*`) once verified, and deliver the final MP4 to the user.

---

## Standalone Non-AI CLI Fallback (Manual Users Only)
If someone runs the repository manually from a terminal *without* an AI agent writing `BespokePMV.tsx`, `scripts/create_pmv.py` remains available as an automated CLI fallback. **AI agents MUST ALWAYS use the Zero-Template Bespoke Code Studio workflow above (`prepare_project.py` → bespoke `BespokePMV.tsx` → `render_bespoke.py`).**

---

## Architecture & Module Map
- [Reference Style DNA](../../../references/REFERENCE_STYLE_DNA.md) — Frame-by-frame analysis of 9 After Effects kinetic typography reference PMVs (craft principles, graph behavior, camera feel).
- [SDK Camera & 3D World](../../../engine/remotion/src/sdk/camera.tsx) — `Camera3D` & `Layer3D`.
- [SDK AE Motion Graphs](../../../engine/remotion/src/sdk/graph.ts) — `flowRange`, `splineTrack`, Bezier & damped spring physics.
- [SDK Audio Sync](../../../engine/remotion/src/sdk/audio.ts) — `useAudioSync`, `jobAsset`, `ProjectDataSchema`.
- [Bespoke Composition Canvas](../../../engine/remotion/src/compositions/BespokePMV.tsx) — Per-song original code authored by the AI.
- [Modules 01–10](../../../modules/) — Detailed technical specs for audio DSP, photo processing, typography, 3D camera, motion physics, VFX, rendering, and QC.
- [macOS Setup Guide](../../../docs/INSTALL_MACOS.md) | [Windows Setup Guide](../../../docs/INSTALL_WINDOWS.md) | [Usage Guide](../../../docs/USAGE_GUIDE.md)
