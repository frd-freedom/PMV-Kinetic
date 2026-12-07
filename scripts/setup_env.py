#!/usr/bin/env python3
"""Cross-platform one-command environment installer (Windows 10/11 & macOS).

1. Creates a local `.venv` inside the skill folder (if needed) and installs Python DSP/imaging packages.
2. Installs Node.js Remotion + Three.js + bundled offline fonts + ffmpeg-static/ffprobe-static.
3. Verifies readiness via `check_dependencies.py`.
"""

from __future__ import annotations

import platform
import shutil
import subprocess
import sys
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parents[1]
VENV_DIR = SKILL_ROOT / ".venv"
PY_REQS = SKILL_ROOT / "engine" / "python" / "requirements.txt"
REMOTION_DIR = SKILL_ROOT / "engine" / "remotion"


def _venv_python() -> Path:
    if platform.system().lower() == "windows":
        return VENV_DIR / "Scripts" / "python.exe"
    return VENV_DIR / "bin" / "python"


def _run(cmd: list[str], cwd: Path | None = None) -> None:
    print(f"> {' '.join(cmd)}")
    res = subprocess.run(cmd, cwd=str(cwd) if cwd else None)
    if res.returncode != 0:
        raise RuntimeError(f"Command failed with exit code {res.returncode}: {' '.join(cmd)}")


def main() -> int:
    print("=== Kinetic Typography PMV Creator — Environment Setup ===")

    if sys.version_info < (3, 9):
        print(f"ERROR: Python 3.9+ required, found {sys.version.split()[0]}.")
        return 1

    npm_bin = shutil.which("npm")
    node_bin = shutil.which("node")
    if not node_bin or not npm_bin:
        print("ERROR: Node.js 18+ and npm are required. Install from https://nodejs.org/ and re-run setup.")
        return 1

    # 1. Python virtual environment + dependencies
    py_exe = _venv_python()
    if not py_exe.is_file():
        print(f"[1/3] Creating local Python virtual environment at {VENV_DIR}...")
        _run([sys.executable, "-m", "venv", str(VENV_DIR)])
    else:
        print(f"[1/3] Reusing existing virtual environment at {VENV_DIR}...")

    print("[2/3] Installing Python DSP & photo processing packages...")
    _run([str(py_exe), "-m", "pip", "install", "--upgrade", "pip"])
    _run([str(py_exe), "-m", "pip", "install", "-r", str(PY_REQS)])

    # 2. Node.js Remotion + Three.js + offline fonts + ffmpeg-static
    print("[3/4] Installing Remotion 3D Engine, Three.js, offline fonts, and FFmpeg binaries...")
    _run([npm_bin, "install"], cwd=REMOTION_DIR)

    # 3. Pre-download Remotion Chromium Headless Shell for 100% offline rendering later
    remotion_bin = REMOTION_DIR / "node_modules" / ".bin" / (
        "remotion.cmd" if platform.system().lower() == "windows" else "remotion"
    )
    if remotion_bin.is_file():
        print("[4/4] Caching Remotion Chromium headless shell for offline rendering...")
        try:
            _run([str(remotion_bin), "browser", "ensure"], cwd=REMOTION_DIR)
        except Exception as exc:
            print(f"WARNING: Could not pre-cache headless browser ({exc}). Will retry on first render.")

    # 3. Verify
    print("\nRunning post-install verification...")
    _run([str(py_exe), str(SKILL_ROOT / "scripts" / "check_dependencies.py")])
    print("\nSetup complete! You can now run:")
    if platform.system().lower() == "windows":
        print('  scripts\\run_windows.bat --video "song.mp4" --photos "photos_folder" --output "final_pmv.mp4"')
    else:
        print('  bash scripts/run_macos.sh --video "song.mp4" --photos "photos_folder" --output "final_pmv.mp4"')
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(f"\nSETUP FAILED: {exc}")
        sys.exit(1)
