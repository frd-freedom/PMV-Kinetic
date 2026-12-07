# Installation Guide — macOS (Apple Silicon & Intel)

## Minimum Realistic System Requirements
- **OS**: macOS 12 Monterey or newer (Apple Silicon M1/M2/M3/M4 or Intel x64)
- **RAM**: 8 GB minimum (16 GB recommended for 60s+ videos)
- **Disk Space**: ~1.5 GB free (for Node/Remotion headless Chromium, bundled fonts, and Python DSP libs)
- **Software Prerequisites**:
  - **Python 3.9 – 3.13** (pre-installed via Xcode Command Line Tools or [python.org](https://www.python.org/downloads/))
  - **Node.js 18+ LTS or 20+ LTS** ([nodejs.org](https://nodejs.org/) or `brew install node`)
  - *FFmpeg is NOT required separately* — `setup_env.py` installs self-contained `ffmpeg-static` and `ffprobe-static` automatically (and uses system FFmpeg if already installed).

---

## Step-by-Step Setup (One-Time, Requires Internet)

1. **Unzip the skill folder** (e.g., to `~/Desktop/kinetic-typography-pmv-creator` or into your AI workspace `.agents/skills/kinetic-typography-pmv-creator`).
2. **Open Terminal** and enter the skill folder:
   ```bash
   cd "/path/to/kinetic-typography-pmv-creator"
   ```
3. **Run the automated setup script**:
   ```bash
   python3 scripts/setup_env.py
   ```
   This automatically creates `.venv/`, installs `numpy`, `scipy`, and `Pillow`, installs Remotion + Three.js + local `@fontsource` fonts + `ffmpeg-static`, and verifies every dependency.
4. **Verify installation**:
   ```bash
   .venv/bin/python scripts/check_dependencies.py
   ```
   You should see `STATUS: READY TO RENDER!`.

## Optional Upgrade: AI Neural Subject Cutout (`rembg`)
By default, the engine includes a zero-extra-dependency studio-backdrop cutout system plus 7 framed 3D photo archetypes. If you want AI neural background removal on busy outdoor photos too, install optional `rembg`:
```bash
.venv/bin/pip install rembg onnxruntime
```
*(Requires ~250 MB extra disk space and downloads the U2-Net ONNX model on first run.)*

## Offline Operation
After Step 3 completes (plus the first Remotion render caching its headless Chrome shell), **100% of audio analysis, photo processing, font loading, and 3D video rendering works completely offline.**

## Troubleshooting macOS
- **Gatekeeper / Executable Permissions**: Run `chmod +x scripts/run_macos.sh`.
- **WebGL Slowness on Older Intel Macs**: Pass `--gl swiftshader` or `--concurrency 2` to `run_macos.sh`.
- **Xcode CLT Prompt**: If macOS prompts to install Command Line Tools when running `python3`, click **Install** or download Python directly from python.org.
