# Module 09 — Cross-Platform Offline Video Rendering Engine

**Implementation**: `engine/remotion/scripts/render_pmv.mjs`, `engine/remotion/src/compositions/PMVComposition.tsx`

## Rendering Specifications
- **Container & Codec**: MP4 (`H.264 / libx264`, `yuv420p`, `CRF 18`) + `AAC 192 kbps` original audio.
- **Resolution & FPS**: `1080 × 1920` (9:16 vertical), constant `30 FPS`.
- **Duration**: Exact match to extracted original audio (`round(durationSec * 30)` frames).
- **100% Offline Execution**: Uses local `@fontsource/*` fonts, local temp assets served via Remotion's bundled local static HTTP server, and bundled FFmpeg/Headless Chrome — zero external network requests during rendering.

## Cross-Platform Stability Features
- Automatic OS/GPU WebGL backend fallback (`angle` -> `swiftshader` -> `swangle`) so Three.js WebGL renders reliably on Apple Silicon, Intel Macs, Windows GPUs, and CPU-only laptops alike.
- Portable path handling (`path.resolve`, file URI encoding, safe temp workspace staging inside `public/_job_<id>/` with guaranteed `try/finally` cleanup so spaces or special characters in user paths never break bundling).
- Live CLI progress reporting (bundling %, frame rendering progress bar, encoding status, ETA).
