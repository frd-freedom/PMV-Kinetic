# Module 10 — Automated Quality Control (QC)

**Implementation**: `engine/python/quality_control.py`

## Mandatory Pre-Delivery Checks
Every rendered video undergoes automated verification before being handed to the user:

1. **Container & Stream Integrity (`ffprobe`)**:
   - Verifies MP4 exists, non-zero size, valid `h264` video stream + `aac` audio stream.
   - Verifies exact resolution (`1080×1920`), aspect ratio (`9:16`), and constant frame rate (`30.00 fps`).
2. **Audio-Video Synchronization & Integrity**:
   - Confirms `|video_duration - source_audio_duration| <= 0.25s`.
   - Confirms audio RMS is non-silent (original audio successfully muxed without truncation).
3. **Visual Frame Inspection (`ffmpeg` frame sampling + `numpy`/`Pillow`)**:
   - Samples frames across intro, middle, transitions, drops, and final frame.
   - Flags unintended black frames (`mean_luma < 8.0` outside intentional dark beat-flips) and frozen/identical consecutive segments.
   - Verifies the final frame is cleanly rendered and not cut off prematurely.
4. **Storyboard Choreography Audit**:
   - Confirms every scene boundary aligns within `±120ms` of real audio beats/section anchors.
   - Confirms zero consecutive duplicate photo archetypes, transitions, or typography styles.
   - Confirms all typography text lengths and margins fit safely within `1080px` bounds.
5. **Auto-Recovery Loop**:
   - If a recoverable issue is flagged (e.g., WebGL blank frames or duration mismatch), logs a structured diagnostic report (`qc_report.json`) and triggers a targeted automatic re-render with adjusted parameters (e.g., forcing `swiftshader` software WebGL or re-muxing audio) before reporting final pass/fail status.
