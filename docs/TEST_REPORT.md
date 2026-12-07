# Verification & Test Report — Kinetic Typography PMV Creator

> **Test Environment**: macOS (arm64), Python 3.9.6 (`numpy 2.0.2`, `scipy 1.13.1`, `Pillow 11.3.0`), Node.js v20.20.2, Remotion 4.0.242, Three.js 0.169, `ffmpeg-static` / `ffprobe-static`.

---

## 1. End-to-End Video Rendering Tests (Verified with 12-Point Automated QC + Visual Inspection)

### Test A — Upbeat Pop + Mixed Portrait/Landscape Photos (10 photos, Spaces in Path)
- **Command**: `create_pmv.py --video media_1796554164311_3287862f.mp4 --photos ".../My Mixed Photos" --output sample_pmv_editorial.mp4`
- **Audio Analysis**: `20.78s`, `119.7 BPM` (true song tempo: 120 BPM — 0.25% accuracy), `42 beats`, `40 kicks`, `41 snares`.
- **Creative Direction**: Auto-selected `vector-editorial` (`Vector Editorial Canvas`), planned `11 unique scenes` across `624 frames`, 1 clean Tier-2 studio cutout detected and routed to `cutout-sticker-3d`.
- **Render & QC Result**: **PASSED (87.7s)**
  - Specs: `1080×1920`, `30.00 fps`, `H.264`, `AAC 48kHz stereo` (`25.92 MB`)
  - Audio/Video Sync: `20.843s` vs `20.78s` (`drift = 0.059s`, threshold `≤ 0.25s`)
  - Audio Volume: `-15.4 dB` (original audio verified non-silent)
  - Visual Inspection: `0/16` accidental black frames, `0/15` static intervals, `10/10` scene cuts beat-locked (`100%`), `0` consecutive duplicate archetypes/transitions, zero text-UI overlap verified via 16-frame contact sheet.

### Test B — Mid/Slow Groove + Few Photos (Only 2 Photos: 1 Portrait + 1 Landscape)
- **Command**: `create_pmv.py --video media_1796554164312_f697c594.mp4 --photos ".../Few Photos Only" --style ui-dark-social --output sample_pmv_dark_social.mp4`
- **Audio Analysis**: `15.16s`, `97.8 BPM`, `25 beats`, `7 kicks`, `25 snares`.
- **Creative Direction**: `ui-dark-social` (`3D Social OS Interface`), planned `6 unique scenes` across `455 frames` rotating `social-ui-carousel`, `polaroid-tilt-depth`, `sliced-mosaic-3d` with varied crop zoom windows & distinct transitions.
- **Render & QC Result**: **PASSED (62.7s)**
  - Specs: `1080×1920`, `30.00 fps`, `H.264`, `AAC` (`18.73 MB`)
  - Audio/Video Sync: `15.211s` vs `15.16s` (`drift = 0.046s`)
  - Audio Volume: `-16.2 dB`
  - Visual Inspection: `0/16` black frames, `0/15` static intervals, `5/5` scene cuts beat-locked (`100%`), `0` consecutive duplicate archetypes/transitions.

---

## 2. Multi-Scenario Pipeline Matrix Tests (Audio Extraction + DSP + Photo Analysis + Storyboard)

| Scenario | Input Audio | Photos | Detected BPM | Structure Detected | Auto-Selected Style | Scenes | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Slow/Dreamy + Few Photos | `yodaee` (25.10s) | 2 (portrait+landscape) | `111.4` | `intro -> verse x3 -> bridge -> outro` | `prism-airy` | 12 | PASS |
| Fast/Upbeat + Many Photos | `Angkin` (17.07s) | 18 mixed | `124.6` | `intro -> verse x2 -> outro` | `vector-editorial` | 8 | PASS |
| Mid Pop + Mixed Photos | `yvrtify` (20.78s) | 10 mixed | `119.7` | `intro -> verse x3 -> outro` | `vector-editorial` | 11 | PASS |
| Longer Track (31s) + Drop | `dimas` (31.19s) | 10 mixed | `95.8` (true 95) | `intro -> buildup -> drop -> chorus -> verse -> outro` | `prism-airy` | 17 | PASS |
| R&B Groove + Single Photo | `zeemo` (16.93s) | 1 portrait | `134.2` | `intro -> verse -> bridge -> verse -> outro` | `vector-editorial` | 5 | PASS |

---

## 3. Honest Verification Boundaries & Technical Notes

- **Verified Directly**: Full macOS Apple Silicon (arm64) execution, offline rendering after dependency install, TypeScript strict compile (`tsc --noEmit`), WebGL ANGLE Three.js rendering, spaces in file paths, audio extraction, DSP beat/kick/snare/structure detection, Tier-2 clean-backdrop cutouts, and Automated 12-Point QC.
- **Not Directly Executed on Hardware**: Native Windows 10/11 runtime was NOT executed on a physical Windows machine during this build. Windows compatibility has been engineered via portable `pathlib.Path` / `node:path`, `run_windows.bat`, OS-aware `.exe`/`.cmd` resolution in `ffmpeg_resolver.py`, `setup_env.py`, and `render_pmv.mjs`, plus software WebGL (`swiftshader`) and CSS-3D-only fallbacks — users on Windows should run `python scripts\setup_env.py` and `check_dependencies.py` to confirm their local setup.
- **Optional `rembg` Neural Cutout**: Not installed by default to keep initial setup fast and universally compatible across Python 3.9–3.13 without heavy ONNX/CUDA issues; built-in Tier-2 clean-backdrop cutout + automatic framed 3D routing was verified end-to-end.
