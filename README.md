# Kinetic Typography PMV Creator Skill

A cross-platform (Windows 10/11 & macOS) AI Skill and offline 3D Motion Graphics Engine that transforms **1 music video** + **any collection of photos** into a professional **After Effects-style Kinetic Typography UI / 3D Motion Graphics PMV** (`1080×1920`, `30 FPS`, `H.264 MP4`).

## Highlights

- **Authentic Reference Style DNA**: 5 editorial visual presets (`vector-editorial`, `ui-dark-social`, `collage-dreamy`, `prism-airy`, `kinetic-contrast`) engineered from deep frame-by-frame analysis of 9 reference PMVs.
- **DSP Audio & Beat Engine**: Extracts original audio and computes exact BPM, beat grid, downbeats, kick/snare hits, per-frame 30 FPS FFT/RMS waveform data, and musical structure (`intro`, `verse`, `buildup`, `drop`, `chorus`, `bridge`, `outro`).
- **Autonomous Creative Director**: Plans unique scene-by-scene storyboards per track — zero manual editing required.
- **True 3D Camera + WebGL Three.js**: Synchronized Three.js 3D objects & perspective floor grids + multi-plane CSS 3D parallax space, rack-focus DOF, and velocity-coupled directional motion blur.
- **8 Photo Integration Archetypes**: Cutout sticker 3D, 5-strip sliced mosaic, spinning CD/Vinyl, Figma dual frames with animated cursor, tilted Social/Lockscreen UI carousel, 3D polaroid tumble, split-screen halftone contrast, and full-bleed kinetic punch.
- **7 Kinetic Typography Engines**: Typewriter cursor, Figma bounding-box resize, solid+outline stacked type, tilted highlight bars, spring word-pop, tracking expansion, and highlighter wipe — zero fabricated lyrics.
- **Automated Post-Render QC**: Validates sync, resolution, FPS, audio integrity, black frames, and storyboard quality before delivery.

## Quick Start

```bash
# 1. Install dependencies (one-time, works on macOS & Windows)
python3 scripts/setup_env.py

# 2. Generate a PMV
python3 scripts/create_pmv.py --video "my song.mp4" --photos "./my photos" --output "final_pmv.mp4"
```

- **macOS Setup**: [docs/INSTALL_MACOS.md](./docs/INSTALL_MACOS.md)
- **Windows 10/11 Setup**: [docs/INSTALL_WINDOWS.md](./docs/INSTALL_WINDOWS.md)
- **User Guide**: [docs/USAGE_GUIDE.md](./docs/USAGE_GUIDE.md)
- **AI Skill Entrypoint**: [SKILL.md](./SKILL.md)
