import { EasingPresetName } from '../types/storyboard';

/**
 * Exact Newton-Raphson Cubic Bezier solver replicating After Effects Graph Editor
 * HIGH-INFLUENCE (85%–95%) Speed Graphs — silky liquid flow, zero robotic stiffness!
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number, tRaw: number): number {
  const t = Math.max(0, Math.min(1, tRaw));
  if (t <= 0) return 0;
  if (t >= 1) return 1;

  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDerivX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  let u = t;
  for (let i = 0; i < 7; i++) {
    const err = sampleX(u) - t;
    if (Math.abs(err) < 1e-6) break;
    const d = sampleDerivX(u);
    if (Math.abs(d) < 1e-6) break;
    u -= err / d;
  }

  if (u < 0 || u > 1) {
    let lo = 0;
    let hi = 1;
    u = t;
    for (let i = 0; i < 12; i++) {
      const x = sampleX(u);
      if (Math.abs(x - t) < 1e-5) break;
      if (t > x) lo = u;
      else hi = u;
      u = 0.5 * (lo + hi);
    }
  }
  return sampleY(u);
}

/** AE 92%-influence liquid whip S-curve (explosive velocity peak, feather-soft settle). */
export function aeLiquidWhip(tRaw: number): number {
  return cubicBezier(0.92, 0.0, 0.08, 1.0, tRaw);
}

/** AE 90%-influence smooth out with long floating inertia tail (never slams abruptly!). */
export function aeLiquidOut(tRaw: number): number {
  return cubicBezier(0.10, 0.98, 0.14, 1.0, tRaw);
}

/** Never-zero carry-through glide: mixes 82% high-influence S-curve + 18% continuous drift so motion never halts dead. */
export function aeCoastGlide(tRaw: number): number {
  const t = Math.max(0, Math.min(1, tRaw));
  return 0.80 * cubicBezier(0.84, 0.0, 0.14, 1.0, t) + 0.20 * t;
}

/** Analytical damped harmonic spring with silky organic AE overshoot & follow-through. */
export function dampedSpring(
  tRaw: number,
  stiffness = 195,
  damping = 14,
  mass = 0.92
): number {
  const t = Math.max(0, Math.min(1, tRaw));
  if (t <= 0) return 0;
  if (t >= 1) return 1;

  const timeSec = t * 0.84;
  const omega0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));

  if (zeta < 1) {
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    const decay = Math.exp(-zeta * omega0 * timeSec);
    return (
      1 -
      decay *
        (Math.cos(omegaD * timeSec) +
          ((zeta * omega0) / omegaD) * Math.sin(omegaD * timeSec))
    );
  }
  const decay = Math.exp(-omega0 * timeSec);
  return 1 - decay * (1 + omega0 * timeSec);
}

/** Anticipation dip followed by fluid high-influence launch. */
export function anticipateOut(tRaw: number): number {
  const t = Math.max(0, Math.min(1, tRaw));
  if (t < 0.16) {
    const u = t / 0.16;
    return -0.065 * Math.sin(u * Math.PI);
  }
  return cubicBezier(0.10, 0.99, 0.16, 1.0, (t - 0.16) / 0.84);
}

export function evalEasing(preset: EasingPresetName, tRaw: number): number {
  switch (preset) {
    case 'aeSnappyOut':
      return aeLiquidOut(tRaw);
    case 'aeExpoOut':
      return cubicBezier(0.08, 0.99, 0.15, 1.0, tRaw);
    case 'aeWhipCurve':
      return aeLiquidWhip(tRaw);
    case 'aeSmoothDrift':
      return aeCoastGlide(tRaw);
    case 'aeAnticipateOut':
      return anticipateOut(tRaw);
    case 'aeSpringOvershoot':
      return dampedSpring(tRaw, 195, 14, 0.92);
    default:
      return aeLiquidOut(tRaw);
  }
}

export function progress(frame: number, startFrame: number, durationFrames: number): number {
  if (durationFrames <= 0) return frame >= startFrame ? 1 : 0;
  return Math.max(0, Math.min(1, (frame - startFrame) / durationFrames));
}

export function easedRange(
  frame: number,
  startFrame: number,
  durationFrames: number,
  from: number,
  to: number,
  preset: EasingPresetName = 'aeSnappyOut'
): number {
  const p = progress(frame, startFrame, durationFrames);
  return from + (to - from) * evalEasing(preset, p);
}

/**
 * Audio-Driven Graph Flow Integral ("graph mengikuti suara"):
 * Integrates the real 30 FPS vocal (`mid`) + `rms` envelope across the scene so
 * animation & camera speed organically accelerates when vocals/music swell and
 * glides in weightless slow-motion when vocals breathe — strictly monotonic (0..1), zero jitter!
 */
export function computeAudioFlow(
  rmsArr: number[],
  midArr: number[],
  startFrame: number,
  durationFrames: number,
  localFrame: number
): { flow: number; vocalEnergy: number } {
  const dur = Math.max(1, durationFrames);
  const clampedLocal = Math.max(0, Math.min(dur, localFrame));

  let totalWeight = 0;
  let cumWeight = 0;
  let currVocal = 0.35;

  for (let i = 0; i <= dur; i++) {
    const gIdx = Math.max(0, Math.min(rmsArr.length - 1, startFrame + i));
    const rms = rmsArr[gIdx] ?? 0.3;
    const mid = midArr[gIdx] ?? 0.3;
    // Base flow floor 0.38 keeps motion silky even during quiet pauses; swells up to 1.65 on vocal peaks!
    const w = 0.38 + 0.72 * mid + 0.55 * rms;
    if (i <= clampedLocal) {
      cumWeight += w;
      if (i === clampedLocal) currVocal = 0.55 * mid + 0.45 * rms;
    }
    totalWeight += w;
  }

  const rawFlow = totalWeight > 1e-5 ? cumWeight / totalWeight : clampedLocal / dur;
  // Blend 70% real audio-integrated flow + 30% clean time so timing stays rock-solid while breathing with the voice
  const linearT = clampedLocal / dur;
  const flow = Math.max(0, Math.min(1, 0.70 * rawFlow + 0.30 * linearT));
  return { flow, vocalEnergy: Math.max(0, Math.min(1, currVocal)) };
}

/** Catmull-Rom C1-continuous spline interpolation (eliminates stiff dead-stops between keyframes!). */
export function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/** Optional beat impulse (only used when user explicitly requests beat-pump / jedag-jedug). */
export function beatImpulse(
  localSec: number,
  hitTimesSec: number[],
  decayRate = 8.5
): number {
  let peak = 0;
  for (let i = 0; i < hitTimesSec.length; i++) {
    const dt = localSec - hitTimesSec[i];
    if (dt >= -0.015 && dt < 0.45) {
      const val = Math.exp(-decayRate * Math.max(0, dt));
      if (val > peak) peak = val;
    }
  }
  return peak;
}
