# Module 01 — Video Input & Audio Extraction

**Implementation**: `engine/python/audio_extractor.py`, `engine/python/ffmpeg_resolver.py`

## Responsibilities
1. Validate the input music video file (supports `.mp4`, `.mov`, `.mkv`, `.webm`, `.m4v`, `.avi`, including paths with spaces and Unicode characters on Windows & macOS).
2. Probe video & audio streams via portable `ffprobe` (`system` -> `@remotion/compositor` -> `ffprobe-static`).
3. Confirm an audio stream exists; fail cleanly with an actionable error message if the uploaded video is silent/audio-less.
4. Extract **two artifacts** into the job temporary directory:
   - `original_audio.m4a` (AAC 192 kbps or lossless stream copy when AAC-compatible, preserving exact original audio fidelity & duration for final Remotion muxing).
   - `analysis_mono.wav` (22050 Hz, mono, 16-bit PCM WAV for precision DSP beat/onset/FFT analysis).
5. Extract clean metadata (exact audio duration in seconds, sample rate, channels, sanitized track title/artist hints parsed from video tags or filename).

## Guardrails
- **Original Audio Only**: Never substitute stock audio or modify pitch/tempo.
- **Exact Duration Lock**: Output PMV frame count is computed directly as `round(audio_duration * 30)`.
