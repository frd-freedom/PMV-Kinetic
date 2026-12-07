"""Module 01: Original Audio Extraction & Input Video Probing.

Extracts the exact original audio stream from the user's input song video:
- `original_audio.m4a`: High-quality AAC stream for final PMV muxing.
- `analysis_mono.wav`: 22050 Hz mono 16-bit PCM WAV for DSP beat/onset analysis.
"""

from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

from ffmpeg_resolver import require_media_binaries


SUPPORTED_VIDEO_EXTS = {".mp4", ".mov", ".mkv", ".webm", ".m4v", ".avi", ".flv", ".wmv"}


def _clean_label_from_filename(video_path: Path) -> Tuple[str, str]:
    """Derive a clean, tasteful display title & subtitle from filename (no fake lyrics)."""
    stem = video_path.stem
    stem = re.sub(r"[_]+", " ", stem)
    stem = re.sub(
        r"\b(video|no watermark|nowatermark|official|mv|lyric|lyrics|audio|hd|4k|1080p|720p)\b",
        "",
        stem,
        flags=re.IGNORECASE,
    )
    stem = re.sub(r"\s{2,}", " ", stem).strip(" -_[]()")
    if " - " in stem:
        parts = [p.strip() for p in stem.split(" - ", 1)]
        return (parts[1] or "NOW PLAYING", parts[0] or "ORIGINAL AUDIO")
    if not stem or len(stem) < 2:
        return ("NOW PLAYING", "ORIGINAL TRACK")
    return (stem[:36].strip(), "ORIGINAL AUDIO")


def probe_media(media_path: Path) -> Dict[str, Any]:
    _, ffprobe = require_media_binaries()
    cmd = [
        ffprobe,
        "-v",
        "quiet",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        str(media_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"Failed to probe media '{media_path}': {res.stderr.strip()}")
    return json.loads(res.stdout)


def extract_original_audio(
    video_path: Path,
    work_dir: Path,
    sample_rate: int = 22050,
    audio_bitrate: str = "192k",
    title_override: Optional[str] = None,
    artist_override: Optional[str] = None,
) -> Dict[str, Any]:
    video_path = Path(video_path).resolve()
    work_dir = Path(work_dir).resolve()
    work_dir.mkdir(parents=True, exist_ok=True)

    if not video_path.is_file():
        raise FileNotFoundError(f"Input song video not found: {video_path}")

    ffmpeg, _ = require_media_binaries()
    probe = probe_media(video_path)
    streams = probe.get("streams", [])
    audio_streams = [s for s in streams if s.get("codec_type") == "audio"]
    if not audio_streams:
        raise ValueError(
            f"Input video '{video_path.name}' contains no audio track. "
            "Please provide a song video with an audible audio stream."
        )

    audio_stream = audio_streams[0]
    fmt = probe.get("format", {})
    tags = {k.lower(): str(v) for k, v in (fmt.get("tags") or {}).items()}

    # Extract high-quality AAC M4A for Remotion muxing (keeps exact original audio)
    m4a_path = work_dir / "original_audio.m4a"
    aac_cmd = [
        ffmpeg,
        "-y",
        "-i",
        str(video_path),
        "-vn",
        "-map",
        "0:a:0",
        "-c:a",
        "aac",
        "-b:a",
        audio_bitrate,
        "-ar",
        "44100",
        "-ac",
        "2",
        "-movflags",
        "+faststart",
        str(m4a_path),
    ]
    r1 = subprocess.run(aac_cmd, capture_output=True, text=True)
    if r1.returncode != 0 or not m4a_path.is_file():
        raise RuntimeError(f"Audio extraction (.m4a) failed: {r1.stderr[-600:]}")

    # Extract mono 22050Hz PCM WAV for DSP beat/onset analysis
    wav_path = work_dir / "analysis_mono.wav"
    wav_cmd = [
        ffmpeg,
        "-y",
        "-i",
        str(m4a_path),
        "-vn",
        "-ac",
        "1",
        "-ar",
        str(sample_rate),
        "-c:a",
        "pcm_s16le",
        str(wav_path),
    ]
    r2 = subprocess.run(wav_cmd, capture_output=True, text=True)
    if r2.returncode != 0 or not wav_path.is_file():
        raise RuntimeError(f"Analysis WAV conversion failed: {r2.stderr[-600:]}")

    # Probe exact extracted audio duration so video locks tightly to audio end frame
    m4a_probe = probe_media(m4a_path)
    duration_sec = float(
        m4a_probe.get("format", {}).get("duration")
        or audio_stream.get("duration")
        or fmt.get("duration")
        or 0.0
    )
    if duration_sec <= 0.5:
        raise ValueError(f"Extracted audio duration is invalid ({duration_sec:.2f}s).")

    default_title, default_artist = _clean_label_from_filename(video_path)
    track_title = (title_override or tags.get("title") or default_title).strip()
    track_artist = (artist_override or tags.get("artist") or default_artist).strip()

    return {
        "sourceVideo": str(video_path),
        "audioM4a": str(m4a_path),
        "analysisWav": str(wav_path),
        "durationSec": round(duration_sec, 4),
        "sampleRate": int(audio_stream.get("sample_rate") or 44100),
        "channels": int(audio_stream.get("channels") or 2),
        "trackTitle": track_title,
        "trackArtist": track_artist,
    }


if __name__ == "__main__":
    import sys

    if len(sys.argv) < 3:
        print("Usage: python3 audio_extractor.py <video_path> <work_dir>")
        sys.exit(1)
    result = extract_original_audio(Path(sys.argv[1]), Path(sys.argv[2]))
    print(json.dumps(result, indent=2))
