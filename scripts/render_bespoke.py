#!/usr/bin/env python3
"""Stage 2 (v5.0 Zero-Template Code Studio) — Typecheck, Render & Verify BespokePMV.tsx.

Runs:
  1. `tsc --noEmit` (fast compile check on the AI's bespoke React/TSX code)
  2. `node scripts/render_pmv.mjs --composition BespokePMV --output <out.mp4>`
  3. Automated Quality Control (resolution, FPS, H.264/AAC, sync, audio volume, zero black frames, motion variance)
  4. Generates a 16-frame 4x4 visual inspection contact sheet `<out>.qc_sheet.jpg`
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any, Dict

from PIL import Image, ImageDraw

SKILL_ROOT = Path(__file__).resolve().parents[1]
PY_ENGINE = SKILL_ROOT / "engine" / "python"
REMOTION_ENGINE = SKILL_ROOT / "engine" / "remotion"
DEFAULT_CONFIG_PATH = SKILL_ROOT / "config" / "default_config.json"
PROJECT_DATA_PATH = REMOTION_ENGINE / "src" / "generated" / "project_data.json"

sys.path.insert(0, str(PY_ENGINE))

from ffmpeg_resolver import require_media_binaries  # noqa: E402
from quality_control import run_quality_control  # noqa: E402


def _make_qc_contact_sheet(video_path: Path, duration_sec: float, out_jpg: Path) -> None:
    ffmpeg, _ = require_media_binaries()
    cols, rows = 4, 4
    count = cols * rows
    tile_w, tile_h = 270, 480
    sheet = Image.new("RGB", (cols * tile_w, rows * tile_h), (12, 12, 16))
    draw = ImageDraw.Draw(sheet)

    with tempfile.TemporaryDirectory(prefix="kt_sheet_") as tmp:
        tmp_dir = Path(tmp)
        for i in range(count):
            t = min(max(0.08, duration_sec * (i + 0.5) / count), max(0.08, duration_sec - 0.08))
            frame_jpg = tmp_dir / f"s_{i:02d}.jpg"
            subprocess.run(
                [
                    ffmpeg,
                    "-y",
                    "-ss",
                    f"{t:.3f}",
                    "-i",
                    str(video_path),
                    "-frames:v",
                    "1",
                    "-vf",
                    f"scale={tile_w}:{tile_h}",
                    "-q:v",
                    "3",
                    str(frame_jpg),
                ],
                capture_output=True,
                text=True,
            )
            r, c = divmod(i, cols)
            x, y = c * tile_w, r * tile_h
            if frame_jpg.is_file():
                im = Image.open(frame_jpg).convert("RGB")
                sheet.paste(im, (x, y))
            draw.rectangle([x + 6, y + 6, x + 94, y + 30], fill=(0, 0, 0))
            draw.text((x + 12, y + 12), f"{t:5.2f}s", fill=(255, 255, 255))

    sheet.save(out_jpg, quality=88)


def _run_typecheck() -> None:
    tsc_bin = REMOTION_ENGINE / "node_modules" / ".bin" / ("tsc.cmd" if os.name == "nt" else "tsc")
    cmd = [str(tsc_bin), "--noEmit"] if tsc_bin.is_file() else ["npx", "tsc", "--noEmit"]
    res = subprocess.run(cmd, cwd=str(REMOTION_ENGINE), capture_output=True, text=True)
    if res.returncode != 0:
        print("[render_bespoke] TypeScript check FAILED:\n", res.stdout, res.stderr, file=sys.stderr)
        raise SystemExit(1)
    print("[render_bespoke 1/4] TypeScript check passed (0 errors).")


def main() -> int:
    parser = argparse.ArgumentParser(description="Typecheck, Render & QC BespokePMV.tsx (v5.0 Zero-Template Studio)")
    parser.add_argument("--output", required=True, help="Output MP4 file path")
    parser.add_argument("--gl", default=None, help="Optional WebGL backend override (angle/swiftshader/swangle)")
    parser.add_argument("--concurrency", default="auto", help="Remotion render concurrency")
    parser.add_argument("--no-webgl", action="store_true", help="Disable WebGL canvas if system lacks GPU drivers")
    parser.add_argument("--skip-typecheck", action="store_true", help="Skip tsc --noEmit check")
    parser.add_argument("--qc-only", action="store_true", help="Skip rendering and run QC + contact sheet on existing MP4")
    parser.add_argument("--cleanup", action="store_true", help="Delete staged _job_* folder after successful render")
    args = parser.parse_args()

    if not PROJECT_DATA_PATH.is_file():
        print(f"ERROR: Missing {PROJECT_DATA_PATH}. Run scripts/prepare_project.py first.", file=sys.stderr)
        return 1

    with open(DEFAULT_CONFIG_PATH, "r", encoding="utf-8") as f:
        cfg: Dict[str, Any] = json.load(f)
    with open(PROJECT_DATA_PATH, "r", encoding="utf-8") as f:
        proj: Dict[str, Any] = json.load(f)

    if not proj.get("jobId"):
        print("ERROR: project_data.json is still an empty starter stub. Run scripts/prepare_project.py first.", file=sys.stderr)
        return 1

    out_path = Path(args.output).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)

    if not args.qc_only:
        # 1. Typecheck
        if not args.skip_typecheck:
            _run_typecheck()

        # 2. Render BespokePMV composition
        print(
            f"[render_bespoke 2/4] Rendering BespokePMV ({proj['totalFrames']} frames @ {proj['fps']}fps, "
            f"{proj['durationSec']:.2f}s) -> {out_path}"
        )
        render_cmd = [
            "node",
            str(REMOTION_ENGINE / "scripts" / "render_pmv.mjs"),
            "--composition",
            "BespokePMV",
            "--output",
            str(out_path),
            "--concurrency",
            str(args.concurrency),
        ]
        if args.gl:
            render_cmd += ["--gl", args.gl]
        if args.no_webgl:
            render_cmd.append("--no-webgl")

        res = subprocess.run(render_cmd, cwd=str(REMOTION_ENGINE))
        if res.returncode != 0:
            print(f"[render_bespoke] Render failed with exit code {res.returncode}.", file=sys.stderr)
            return res.returncode

    # 3. Automated Quality Control
    print("[render_bespoke 3/4] Running automated Quality Control...")
    qc_report = run_quality_control(
        video_path=out_path,
        storyboard={"mode": "bespoke", "audio": {"beats": proj.get("beats", [])}},
        source_audio_duration=float(proj["durationSec"]),
        qc_config=cfg.get("qualityControl", cfg.get("qc", {})),
    )
    qc_json_path = out_path.with_suffix(".qc.json")
    with open(qc_json_path, "w", encoding="utf-8") as f:
        json.dump(qc_report, f, indent=2)

    # 4. Generate visual inspection contact sheet
    sheet_path = out_path.with_suffix(".qc_sheet.jpg")
    print(f"[render_bespoke 4/4] Generating 16-frame QC visual contact sheet -> {sheet_path}")
    _make_qc_contact_sheet(out_path, float(proj["durationSec"]), sheet_path)

    print("\n=== BESPOKE PMV QC SUMMARY ===")
    for chk in qc_report["checks"]:
        mark = "PASS" if chk["passed"] else ("FAIL" if chk["critical"] else "WARN")
        print(f"  [{mark}] {chk['name']}: {chk['detail']}")
    print(f"Output MP4     : {out_path} ({qc_report.get('fileSizeBytes', 0) / (1024 * 1024):.2f} MB)")
    print(f"QC Contact     : {sheet_path}")
    print(f"QC JSON Report : {qc_json_path}")

    if args.cleanup and qc_report["passed"]:
        staging_dir = REMOTION_ENGINE / "public" / str(proj["jobId"])
        if staging_dir.is_dir():
            shutil.rmtree(staging_dir, ignore_errors=True)
            print(f"[cleanup] Removed temporary staging folder: {staging_dir}")

    return 0 if qc_report["passed"] else 2


if __name__ == "__main__":
    sys.exit(main())
