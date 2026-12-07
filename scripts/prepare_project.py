#!/usr/bin/env python3
"""Stage 1 — Project Preparation for Autonomous AI Creative Direction.

Extracts original audio, analyzes beats/BPM/structure/30fps envelope, processes photos,
creates `photos_contact_sheet.jpg` for visual inspection, and attempts local Whisper
lyric transcription (if installed). Outputs `project_context.json` inside the job dir.
"""

from __future__ import annotations

import argparse
import json
import sys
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
from lyric_transcriber import load_or_transcribe_lyrics  # noqa: E402
from photo_processor import process_photos  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="Prepare audio, beats, photos & lyrics for AI Creative Direction")
    parser.add_argument("--video", required=True, help="Path to input song video")
    parser.add_argument("--photos", required=True, nargs="+", help="Path(s) to photo folder(s) or image files")
    parser.add_argument("--lyrics", default=None, help="Optional pre-existing timestamped lyrics JSON")
    parser.add_argument("--title", default=None, help="Optional track title override")
    parser.add_argument("--artist", default=None, help="Optional artist override")
    parser.add_argument("--job-id", default=None, help="Optional custom job folder ID")
    args = parser.parse_args()

    with open(DEFAULT_CONFIG_PATH, "r", encoding="utf-8") as f:
        cfg: Dict[str, Any] = json.load(f)

    job_id = args.job_id or f"_job_{uuid.uuid4().hex[:10]}"
    if not job_id.startswith("_job_"):
        job_id = f"_job_{job_id}"
    staging_dir = REMOTION_ENGINE / "public" / job_id
    staging_dir.mkdir(parents=True, exist_ok=True)

    print(f"[prepare 1/4] Extracting original audio into {staging_dir.name}...")
    audio_info = extract_original_audio(
        video_path=Path(args.video).resolve(),
        work_dir=staging_dir,
        sample_rate=int(cfg["audioAnalysis"]["sampleRate"]),
        audio_bitrate=str(cfg["video"]["audioBitrate"]),
        title_override=args.title,
        artist_override=args.artist,
    )

    print("[prepare 2/4] Analyzing BPM, beats, kicks, snares, sections & 30fps envelope...")
    audio_analysis = analyze_audio(
        wav_path=Path(audio_info["analysisWav"]),
        duration_sec=float(audio_info["durationSec"]),
        fps=int(cfg["video"]["fps"]),
        config=cfg["audioAnalysis"],
    )

    print("[prepare 3/4] Analyzing photos, subject focal points, palettes & contact sheet...")
    photos = process_photos(
        photo_inputs=[Path(p).resolve() for p in args.photos],
        staging_dir=staging_dir,
    )

    print("[prepare 4/4] Checking timestamped lyrics (provided or local Whisper)...")
    lyric_info = load_or_transcribe_lyrics(
        audio_path=Path(audio_info["audioM4a"]),
        duration_sec=float(audio_info["durationSec"]),
        lyrics_path=Path(args.lyrics).resolve() if args.lyrics else None,
    )

    # Save full context (with envelope) AND compact AI-readable summary (without huge 30fps arrays)
    context_full = {
        "jobId": job_id,
        "stagingDir": str(staging_dir),
        "audioInfo": audio_info,
        "audioAnalysis": audio_analysis,
        "photos": photos,
        "lyrics": lyric_info,
        "contactSheet": str(staging_dir / "photos_contact_sheet.jpg"),
    }
    with open(staging_dir / "project_context.json", "w", encoding="utf-8") as f:
        json.dump(context_full, f, indent=2)

    compact = {
        "jobId": job_id,
        "stagingDir": str(staging_dir),
        "sourceVideo": audio_info["sourceVideo"],
        "audioM4a": audio_info["audioM4a"],
        "contactSheet": str(staging_dir / "photos_contact_sheet.jpg"),
        "trackTitle": audio_info["trackTitle"],
        "trackArtist": audio_info["trackArtist"],
        "durationSec": audio_info["durationSec"],
        "bpm": audio_analysis["bpm"],
        "tempoClass": audio_analysis["summary"]["tempoClass"],
        "beats": audio_analysis["beats"],
        "downbeats": audio_analysis["downbeats"],
        "sections": audio_analysis["sections"],
        "photoCount": len(photos),
        "photos": [
            {
                "id": p["id"],
                "sourceName": p["sourceName"],
                "orientation": p["orientation"],
                "focusX": p["focusX"],
                "focusY": p["focusY"],
                "hasCutout": p["hasCutout"],
                "dominantColors": p["dominantColors"],
                "qualityScore": p["qualityScore"],
            }
            for p in photos
        ],
        "lyricsSource": lyric_info["source"],
        "lyricLineCount": len(lyric_info["lines"]),
    }
    with open(staging_dir / "creative_brief.json", "w", encoding="utf-8") as f:
        json.dump(compact, f, indent=2)

    # Also export typed `project_data.json` directly into the Remotion SDK generated folder
    # so the AI Creative Director can author 100% bespoke TypeScript code in BespokePMV.tsx!
    fps = int(cfg["video"]["fps"])
    width = int(cfg["video"]["width"])
    height = int(cfg["video"]["height"])
    total_frames = max(30, int(round(float(audio_info["durationSec"]) * fps)))
    generated_dir = REMOTION_ENGINE / "src" / "generated"
    generated_dir.mkdir(parents=True, exist_ok=True)
    project_data_path = generated_dir / "project_data.json"
    project_data = {
        "jobId": job_id,
        "trackTitle": audio_info["trackTitle"],
        "trackArtist": audio_info["trackArtist"],
        "durationSec": round(float(audio_info["durationSec"]), 3),
        "fps": fps,
        "width": width,
        "height": height,
        "totalFrames": total_frames,
        "bpm": audio_analysis["bpm"],
        "audioAsset": Path(audio_info["audioM4a"]).name,
        "beats": audio_analysis["beats"],
        "downbeats": audio_analysis["downbeats"],
        "kicks": audio_analysis["kicks"],
        "snares": audio_analysis["snares"],
        "sections": audio_analysis["sections"],
        "frameEnvelope": audio_analysis["frameEnvelope"],
        "photos": photos,
    }
    with open(project_data_path, "w", encoding="utf-8") as f:
        json.dump(project_data, f)

    print("\n=== PROJECT PREPARED FOR BESPOKE CODE CREATIVE DIRECTION (v5.0) ===")
    print(f"Job Directory  : {staging_dir}")
    print(f"Creative Brief : {staging_dir / 'creative_brief.json'}")
    print(f"Typed SDK Data : {project_data_path}")
    print(f"Contact Sheet  : {staging_dir / 'photos_contact_sheet.jpg'}")
    print(f"Audio M4A      : {audio_info['audioM4a']}")
    print(f"Duration / BPM : {audio_info['durationSec']:.2f}s ({total_frames} frames @ {fps}fps) @ {audio_analysis['bpm']:.1f} BPM")
    print(f"Photos Ready   : {len(photos)} ({sum(1 for p in photos if p['hasCutout'])} cutouts)")
    print(f"Lyrics Status  : {lyric_info['source']} ({len(lyric_info['lines'])} lines)")
    print(
        "\nNEXT STEP FOR AI MOTION GRAPHICS DIRECTOR (ZERO-TEMPLATE CODE STUDIO):\n"
        "  1. Listen to the input video or extracted audio using `read_file` to transcribe the REAL word-by-word timestamped lyrics & feel the mood.\n"
        "  2. View `photos_contact_sheet.jpg` using `read_file` to inspect subjects, faces, and colors.\n"
        "  3. Author 100% original per-song React/TSX/SVG/CSS-3D/Three.js code in `engine/remotion/src/compositions/BespokePMV.tsx` using `src/sdk` primitives.\n"
        "  4. Run `python3 scripts/render_bespoke.py --output <out.mp4>` and visually inspect `<out>.qc_sheet.jpg`."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
