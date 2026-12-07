#!/usr/bin/env python3
"""Cross-platform dependency checker for Kinetic Typography PMV Creator."""

from __future__ import annotations

import importlib
import json
import platform
import shutil
import subprocess
import sys
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SKILL_ROOT / "engine" / "python"))

from ffmpeg_resolver import find_ffmpeg, find_ffprobe  # noqa: E402


def _cmd_version(cmd: list[str]) -> str | None:
    try:
        out = subprocess.check_output(cmd, stderr=subprocess.STDOUT, timeout=5)
        return out.decode("utf-8", errors="ignore").strip().splitlines()[0]
    except Exception:
        return None


def main() -> int:
    report = {
        "platform": platform.platform(),
        "python": sys.version.split()[0],
        "checks": {},
        "ready": True,
    }

    py_ok = sys.version_info >= (3, 9)
    report["checks"]["python>=3.9"] = {"ok": py_ok, "detail": sys.version.split()[0]}

    for pkg in ("numpy", "scipy", "PIL"):
        try:
            mod = importlib.import_module(pkg)
            ver = getattr(mod, "__version__", "installed")
            report["checks"][f"python:{pkg}"] = {"ok": True, "detail": str(ver)}
        except Exception:
            report["checks"][f"python:{pkg}"] = {"ok": False, "detail": "missing"}
            report["ready"] = False

    # Optional AI background cutout upgrade
    try:
        importlib.import_module("rembg")
        report["checks"]["optional:rembg"] = {"ok": True, "detail": "installed (Tier-1 neural cutout enabled)"}
    except Exception:
        report["checks"]["optional:rembg"] = {
            "ok": True,
            "detail": "not installed (using built-in Tier-2 studio cutout + framed 3D fallback)",
        }

    node_bin = shutil.which("node")
    npm_bin = shutil.which("npm")
    node_ver = _cmd_version([node_bin, "-v"]) if node_bin else None
    node_major = int(node_ver.lstrip("v").split(".")[0]) if (node_ver and node_ver.startswith("v")) else 0
    node_ok = bool(node_bin and node_major >= 18)
    report["checks"]["node>=18"] = {"ok": node_ok, "detail": node_ver or "missing"}
    report["checks"]["npm"] = {"ok": bool(npm_bin), "detail": _cmd_version([npm_bin, "-v"]) if npm_bin else "missing"}
    if not node_ok or not npm_bin:
        report["ready"] = False

    nm_dir = SKILL_ROOT / "engine" / "remotion" / "node_modules" / "remotion"
    report["checks"]["remotion_engine_deps"] = {
        "ok": nm_dir.is_dir(),
        "detail": "installed" if nm_dir.is_dir() else "missing (run scripts/setup_env.py)",
    }
    if not nm_dir.is_dir():
        report["ready"] = False

    ffmpeg = find_ffmpeg()
    ffprobe = find_ffprobe()
    report["checks"]["ffmpeg"] = {"ok": bool(ffmpeg), "detail": ffmpeg or "missing"}
    report["checks"]["ffprobe"] = {"ok": bool(ffprobe), "detail": ffprobe or "missing"}
    if not ffmpeg or not ffprobe:
        report["ready"] = False

    if not py_ok:
        report["ready"] = False

    if "--json" in sys.argv:
        print(json.dumps(report, indent=2))
    else:
        print("=== Kinetic Typography PMV Creator — Dependency Check ===")
        print(f"Platform : {report['platform']}")
        for k, v in report["checks"].items():
            mark = "OK  " if v["ok"] else "MISS"
            print(f"[{mark}] {k:<24} : {v['detail']}")
        print("-" * 57)
        if report["ready"]:
            print("STATUS: READY TO RENDER!")
        else:
            print("STATUS: SETUP REQUIRED -> Run: python3 scripts/setup_env.py")

    return 0 if report["ready"] else 1


if __name__ == "__main__":
    sys.exit(main())
