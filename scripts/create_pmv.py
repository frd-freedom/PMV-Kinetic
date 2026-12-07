#!/usr/bin/env python3
"""Master End-to-End CLI Orchestrator for Kinetic Typography PMV Creator.

Executes the full studio pipeline:
  1. Extract exact original audio from the user's song video
  2. Perform DSP BPM, beat, downbeat, kick, snare, structure & 30fps envelope analysis
  3. Analyze, orient, score, subject-frame, and segment uploaded photos
  4. Autonomous Creative Director plans a unique beat-synced 3D storyboard
  5. Render 1080x1920 30fps H.264 MP4 via Remotion + Three.js offline engine
  6. Execute Automated 12-Point Quality Control (with automatic fallback re-render on recoverable errors)
  7. Clean up temporary staging files cleanly
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import time
import uuid
from pathlib import Path
from typing import Any, Dict

SKILL_ROOT = Path(__file__).resolve().parents[1]
PY_ENGINE = SKILL_ROOT / "engine" / "python"
REMOTION_ENGINE = SKILL_ROOT / "engine" / "remotion"
DEFAULT_CONFIG_PATH = SKILL_ROOT / "config" / "default_config.json"

sys.path.insert(0, str(PY_ENGINE))

from audio_analyzer import analyze_audio  # noqa: E402
from audio_extractor import extract_original_audio  # noqa: E402
from photo_processor import process_photos  # noqa: E402
from quality_control import run_quality_control  # noqa: E402
from scene_planner import plan_storyboard  # noqa: E402


def _load_config() -> Dict[str, Any]:
    with open(DEFAULT_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def _run_remotion_render(
    storyboard_path: Path,
    output_path: Path,
    gl_backend: str | None = None,
    concurrency: str | None = None,
    no_webgl: bool = False,
) -> None:
    node_bin = shutil.which("node")
    if not node_bin:
        raise RuntimeError("Node.js not found on PATH. Install Node.js 18+ to render videos.")

    render_script = REMOTION_ENGINE / "scripts" / "render_pmv.mjs"
    cmd = [
        node_bin,
        str(render_script),
        "--storyboard",
        str(storyboard_path),
        "--output",
        str(output_path),
    ]
    if gl_backend:
        cmd.extend(["--gl", gl_backend])
    if concurrency:
        cmd.extend(["--concurrency", str(concurrency)])
    if no_webgl:
        cmd.append("--no-webgl")

    res = subprocess.run(cmd, cwd=str(REMOTION_ENGINE))
    if res.returncode != 0:
        raise RuntimeError(f"Remotion renderer exited with code {res.returncode}")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Kinetic Typography PMV Creator — Autonomous 3D Motion Graphics PMV Engine"
    )
    parser.add_argument("--video", required=True, help="Path to input song video (audio source)")
    parser.add_argument(
        "--photos",
        required=True,
        nargs="+",
        help="Path(s) to photo folder(s) or individual photo files",
    )
    parser.add_argument("--output", required=True, help="Output MP4 file path")
    parser.add_argument(
        "--style",
        default="auto",
        choices=["auto", "vector-editorial", "ui-dark-social", "collage-dreamy", "prism-airy", "kinetic-contrast"],
        help="Reference Style DNA preset (default: auto)",
    )
    parser.add_argument("--title", default=None, help="Optional song title displayed in OS UI cards")
    parser.add_argument("--artist", default=None, help="Optional artist name displayed in OS UI cards")
    parser.add_argument(
        "--lyrics",
        default=None,
        help="Optional path to user-provided timestamped lyrics JSON ([{\"time\": 1.2, \"text\": \"...\"}])",
    )
    parser.add_argument(
        "--beat-pump",
        default="off",
        choices=["off", "auto", "on"],
        help="Beat-pump / jedag-jedug intensity (default: off — smooth AE 3D movecam; use 'on' ONLY if user asks for jedag-jedug)",
    )
    parser.add_argument("--gl", default=None, help="Optional WebGL backend override (angle|swiftshader|swangle)")
    parser.add_argument("--concurrency", default="auto", help="Render concurrency (default: auto)")
    parser.add_argument("--no-webgl", action="store_true", help="Disable Three.js WebGL layer (CSS 3D only)")
    parser.add_argument("--keep-temp", action="store_true", help="Preserve temp storyboard & QC report next to output")
    parser.add_argument("--dry-run", action="store_true", help="Run analysis & scene planning only (skip video render)")
    args = parser.parse_args()

    t0 = time.time()
    cfg = _load_config()
    video_path = Path(args.video).resolve()
    photo_inputs = [Path(p).resolve() for p in args.photos]
    output_path = Path(args.output).resolve()
    output_path.parent.mkdir(parents=True, exist_ok=True)

    job_id = f"_job_{uuid.uuid4().hex[:10]}"
    staging_dir = REMOTION_ENGINE / "public" / job_id
    staging_dir.mkdir(parents=True, exist_ok=True)

    try:
        print("=" * 64)
        print("  KINETIC TYPOGRAPHY PMV CREATOR — STUDIO PIPELINE")
        print("=" * 64)

        # 1. Extract original audio
        print(f"\n[1/6] Extracting original audio from: {video_path.name}")
        audio_info = extract_original_audio(
            video_path=video_path,
            work_dir=staging_dir,
            sample_rate=int(cfg["audioAnalysis"]["sampleRate"]),
            audio_bitrate=str(cfg["video"]["audioBitrate"]),
            title_override=args.title,
            artist_override=args.artist,
        )
        print(
            f"      Duration: {audio_info['durationSec']:.2f}s | Track: '{audio_info['trackTitle']}' — '{audio_info['trackArtist']}'"
        )

        # 2. Audio DSP & Beat Analysis
        print("\n[2/6] Analyzing BPM, beats, downbeats, kicks, snares & musical structure...")
        audio_analysis = analyze_audio(
            wav_path=Path(audio_info["analysisWav"]),
            duration_sec=float(audio_info["durationSec"]),
            fps=int(cfg["video"]["fps"]),
            config=cfg["audioAnalysis"],
        )
        sec_labels = " -> ".join(s["label"] for s in audio_analysis["sections"])
        print(
            f"      BPM: {audio_analysis['bpm']:.1f} ({audio_analysis['summary']['tempoClass']}) | "
            f"Beats: {audio_analysis['summary']['beatCount']} | Kicks: {audio_analysis['summary']['kickCount']} | "
            f"Snares: {audio_analysis['summary']['snareCount']}"
        )
        print(f"      Structure: {sec_labels}")

        # 3. Photo Processing & Saliency Framing
        print("\n[3/6] Analyzing photos (EXIF, sharpness, subject focal point, 2.5D cutout)...")
        photos = process_photos(photo_inputs=photo_inputs, staging_dir=staging_dir)
        cutout_count = sum(1 for p in photos if p["hasCutout"])
        print(f"      Processed {len(photos)} photos ({cutout_count} clean 2.5D cutouts ready)")

        # 4. Autonomous Creative Director Scene Planning
        print("\n[4/6] Autonomous Creative Director planning beat-synced 3D storyboard...")
        storyboard = plan_storyboard(
            audio_info=audio_info,
            audio_analysis=audio_analysis,
            photos=photos,
            config=cfg,
            requested_style=args.style,
            lyrics_path=Path(args.lyrics).resolve() if args.lyrics else None,
            beat_pump_mode=args.beat_pump,
        )
        storyboard["assetPrefix"] = job_id

        storyboard_path = staging_dir / "storyboard.json"
        with open(storyboard_path, "w", encoding="utf-8") as f:
            json.dump(storyboard, f, indent=2)

        print(
            f"      Selected Style DNA: {storyboard['style']['name']} ({storyboard['style']['id']})"
        )
        print(
            f"      Planned {storyboard['meta']['sceneCount']} unique scenes across {storyboard['meta']['totalFrames']} frames @ {storyboard['meta']['fps']}fps"
        )
        for sc in storyboard["scenes"]:
            print(
                f"        - {sc['id']} [{sc['startSec']:5.2f}s–{sc['endSec']:5.2f}s] "
                f"{sc['section']:<12} | {sc['photoArchetype']:<23} | {sc['typographyStyle']:<17} | {sc['transitionIn']}"
            )

        if args.dry_run:
            dry_out = output_path.with_suffix(".storyboard.json")
            shutil.copy2(storyboard_path, dry_out)
            print(f"\n[dry-run] Storyboard saved to: {dry_out}")
            return 0

        # 5. Video Rendering (Remotion + Three.js)
        print(f"\n[5/6] Rendering 1080x1920 30fps H.264 MP4 -> {output_path.name}")
        _run_remotion_render(
            storyboard_path=storyboard_path,
            output_path=output_path,
            gl_backend=args.gl,
            concurrency=args.concurrency,
            no_webgl=args.no_webgl,
        )

        # 6. Automated Quality Control (with 1 automatic recovery retry if visual glitch occurs)
        print("\n[6/6] Running Automated 12-Point Quality Control...")
        qc = run_quality_control(
            video_path=output_path,
            storyboard=storyboard,
            source_audio_duration=float(audio_info["durationSec"]),
            qc_config=cfg["qualityControl"],
        )

        if not qc["passed"] and int(cfg["qualityControl"].get("autoFixMaxRetries", 1)) > 0:
            print(f"      QC flagged critical issues: {qc['errors']}")
            print("      Triggering automatic recovery render with software WebGL (swiftshader)...")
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
            print(f"      [{status}] {chk['name']:<32} : {chk['detail']}")

        if args.keep_temp:
            shutil.copy2(storyboard_path, output_path.with_suffix(".storyboard.json"))
            with open(output_path.with_suffix(".qc.json"), "w", encoding="utf-8") as f:
                json.dump(qc, f, indent=2)

        elapsed = time.time() - t0
        print("\n" + "=" * 64)
        if qc["passed"]:
            size_mb = output_path.stat().st_size / (1024 * 1024)
            print(f"  DONE! Rendered & QC-Verified in {elapsed:.1f}s")
            print(f"  Output : {output_path}")
            print(f"  Specs  : {qc['resolution']} @ {qc['fps']}fps | {qc['durationSec']}s | {size_mb:.2f} MB")
            print("=" * 64)
            return 0
        else:
            print(f"  QC FAILED after {elapsed:.1f}s: {qc['errors']}")
            print("=" * 64)
            return 2

    finally:
        if staging_dir.exists():
            shutil.rmtree(staging_dir, ignore_errors=True)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        print("\nAborted by user.")
        sys.exit(130)
    except Exception as exc:
        print(f"\nERROR: {exc}")
        sys.exit(1)
