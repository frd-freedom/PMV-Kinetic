"""Cross-platform portable FFmpeg & FFprobe binary resolver.

Search priority (Windows 10/11 & macOS x64/arm64):
1. Environment variables FFMPEG_PATH / FFPROBE_PATH
2. System PATH (shutil.which)
3. Skill-local Node engine binaries (ffmpeg-static / ffprobe-static / @remotion/compositor-*)
4. Optional Python imageio-ffmpeg fallback
"""

from __future__ import annotations

import os
import platform
import shutil
import subprocess
from pathlib import Path
from typing import Optional, Tuple


SKILL_ROOT = Path(__file__).resolve().parents[2]
REMOTION_NODE_MODULES = SKILL_ROOT / "engine" / "remotion" / "node_modules"


def _exe(name: str) -> str:
    return f"{name}.exe" if platform.system().lower() == "windows" else name


def _is_runnable(binary: Path) -> bool:
    if not binary.is_file():
        return False
    if platform.system().lower() != "windows" and not os.access(binary, os.X_OK):
        try:
            binary.chmod(binary.stat().st_mode | 0o111)
        except OSError:
            return False
    return True


def _resolve_via_node(pkg_name: str, prop: Optional[str] = None) -> Optional[str]:
    node = shutil.which("node")
    if not node or not REMOTION_NODE_MODULES.exists():
        return None
    expr = f"const p = require('{pkg_name}'); console.log({f'p.{prop}' if prop else 'p'});"
    try:
        out = subprocess.check_output(
            [node, "-e", expr],
            cwd=str(SKILL_ROOT / "engine" / "remotion"),
            stderr=subprocess.DEVNULL,
            timeout=5,
        ).decode("utf-8", errors="ignore").strip()
        if out and Path(out).is_file():
            return out
    except Exception:
        pass
    return None


def find_ffmpeg() -> Optional[str]:
    env_bin = os.environ.get("FFMPEG_PATH")
    if env_bin and _is_runnable(Path(env_bin)):
        return env_bin

    sys_bin = shutil.which("ffmpeg")
    if sys_bin:
        return sys_bin

    node_ffmpeg = _resolve_via_node("ffmpeg-static")
    if node_ffmpeg and _is_runnable(Path(node_ffmpeg)):
        return node_ffmpeg

    # Direct filesystem scan inside node_modules (ffmpeg-static or @remotion/compositor-*)
    candidates = [
        REMOTION_NODE_MODULES / "ffmpeg-static" / _exe("ffmpeg"),
    ]
    remotion_scope = REMOTION_NODE_MODULES / "@remotion"
    if remotion_scope.is_dir():
        for child in remotion_scope.iterdir():
            if child.name.startswith("compositor-"):
                candidates.append(child / _exe("ffmpeg"))
    for cand in candidates:
        if _is_runnable(cand):
            return str(cand)

    try:
        import imageio_ffmpeg  # type: ignore

        bin_path = imageio_ffmpeg.get_ffmpeg_exe()
        if bin_path and _is_runnable(Path(bin_path)):
            return bin_path
    except Exception:
        pass

    return None


def find_ffprobe() -> Optional[str]:
    env_bin = os.environ.get("FFPROBE_PATH")
    if env_bin and _is_runnable(Path(env_bin)):
        return env_bin

    sys_bin = shutil.which("ffprobe")
    if sys_bin:
        return sys_bin

    node_ffprobe = _resolve_via_node("ffprobe-static", "path")
    if node_ffprobe and _is_runnable(Path(node_ffprobe)):
        return node_ffprobe

    remotion_scope = REMOTION_NODE_MODULES / "@remotion"
    if remotion_scope.is_dir():
        for child in remotion_scope.iterdir():
            if child.name.startswith("compositor-"):
                cand = child / _exe("ffprobe")
                if _is_runnable(cand):
                    return str(cand)

    # Search inside ffprobe-static/bin/**
    ffprobe_dir = REMOTION_NODE_MODULES / "ffprobe-static" / "bin"
    if ffprobe_dir.is_dir():
        for match in ffprobe_dir.rglob(_exe("ffprobe")):
            if _is_runnable(match):
                return str(match)

    return None


def require_media_binaries() -> Tuple[str, str]:
    ffmpeg = find_ffmpeg()
    ffprobe = find_ffprobe()
    if not ffmpeg:
        raise RuntimeError(
            "FFmpeg binary not found. Run `python3 scripts/setup_env.py` to install "
            "bundled ffmpeg-static, or install FFmpeg system-wide."
        )
    if not ffprobe:
        raise RuntimeError(
            "FFprobe binary not found. Run `python3 scripts/setup_env.py` to install "
            "bundled ffprobe-static, or install FFmpeg/FFprobe system-wide."
        )
    return ffmpeg, ffprobe


if __name__ == "__main__":
    print("ffmpeg :", find_ffmpeg())
    print("ffprobe:", find_ffprobe())
