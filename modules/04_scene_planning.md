# Module 04 — Autonomous Creative Direction & Scene Planning

**Implementation**: `engine/python/scene_planner.py`, `config/style_presets.json`

## Creative Director Decision Engine
Generates a complete, deterministic-yet-unique `storyboard.json` without asking the user for manual editing parameters:

1. **Style DNA Selection (`--style auto`)**:
   - Scores the 5 Reference Style DNA presets (`vector-editorial`, `ui-dark-social`, `collage-dreamy`, `prism-airy`, `kinetic-contrast`) against detected BPM, average RMS energy, dynamic range (drop intensity), and average photo brightness/saturation.
   - Harmonizes secondary accent tint subtly with the user's photo palette while preserving Reference Style contrast discipline.
2. **Beat-Aligned Scene Segmentation**:
   - Aligns scene cuts to `downbeats[]` and strong `beats[]` according to section energy:
     - `intro`: 1–2 calm establishing scenes (`2.2–4.0s`) with OS/minimalist matte framing.
     - `verse`: Medium rhythmic pacing (`1.8–3.2s`, 4–8 beats per scene).
     - `buildup`: Accelerating pacing (`1.0–1.8s`, 2–4 beats per scene) with rising camera push-in intensity.
     - `drop` / `chorus`: High-impact punchy pacing (`1.1–2.2s`, 2–4 beats) with strong camera impacts, beat-flips, and 3D WebGL geometry hits.
     - `bridge` / `instrumental`: Visual breather (`2.4–3.6s`) with dreamy rack-focus DOF and CD/Vinyl or sliced mosaic framing.
     - `outro`: Cinematic decelerating pull-out (`1.8–3.8s`) ending cleanly on the final audio frame.
3. **Anti-Repetition Choreography Constraints**:
   - Never repeats the same `photoArchetype` in two consecutive scenes.
   - Never repeats the same `transitionIn` in two consecutive scenes.
   - Never repeats the same `typographyStyle` in two consecutive scenes.
   - Avoids consecutive identical photos whenever `photoCount >= 2`.
4. **Authentic Typography Copy Generation (Zero Fake Lyrics)**:
   - If user supplies `--lyrics`, maps real timestamped lyric lines to corresponding scenes.
   - Otherwise, generates crisp editorial UI & kinetic typography copy from real metadata: track title, artist, BPM (`124 BPM`), real section callout (`NOW PLAYING`, `VERSE 01`, `BUILD UP`, `DROP`, `CHORUS`, `FINALE`), sequence index (`01 / 08`, `FRAME 03`), and real timecode (`00:14`).
