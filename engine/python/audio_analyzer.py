"""Module 02: Pure NumPy/SciPy DSP Audio Analysis & Beat Synchronization Engine.

Detects:
- Exact BPM (with octave-regularized autocorrelation)
- Dynamic-programming beat timestamps & downbeats (4/4 measure anchors)
- Kick hits (sub-bass 25-145 Hz spectral flux peaks)
- Snare / clap transients (mid-high 180-2600 Hz spectral flux peaks)
- Musical structure sections (intro, verse, buildup, drop, chorus, bridge, instrumental, outro)
- Per-frame 30 FPS normalized audio envelope (rms, bass, mid, high) for live waveform & VFX
"""

from __future__ import annotations

import json
import math
import wave
from pathlib import Path
from typing import Any, Dict, List, Tuple

import numpy as np
from scipy import ndimage, signal


def _load_wav_mono(wav_path: Path) -> Tuple[np.ndarray, int]:
    with wave.open(str(wav_path), "rb") as wf:
        sr = wf.getframerate()
        n_channels = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        n_frames = wf.getnframes()
        raw = wf.readframes(n_frames)

    if sampwidth != 2:
        raise ValueError(f"Expected 16-bit PCM WAV, got {sampwidth * 8}-bit.")
    samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if n_channels > 1:
        samples = samples.reshape(-1, n_channels).mean(axis=1)
    return samples, sr


def _normalize(arr: np.ndarray) -> np.ndarray:
    arr = np.asarray(arr, dtype=np.float32)
    mx = float(np.max(arr)) if arr.size else 0.0
    if mx <= 1e-8:
        return np.zeros_like(arr)
    return np.clip(arr / mx, 0.0, 1.0)


def _adaptive_peak_pick(
    env: np.ndarray,
    hop_sec: float,
    min_distance_sec: float,
    delta_std: float = 0.75,
    min_abs: float = 0.16,
) -> List[Tuple[float, float]]:
    if env.size < 5:
        return []
    win = max(5, int(round(0.35 / hop_sec)) | 1)
    local_mean = ndimage.uniform_filter1d(env, size=win, mode="nearest")
    local_std = np.sqrt(
        np.maximum(
            ndimage.uniform_filter1d((env - local_mean) ** 2, size=win, mode="nearest"),
            1e-8,
        )
    )
    thresh = np.maximum(local_mean + delta_std * local_std, min_abs)
    min_dist = max(1, int(round(min_distance_sec / hop_sec)))
    peaks, _ = signal.find_peaks(env, height=thresh, distance=min_dist, prominence=0.05)
    return [(round(float(p * hop_sec), 4), round(float(env[p]), 4)) for p in peaks]


