"""Real Lyric Transcription & Word-Level Timestamp Alignment Module.

Supports 3 modes:
1. User/AI-provided timestamped `lyrics.json` (normalized & word-timed automatically if only line timestamps are given).
2. Local offline transcription via `faster-whisper` or `openai-whisper` (if installed on the machine).
3. Graceful fallback returning `[]` with `source="none"` so the AI Creative Director (or CLI) knows
   to transcribe the audio directly via multimodal listening before planning scenes.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional


def _distribute_word_timestamps(
    text: str,
    start_sec: float,
    end_sec: float,
    explicit_words: Optional[List[Dict[str, Any]]] = None,
) -> List[Dict[str, Any]]:
    """Return per-word `{text, startSec, endSec, emphasis}` aligned within [start_sec, end_sec]."""
    if explicit_words:
        cleaned = []
        for w in explicit_words:
            wt = str(w.get("text") or w.get("word") or "").strip()
            if not wt:
                continue
            ws = float(w.get("startSec", w.get("start", w.get("t", start_sec))))
            we = float(w.get("endSec", w.get("end", ws + 0.25)))
            cleaned.append(
                {
                    "text": wt,
                    "startSec": round(ws, 3),
                    "endSec": round(max(ws + 0.08, we), 3),
                    "emphasis": bool(w.get("emphasis", False)),
                }
            )
        if cleaned:
            return cleaned

    tokens = [tok for tok in re.split(r"\s+", text.strip()) if tok]
    if not tokens:
        return []

    span = max(0.25, end_sec - start_sec)
    # Weight duration proportionally by syllable/character length for natural singing cadence
    weights = [max(2.0, len(re.sub(r"[^a-zA-Z0-9]", "", tok))) for tok in tokens]
    total_w = sum(weights)

    out: List[Dict[str, Any]] = []
    cursor = start_sec
    longest_idx = max(range(len(tokens)), key=lambda i: len(tokens[i]))
    for idx, (tok, w) in enumerate(zip(tokens, weights)):
        dur = span * (w / total_w)
        nxt = min(end_sec, cursor + dur)
        # Mark emotionally impactful / longest or final word for visual emphasis
        emph = (idx == longest_idx and len(tok) >= 4) or (idx == len(tokens) - 1 and len(tokens) >= 3)
        out.append(
            {
                "text": tok,
                "startSec": round(cursor, 3),
                "endSec": round(max(cursor + 0.08, nxt), 3),
                "emphasis": emph,
            }
        )
        cursor = nxt
    return out


def normalize_lyrics_payload(raw_items: List[Dict[str, Any]], duration_sec: float) -> List[Dict[str, Any]]:
    """Normalize any line-level or word-level lyrics JSON into a strict timeline of lyric phrases."""
    parsed: List[Dict[str, Any]] = []
    for item in raw_items:
        text = str(item.get("text") or item.get("line") or "").strip()
        if not text:
            continue
        start = float(item.get("startSec", item.get("start", item.get("time", 0.0))))
        end_raw = item.get("endSec", item.get("end"))
        parsed.append(
            {
                "text": text,
                "startSec": max(0.0, min(duration_sec, start)),
                "endSec": float(end_raw) if end_raw is not None else None,
                "words": item.get("words"),
                "mood": item.get("mood"),
            }
        )

    parsed.sort(key=lambda x: x["startSec"])
    normalized: List[Dict[str, Any]] = []
    for i, item in enumerate(parsed):
        s = item["startSec"]
        if item["endSec"] is not None:
            e = min(duration_sec, max(s + 0.35, float(item["endSec"])))
        elif i + 1 < len(parsed):
            e = min(duration_sec, max(s + 0.35, parsed[i + 1]["startSec"] - 0.04))
        else:
            e = min(duration_sec, s + 2.8)

        words = _distribute_word_timestamps(item["text"], s, e, explicit_words=item.get("words"))
        normalized.append(
            {
                "index": i,
                "text": item["text"],
                "startSec": round(s, 3),
                "endSec": round(e, 3),
                "words": words,
                "mood": item.get("mood") or "neutral",
            }
        )
    return normalized


def try_local_whisper_transcribe(audio_path: Path, duration_sec: float) -> Dict[str, Any]:
    """Attempt offline word-level lyric transcription using faster-whisper or openai-whisper if installed."""
    audio_path = Path(audio_path).resolve()

    # Option 1: faster-whisper (fast CPU/Apple Silicon CTranslate2)
    try:
        from faster_whisper import WhisperModel  # type: ignore

        model = WhisperModel("base", device="cpu", compute_type="int8")
        segments, info = model.transcribe(str(audio_path), word_timestamps=True, vad_filter=False)
        raw_lines = []
        for seg in segments:
            words = []
            if seg.words:
                for w in seg.words:
                    words.append({"text": w.word.strip(), "startSec": w.start, "endSec": w.end})
            if seg.text.strip():
                raw_lines.append(
                    {
                        "text": seg.text.strip(),
                        "startSec": seg.start,
                        "endSec": seg.end,
                        "words": words,
                    }
                )
        if raw_lines:
            return {
                "source": "faster-whisper",
                "language": getattr(info, "language", "unknown"),
                "lines": normalize_lyrics_payload(raw_lines, duration_sec),
            }
    except Exception:
        pass

    # Option 2: openai-whisper
    try:
        import whisper  # type: ignore

        model = whisper.load_model("base")
        res = model.transcribe(str(audio_path), word_timestamps=True)
        raw_lines = []
        for seg in res.get("segments", []):
            words = [
                {"text": str(w.get("word", "")).strip(), "startSec": w.get("start", seg["start"]), "endSec": w.get("end", seg["end"])}
                for w in seg.get("words", [])
            ]
            if str(seg.get("text", "")).strip():
                raw_lines.append(
                    {
                        "text": str(seg["text"]).strip(),
                        "startSec": seg["start"],
                        "endSec": seg["end"],
                        "words": words,
                    }
                )
        if raw_lines:
            return {
                "source": "openai-whisper",
                "language": res.get("language", "unknown"),
                "lines": normalize_lyrics_payload(raw_lines, duration_sec),
            }
    except Exception:
        pass

    return {
        "source": "none",
        "language": "unknown",
        "lines": [],
        "note": (
            "No local Whisper package installed. In an AI agent workflow, listen directly to "
            "the extracted audio/video using read_file and write timestamped lyrics to lyrics.json."
        ),
    }


def load_or_transcribe_lyrics(
    audio_path: Path,
    duration_sec: float,
    lyrics_path: Optional[Path] = None,
) -> Dict[str, Any]:
    if lyrics_path and Path(lyrics_path).is_file():
        with open(lyrics_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        raw_list = data.get("lines", data) if isinstance(data, dict) else data
        if isinstance(raw_list, list) and raw_list:
            return {
                "source": "provided",
                "language": data.get("language", "unknown") if isinstance(data, dict) else "unknown",
                "lines": normalize_lyrics_payload(raw_list, duration_sec),
            }
    return try_local_whisper_transcribe(audio_path, duration_sec)
