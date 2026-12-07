#!/usr/bin/env python3
"""Stage 4 & 5 — Render Bespoke Creative Director Plan + Automated QC + Preview Sheet.

Takes a prepared `--job-dir` (from `prepare_project.py`), merges optional AI-transcribed
`--lyrics` JSON and custom `--director-plan` JSON (custom palette, custom per-scene looks,
custom lyric timing, custom movecam blueprints & transitions), renders 1080x1920 30fps MP4,
runs Automated 12-Point QC, and extracts a visual verification contact sheet.
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Any, Dict

SKILL_ROOT = Path(__file__).resolve().parents[1]
PY_ENGINE = SKILL_ROOT / "engine" / "python"
REMOTION_ENGINE = SKILL_ROOT / "engine" / "remotion"
DEFAULT_CONFIG_PATH = SKILL_ROOT / "config" / "default_config.json"

sys.path.insert(0, str(PY_ENGINE))

from ffmpeg_resolver import require_media_binaries  # noqa: E402
from lyric_transcriber import load_or_transcribe_lyrics  # noqa: E402
from quality_control import run_quality_control  # noqa: E402
from scene_planner import plan_storyboard  # noqa: E402


def _run_remotion_render(
    storyboard_path: Path,
    output_path: Path,
    gl_backend: str | None = None,
    concurrency: str | None = None,
    no_webgl: bool = False,
) -> None:
    node_bin = shutil.which("node")
    if not node_bin:
        raise RuntimeError("Node.js not found on PATH.")
    render_script = REMOTION_ENGINE / "scripts" / "render_pmv.mjs"
    cmd = [node_bin, str(render_script), "--storyboard", str(storyboard_path), "--output", str(output_path)]
    if gl_backend:
        cmd.extend(["--gl", gl_backend])
    if concurrency:
        cmd.extend(["--concurrency", str(concurrency)])
    if no_webgl:
        cmd.append("--no-webgl")
    res = subprocess.run(cmd, cwd=str(REMOTION_ENGINE))
    if res.returncode != 0:
        raise RuntimeError(f"Remotion renderer exited with code {res.returncode}")


def _extract_qc_sheet(video_path: Path, duration: float, out_jpg: Path) -> None:
    ffmpeg, _ = require_media_binaries()
    fps_val = max(0.35, min(2.0, 16.0 / max(1.0, duration)))
    subprocess.run(
        [
            ffmpeg,
            "-y",
            "-i",
            str(video_path),
            "-vf",
            f"fps={fps_val:.3f},scale=270:-2,tile=4x4",
            "-frames:v",
            "1",
            "-q:v",
            "2",
            str(out_jpg),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Render bespoke PMV from prepared job + lyrics + director plan")
    parser.add_argument("--job-dir", required=True, help="Staging job directory created by prepare_project.py")
    parser.add_argument("--output", required=True, help="Final output MP4 path")
    parser.add_argument("--lyrics", default=None, help="Path to timestamped lyrics JSON (recommended!)")
    parser.add_argument("--director-plan", default=None, help="Optional bespoke AI Creative Director plan JSON")
    parser.add_argument("--style", default="auto", help="Style DNA base (default: auto dynamic palette)")
    parser.add_argument("--beat-pump", default="off", choices=["off", "auto", "on"], help="Default: off")
    parser.add_argument("--gl", default=None, help="Optional WebGL backend override")
    parser.add_argument("--concurrency", default="auto", help="Render concurrency")
    parser.add_argument("--no-webgl", action="store_true", help="Disable Three.js WebGL layer")
    parser.add_argument("--cleanup", action="store_true", help="Remove temp job dir after QC passes")
    args = parser.parse_args()

    t0 = time.time()
    staging_dir = Path(args.job_dir).resolve()
    ctx_path = staging_dir / "project_context.json"
    if not ctx_path.is_file():
        raise FileNotFoundError(f"project_context.json not found in {staging_dir}")

    with open(DEFAULT_CONFIG_PATH, "r", encoding="utf-8") as f:
        cfg: Dict[str, Any] = json.load(f)
    with open(ctx_path, "r", encoding="utf-8") as f:
        ctx: Dict[str, Any] = json.load(f)

    audio_info = ctx["audioInfo"]
    audio_analysis = ctx["audioAnalysis"]
    photos = ctx["photos"]

    lyrics_path = Path(args.lyrics).resolve() if args.lyrics else None
    if not lyrics_path and (staging_dir / "lyrics.json").is_file():
        lyrics_path = staging_dir / "lyrics.json"

    lyric_payload = (
        load_or_transcribe_lyrics(Path(audio_info["audioM4a"]), float(audio_info["durationSec"]), lyrics_path)
        if lyrics_path
        else ctx.get("lyrics", {"source": "none", "lines": []})
    )

    director_plan: Dict[str, Any] | None = None
    if args.director_plan and Path(args.director_plan).is_file():
        with open(args.director_plan, "r", encoding="utf-8") as f:
            director_plan = json.load(f)

    storyboard = plan_storyboard(
        audio_info=audio_info,
        audio_analysis=audio_analysis,
        photos=photos,
        config=cfg,
        requested_style=args.style,
        lyrics_payload=lyric_payload,
        beat_pump_mode=args.beat_pump,
        director_plan=director_plan,
    )
    storyboard["assetPrefix"] = ctx["jobId"]

    storyboard_path = staging_dir / "storyboard.json"
    with open(storyboard_path, "w", encoding="utf-8") as f:
        json.dump(storyboard, f, indent=2)

    output_path = Path(args.output).resolve()
    output_path.parent.mkdir(parents=True, exist_ok=True)

    print(
        f"[render] Style: {storyboard['style']['name']} | "
        f"Lyric lines: {len(lyric_payload.get('lines', []))} | "
        f"Scenes: {storyboard['meta']['sceneCount']} | Beat-pump: {args.beat_pump}"
    )
    for sc in storyboard["scenes"]:
        lyric_preview = sc["copy"]["headline"][:28]
        print(
            f"  - {sc['id']} [{sc['startSec']:5.2f}s–{sc['endSec']:5.2f}s] "
            f"{sc['cameraRig']:<21} | {sc['lyricStyle']:<26} | {sc['transitionIn']:<20} | \"{lyric_preview}\""
        )

    _run_remotion_render(
        storyboard_path=storyboard_path,
        output_path=output_path,
        gl_backend=args.gl,
        concurrency=args.concurrency,
        no_webgl=args.no_webgl,
    )

    qc = run_quality_control(
        video_path=output_path,
        storyboard=storyboard,
        source_audio_duration=float(audio_info["durationSec"]),
        qc_config=cfg["qualityControl"],
    )
    if not qc["passed"] and int(cfg["qualityControl"].get("autoFixMaxRetries", 1)) > 0:
        print(f"[qc] Retrying with software WebGL (swiftshader) due to: {qc['errors']}")
        _run_remotion_render(
            storyboard_path=storyboard_path,
            output_path=output_path,
            gl_backend="swiftshader",
            concurrency=args.concurrency,
            no_webgl=args.no_webgl,
        )
        qc = run_quality_control(
            video_path=output_path,
            storyboard=storyboard,
            source_audio_duration=float(audio_info["durationSec"]),
            qc_config=cfg["qualityControl"],
        )

    for chk in qc["checks"]:
        status = "PASS" if chk["passed"] else ("FAIL" if chk["critical"] else "WARN")
        print(f"  [{status}] {chk['name']:<32} : {chk['detail']}")

    qc_sheet = output_path.with_suffix(".qc_sheet.jpg")
    _extract_qc_sheet(output_path, float(qc.get("durationSec", audio_info["durationSec"])), qc_sheet)
    print(f"[qc] Visual inspection sheet: {qc_sheet}")

    if qc["passed"] and args.cleanup and staging_dir.exists():
        shutil.rmtree(staging_dir, ignore_errors=True)

    elapsed = time.time() - t0
    if qc["passed"]:
        print(f"\nSUCCESS in {elapsed:.1f}s -> {output_path}")
        return 0
    print(f"\nQC FAILED in {elapsed:.1f}s: {qc['errors']}")
    return 2


if __name__ == "__main__":
    sys.exit(main())