def _estimate_bpm(onset_env: np.ndarray, hop_sec: float, min_bpm: float = 65.0, max_bpm: float = 185.0) -> float:
    n = onset_env.size
    if n < 32:
        return 120.0
    centered = onset_env - np.mean(onset_env)
    acf = signal.correlate(centered, centered, mode="full")[n - 1 :]
    if acf[0] <= 1e-8:
        return 120.0
    acf = acf / acf[0]

    min_lag = max(2, int(round((60.0 / max_bpm) / hop_sec)))
    max_lag = min(n - 2, int(round((60.0 / min_bpm) / hop_sec)))
    if max_lag <= min_lag:
        return 120.0

    lags = np.arange(min_lag, max_lag + 1)
    bpms = 60.0 / (lags * hop_sec)
    # Log-normal perceptual tempo prior centered around ~118 BPM (avoids half/double tempo confusion)
    prior = np.exp(-0.5 * ((np.log2(bpms / 118.0)) / 0.65) ** 2)

    # Combine fundamental + 2x harmonic reinforcement
    scores = np.zeros_like(bpms, dtype=np.float64)
    for idx, lag in enumerate(lags):
        s = max(0.0, float(acf[lag]))
        if lag * 2 < len(acf):
            s += 0.35 * max(0.0, float(acf[lag * 2]))
        if lag // 2 >= 2:
            s += 0.2 * max(0.0, float(acf[lag // 2]))
        scores[idx] = s * prior[idx]

    best_idx = int(np.argmax(scores))
    best_lag = float(lags[best_idx])

    # Parabolic interpolation around peak lag for sub-frame BPM precision
    if 0 < best_idx < len(scores) - 1:
        y0, y1, y2 = scores[best_idx - 1], scores[best_idx], scores[best_idx + 1]
        denom = (y0 - 2 * y1 + y2)
        if abs(denom) > 1e-9:
            delta = 0.5 * (y0 - y2) / denom
            if abs(delta) <= 1.0:
                best_lag += delta

    bpm = 60.0 / (best_lag * hop_sec)
    # Keep BPM within natural perceptual window
    while bpm < 72.0:
        bpm *= 2.0
    while bpm > 175.0:
        bpm /= 2.0
    return round(float(bpm), 2)


def _track_beats_dp(onset_env: np.ndarray, hop_sec: float, bpm: float, duration_sec: float) -> List[float]:
    """Ellis (2007) dynamic programming beat tracker snapped to acoustic onsets."""
    n = onset_env.size
    period = (60.0 / bpm) / hop_sec
    if n < 10 or period < 2.0:
        step = 60.0 / max(bpm, 60.0)
        return [round(t, 4) for t in np.arange(0.0, duration_sec, step)]

    # Smooth onset slightly for local beat alignment
    local_score = ndimage.gaussian_filter1d(onset_env, sigma=max(0.8, period * 0.04))
    local_score = _normalize(local_score)

    cum_score = np.zeros(n, dtype=np.float64)
    backlink = np.full(n, -1, dtype=np.int32)
    tightness = 120.0

    min_step = max(1, int(round(period * 0.5)))
    max_step = max(min_step + 1, int(round(period * 1.8)))

    for t in range(n):
        start_prev = max(0, t - max_step)
        end_prev = t - min_step
        if end_prev < start_prev:
            cum_score[t] = local_score[t]
            continue
        prev_idxs = np.arange(start_prev, end_prev + 1)
        dt = t - prev_idxs
        transition_penalty = -tightness * (np.log(dt / period) ** 2)
        cand_scores = cum_score[prev_idxs] + transition_penalty
        best_rel = int(np.argmax(cand_scores))
        best_prev = int(prev_idxs[best_rel])
        if cand_scores[best_rel] > 0:
            cum_score[t] = local_score[t] + cand_scores[best_rel]
            backlink[t] = best_prev
        else:
            cum_score[t] = local_score[t]

    # Backtrack from strongest end beat
    tail_start = max(0, n - int(round(period * 1.5)))
    curr = tail_start + int(np.argmax(cum_score[tail_start:]))
    beat_frames: List[int] = []
    while curr >= 0:
        beat_frames.append(curr)
        curr = int(backlink[curr])
    beat_frames.reverse()

    # Fill leading/trailing beats cleanly up to duration boundaries
    beat_times = [round(f * hop_sec, 4) for f in beat_frames]
    sec_per_beat = 60.0 / bpm
    while beat_times and beat_times[0] > sec_per_beat * 1.15:
        beat_times.insert(0, round(beat_times[0] - sec_per_beat, 4))
    while beat_times and beat_times[-1] + sec_per_beat < duration_sec - 0.08:
        beat_times.append(round(beat_times[-1] + sec_per_beat, 4))

    beat_times = [t for t in beat_times if 0.0 <= t < duration_sec]
    return beat_times


def _detect_downbeats(beats: List[float], kick_env: np.ndarray, hop_sec: float) -> List[float]:
    if len(beats) < 4:
        return beats[:]
    best_phase = 0
    best_score = -1.0
    for phase in range(4):
        idxs = [min(len(kick_env) - 1, max(0, int(round(b / hop_sec)))) for b in beats[phase::4]]
        score = float(np.mean(kick_env[idxs])) if idxs else 0.0
        if score > best_score:
            best_score = score
            best_phase = phase
    return beats[best_phase::4]


def _segment_structure(
    rms_sec: np.ndarray,
    bass_sec: np.ndarray,
    time_axis: np.ndarray,
    beats: List[float],
    downbeats: List[float],
    duration_sec: float,
) -> List[Dict[str, Any]]:
    """Segment audio into musical sections: intro, verse, buildup, drop, chorus, bridge, instrumental, outro."""
    if duration_sec < 4.0:
        return [
            {
                "label": "chorus",
                "start": 0.0,
                "end": round(duration_sec, 4),
                "energy": round(float(np.mean(rms_sec)), 3),
                "intensity": "high",
            }
        ]

    # Smooth energy curves over ~1.2s window
    dt = float(time_axis[1] - time_axis[0]) if len(time_axis) > 1 else 0.023
    smooth_win = max(5, int(round(1.2 / dt)))
    smooth_rms = ndimage.gaussian_filter1d(rms_sec, sigma=smooth_win / 2.5)
    smooth_bass = ndimage.gaussian_filter1d(bass_sec, sigma=smooth_win / 2.5)
    energy_slope = np.gradient(smooth_rms, dt)

    # Candidate structural boundaries snapped to downbeats (every 1 or 2 bars)
    anchors = [0.0]
    min_seg = max(2.2, min(4.2, duration_sec / 6.0))
    for db in downbeats:
        if db - anchors[-1] >= min_seg and duration_sec - db >= 1.6:
            anchors.append(round(db, 4))
    if not anchors or duration_sec - anchors[-1] >= 0.35:
        anchors.append(round(duration_sec, 4))
    else:
        anchors[-1] = round(duration_sec, 4)

    # Compute per-segment stats
    seg_stats: List[Dict[str, Any]] = []
    global_mean = float(np.mean(smooth_rms))
    global_p75 = float(np.percentile(smooth_rms, 72))
    global_p35 = float(np.percentile(smooth_rms, 35))

    for i in range(len(anchors) - 1):
        s, e = anchors[i], anchors[i + 1]
        mask = (time_axis >= s) & (time_axis < e)
        if not np.any(mask):
            seg_e = global_mean
            seg_b = 0.5
            seg_slope = 0.0
        else:
            seg_e = float(np.mean(smooth_rms[mask]))
            seg_b = float(np.mean(smooth_bass[mask]))
            seg_slope = float(np.mean(energy_slope[mask]))
        seg_stats.append(
            {
                "start": round(s, 4),
                "end": round(e, 4),
                "energy": round(seg_e, 4),
                "bass": round(seg_b, 4),
                "slope": round(seg_slope, 4),
            }
        )

    # Label each segment musically
    n_seg = len(seg_stats)
    drop_assigned = False
    sections: List[Dict[str, Any]] = []
    for i, st in enumerate(seg_stats):
        e = st["energy"]
        b = st["bass"]
        slope = st["slope"]
        prev_e = seg_stats[i - 1]["energy"] if i > 0 else e
        next_e = seg_stats[i + 1]["energy"] if i < n_seg - 1 else e

        if i == 0 and n_seg >= 3 and (e < global_p75 or next_e > e * 1.12):
            label = "intro"
        elif i == n_seg - 1 and n_seg >= 3 and (e < global_p75 or prev_e > e * 1.08 or (st["end"] - st["start"]) <= 4.5):
            label = "outro"
        elif (next_e - e) > 0.11 and slope > 0.015 and i < n_seg - 1:
            label = "buildup"
        elif (e - prev_e) > 0.10 and e >= global_p75 and not drop_assigned:
            label = "drop"
            drop_assigned = True
        elif e >= global_p75 and b >= 0.42:
            label = "drop" if (i > 0 and sections and sections[-1]["label"] == "buildup") else "chorus"
        elif e <= global_p35 and i > 0 and i < n_seg - 1:
            label = "bridge" if b < 0.35 else "instrumental"
        else:
            label = "verse"

        intensity = "high" if e >= global_p75 else ("low" if e <= global_p35 else "medium")
        sections.append(
            {
                "label": label,
                "start": st["start"],
                "end": st["end"],
                "energy": round(e, 3),
                "bass": round(b, 3),
                "intensity": intensity,
            }
        )

    return sections


def analyze_audio(
    wav_path: Path,
    duration_sec: float,
    fps: int = 30,
    config: Dict[str, Any] | None = None,
) -> Dict[str, Any]:
    cfg = config or {}
    fft_size = int(cfg.get("fftSize", 2048))
    hop_length = int(cfg.get("hopLength", 512))
    min_bpm = float(cfg.get("minBpm", 65.0))
    max_bpm = float(cfg.get("maxBpm", 185.0))
    kick_hz = cfg.get("kickFreqHz", [25, 145])
    snare_hz = cfg.get("snareFreqHz", [180, 2600])
    high_hz = cfg.get("highFreqHz", [2600, 9000])

    samples, sr = _load_wav_mono(Path(wav_path))
    hop_sec = hop_length / float(sr)

    freqs, times, zxx = signal.stft(
        samples,
        fs=sr,
        window="hann",
        nperseg=fft_size,
        noverlap=fft_size - hop_length,
        boundary="zeros",
        padded=True,
    )
    mag = np.abs(zxx).astype(np.float32)
    log_mag = np.log1p(10.0 * mag)

    # Frequency band masks
    kick_mask = (freqs >= kick_hz[0]) & (freqs <= kick_hz[1])
    snare_mask = (freqs >= snare_hz[0]) & (freqs <= snare_hz[1])
    high_mask = (freqs >= high_hz[0]) & (freqs <= high_hz[1])

    # Positive half-wave spectral flux per band
    diff_mag = np.maximum(0.0, np.diff(log_mag, axis=1, prepend=log_mag[:, :1]))
    kick_flux = _normalize(np.mean(diff_mag[kick_mask], axis=0))
    snare_flux = _normalize(np.mean(diff_mag[snare_mask], axis=0))
    full_flux = _normalize(0.45 * kick_flux + 0.40 * snare_flux + 0.15 * _normalize(np.mean(diff_mag[high_mask], axis=0)))

    # Band RMS energies
    rms_env = _normalize(np.sqrt(np.mean(mag ** 2, axis=0)))
    bass_env = _normalize(np.sqrt(np.mean(mag[kick_mask] ** 2, axis=0)))
    mid_env = _normalize(np.sqrt(np.mean(mag[snare_mask] ** 2, axis=0)))
    high_env = _normalize(np.sqrt(np.mean(mag[high_mask] ** 2, axis=0)))

    bpm = _estimate_bpm(full_flux, hop_sec, min_bpm=min_bpm, max_bpm=max_bpm)
    beats = _track_beats_dp(full_flux, hop_sec, bpm, duration_sec)
    downbeats = _detect_downbeats(beats, kick_flux, hop_sec)

    kicks = _adaptive_peak_pick(kick_flux, hop_sec, min_distance_sec=max(0.20, 30.0 / bpm), delta_std=0.85, min_abs=0.22)
    snares = _adaptive_peak_pick(snare_flux, hop_sec, min_distance_sec=max(0.20, 30.0 / bpm), delta_std=0.90, min_abs=0.20)
    onsets = _adaptive_peak_pick(full_flux, hop_sec, min_distance_sec=0.14, delta_std=0.70, min_abs=0.18)

    sections = _segment_structure(rms_env, bass_env, times, beats, downbeats, duration_sec)

    # Resample per-frame 30 FPS envelope for live waveform & beat-reactive visuals
    total_frames = max(1, int(round(duration_sec * fps)))
    frame_times = np.arange(total_frames, dtype=np.float32) / float(fps)
    frame_rms = np.interp(frame_times, times, rms_env)
    frame_bass = np.interp(frame_times, times, bass_env)
    frame_mid = np.interp(frame_times, times, mid_env)
    frame_high = np.interp(frame_times, times, high_env)

    # Audio character summary for autonomous Creative Director
    avg_energy = float(np.mean(rms_env))
    dynamic_range = float(np.percentile(rms_env, 95) - np.percentile(rms_env, 15))
    bass_ratio = float(np.mean(bass_env) / (np.mean(mid_env) + 1e-5))

    return {
        "durationSec": round(duration_sec, 4),
        "fps": fps,
        "totalFrames": total_frames,
        "bpm": bpm,
        "beats": beats,
        "downbeats": downbeats,
        "kicks": [t for t, _ in kicks],
        "kickStrengths": [s for _, s in kicks],
        "snares": [t for t, _ in snares],
        "onsets": [t for t, _ in onsets],
        "sections": sections,
        "summary": {
            "avgEnergy": round(avg_energy, 4),
            "dynamicRange": round(dynamic_range, 4),
            "bassRatio": round(bass_ratio, 4),
            "tempoClass": "slow" if bpm < 96 else ("fast" if bpm >= 126 else "medium"),
            "beatCount": len(beats),
            "kickCount": len(kicks),
            "snareCount": len(snares),
        },
        "frameEnvelope": {
            "rms": [round(float(v), 3) for v in frame_rms],
            "bass": [round(float(v), 3) for v in frame_bass],
            "mid": [round(float(v), 3) for v in frame_mid],
            "high": [round(float(v), 3) for v in frame_high],
        },
    }


if __name__ == "__main__":
    import sys

    if len(sys.argv) < 3:
        print("Usage: python3 audio_analyzer.py <analysis_mono.wav> <duration_sec>")
        sys.exit(1)
    out = analyze_audio(Path(sys.argv[1]), float(sys.argv[2]))
    out_summary = {k: v for k, v in out.items() if k != "frameEnvelope"}
    out_summary["frameEnvelopeFrames"] = len(out["frameEnvelope"]["rms"])
    print(json.dumps(out_summary, indent=2))
