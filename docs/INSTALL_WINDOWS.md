# Installation Guide — Windows 10 & Windows 11

## Minimum Realistic System Requirements
- **OS**: Windows 10 (64-bit, build 1903+) or Windows 11 (64-bit)
- **RAM**: 8 GB minimum (16 GB recommended for 60s+ videos)
- **Disk Space**: ~1.5 GB free (for Remotion headless Chromium, Three.js, offline fonts, and Python DSP libs)
- **Software Prerequisites**:
  - **Python 3.9 – 3.13** from [python.org/downloads/windows](https://www.python.org/downloads/windows/) — **IMPORTANT**: Check **"Add Python to PATH"** during installation!
  - **Node.js 18+ LTS or 20+ LTS** from [nodejs.org](https://nodejs.org/)
  - *FFmpeg is NOT required separately* — `setup_env.py` automatically bundles Windows `ffmpeg.exe` and `ffprobe.exe` via `ffmpeg-static` and `ffprobe-static`.

---

## Step-by-Step Setup (One-Time, Requires Internet)

1. **Extract the ZIP** to a clean folder (e.g., `C:\Users\YourName\kinetic-typography-pmv-creator` or `.agents\skills\kinetic-typography-pmv-creator`).
2. **Open PowerShell or Command Prompt (cmd)** and navigate to the extracted folder:
   ```cmd
   cd "C:\Users\YourName\kinetic-typography-pmv-creator"
   ```
3. **Run the one-command installer**:
   ```cmd
   python scripts\setup_env.py
   ```
   This creates `.venv\`, installs `numpy`, `scipy`, and `Pillow`, installs Remotion + Three.js + local fonts + Windows FFmpeg binaries, and runs a full self-check.
4. **Verify readiness**:
   ```cmd
   .venv\Scripts\python.exe scripts\check_dependencies.py
   ```
   You should see `STATUS: READY TO RENDER!`.

## Optional Upgrade: AI Neural Subject Cutout (`rembg`)
For automatic AI background removal on complex backgrounds (optional):
```cmd
.venv\Scripts\pip.exe install rembg onnxruntime
```

## Offline Operation
Once setup finishes and Remotion has cached its Chromium headless shell on the first run, the entire PMV creation pipeline operates **100% offline**.

## Troubleshooting Windows
- **Spaces in Paths**: Always wrap paths containing spaces in double quotes `"C:\My Music\song video.mp4"`. The orchestrator handles spaces natively.
- **PowerShell Execution Policy**: If using `.bat`, run `scripts\run_windows.bat` directly in Command Prompt or `.\scripts\run_windows.bat` in PowerShell.
- **Windows Defender / Antivirus**: The first time Remotion downloads its headless Chrome shell, allow `chrome-headless-shell.exe` if prompted.
- **GPU / WebGL Driver Issues**: On older integrated GPUs or Remote Desktop sessions, pass `--gl swiftshader` (software WebGL) or `--no-webgl` (CSS 3D fallback).
