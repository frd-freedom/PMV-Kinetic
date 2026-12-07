# Module 02 — Audio Analysis & Beat Synchronization

**Implementation**: `engine/python/audio_analyzer.py`

## DSP Pipeline (Cross-Platform `numpy` + `scipy`)
1. **STFT Spectrogram**: Hann-windowed STFT (`n_fft=2048`, `hop_length=512`, `sr=22050` -> ~23.2 ms time resolution).
2. **Multi-Band Spectral Flux**:
   - **Kick Band (`25–145 Hz`)**: Half-wave rectified positive spectral flux + adaptive local-median peak picking -> `kicks[]` timestamps.
   - **Snare / Transient Band (`180–2600 Hz`)**: High-frequency percussive flux -> `snares[]` timestamps.
   - **Full-Band Onset Strength Envelope**: Combined weighted flux for tempo & beat tracking.
3. **BPM & Dynamic-Programming Beat Grid**:
   - Tempo estimation via lag-weighted autocorrelation across `65–185 BPM` (with harmonic octave-error regularization favoring natural musical pulse `85–155 BPM`).
   - Dynamic-programming beat tracking aligns exact beat timestamps (`beats[]`) to true acoustic transients rather than rigid math grids.
   - Downbeat estimation (`downbeats[]`) identifies the strongest 4/4 measure start via kick+flux phase scoring.
4. **Musical Structure Segmentation**:
   - Smoothed RMS energy curve + energy derivative slope + bass-to-mid ratio segment the track into labeled sections: `intro`, `verse`, `buildup`, `drop`, `chorus`, `bridge`, `instrumental`, and `outro`.
   - Detects positive energy ramps preceding peaks as `buildup`, sharp energy jumps as `drop`, and trailing decay as `outro`.
5. **Per-Frame 30 FPS Audio Envelope**:
   - Computes exact per-frame (`frame = 0..totalFrames-1`) normalized `rms`, `bass`, `mid`, `high` arrays embedded into the storyboard JSON so Remotion renders **100% real-time audio-reactive waveforms and 3D camera punches** offline.

## Timing Contract
Every scene boundary, transition anchor, camera punch, and typography reveal MUST snap to real detected beat/downbeat/snare/kick timestamps — never arbitrary uniform intervals.
