/**
 * After Effects Graph Editor & Audio-Coupled Motion Physics SDK (v5.2 Velvet Graphs)
 * Low-level mathematical primitives — ZERO canned templates!
 * Every default curve enforces BOTH smooth Ease-In (zero frame-1 jerk) AND long velvety Ease-Out.
 */

export {
  cubicBezier,
  aeLiquidWhip,
  aeLiquidOut,
  aeCoastGlide,
  dampedSpring,
  anticipateOut,
  evalEasing,
  progress,
  easedRange,
  computeAudioFlow,
  catmullRom,
  beatImpulse,
} from '../motion/easing';

export type FlowCurve =
  | 'silkyEase'
  | 'smoothInOut'
  | 'expoInOut'
  | 'liquidOut'
  | 'liquidWhip'
  | 'coastGlide'
  | 'spring'
  | 'anticipate';

/**
 * Map a numeric value with buttery After Effects Speed-Graph Ease-In & Ease-Out.
 * Default `'silkyEase'` has smooth Ease-In (no sudden frame-1 snap!) + long feather-soft Ease-Out.
 */
export function flowRange(
  frame: number,
  startFrame: number,
  durFrames: number,
  from: number,
  to: number,
  curve: FlowCurve = 'silkyEase'
): number {
  const p = durFrames <= 0 ? (frame >= startFrame ? 1 : 0) : Math.max(0, Math.min(1, (frame - startFrame) / durFrames));
  let e = p;
  if (curve === 'silkyEase') {
    // Smooth organic Ease-In + long velvety 86% Ease-Out (never harsh/snappy on frame 1!)
    e = cubicBezierInternal(0.42, 0.0, 0.14, 1.0, p);
  } else if (curve === 'smoothInOut') {
    // Classic After Effects Easy-Ease S-curve (76% in / 84% out) — ideal for camera & portals
    e = cubicBezierInternal(0.76, 0.0, 0.16, 1.0, p);
  } else if (curve === 'expoInOut') {
    // High-influence AE Graph Editor 85% bell-curve whip (zero kink at start or end)
    e = cubicBezierInternal(0.84, 0.0, 0.14, 1.0, p);
  } else if (curve === 'liquidOut') {
    // Gentle ease-in blended into fast exponential ease-out (upgraded from harsh 0.10 to smooth 0.28!)
    e = cubicBezierInternal(0.28, 0.0, 0.12, 1.0, p);
  } else if (curve === 'liquidWhip') {
    e = cubicBezierInternal(0.80, 0.0, 0.14, 1.0, p);
  } else if (curve === 'coastGlide') {
    e = 0.84 * cubicBezierInternal(0.65, 0.0, 0.18, 1.0, p) + 0.16 * p;
  } else if (curve === 'spring') {
    // Smooth eased-in damped spring (no harsh frame-1 jump)
    const pSmooth = cubicBezierInternal(0.35, 0.0, 0.65, 1.0, p);
    e = springInternal(pSmooth);
  } else if (curve === 'anticipate') {
    e =
      p < 0.22
        ? -0.055 * Math.sin((p / 0.22) * Math.PI)
        : cubicBezierInternal(0.36, 0.0, 0.14, 1.0, (p - 0.22) / 0.78);
  }
  return from + (to - from) * e;
}

/** Smooth continuous C1 spline across arbitrary numeric keyframe points [{t, v}]. */
export function splineTrack(points: Array<{ t: number; v: number }>, tNorm: number): number {
  const n = points.length;
  if (n === 0) return 0;
  if (n === 1) return points[0].v;
  const t = Math.max(0, Math.min(1, tNorm));
  let seg = n - 2;
  for (let i = 0; i < n - 1; i++) {
    if (t <= points[i + 1].t) {
      seg = i;
      break;
    }
  }
  const p0 = points[Math.max(0, seg - 1)].v;
  const p1 = points[seg].v;
  const p2 = points[Math.min(n - 1, seg + 1)].v;
  const p3 = points[Math.min(n - 1, seg + 2)].v;
  const span = Math.max(1e-5, points[seg + 1].t - points[seg].t);
  const u = Math.max(0, Math.min(1, (t - points[seg].t) / span));
  const u2 = u * u;
  const u3 = u2 * u;
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
}

function cubicBezierInternal(x1: number, y1: number, x2: number, y2: number, tRaw: number): number {
  const t = Math.max(0, Math.min(1, tRaw));
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  let u = t;
  for (let i = 0; i < 8; i++) {
    const x = ((ax * u + bx) * u + cx) * u - t;
    if (Math.abs(x) < 1e-6) break;
    const d = (3 * ax * u + 2 * bx) * u + cx;
    if (Math.abs(d) < 1e-6) break;
    u -= x / d;
  }
  return ((ay * u + by) * u + cy) * u;
}

function springInternal(tRaw: number, stiffness = 155, damping = 14.5, mass = 1.0): number {
  const t = Math.max(0, Math.min(1, tRaw));
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const s = t * 0.92;
  const w0 = Math.sqrt(stiffness / mass);
  const z = damping / (2 * Math.sqrt(stiffness * mass));
  const wd = w0 * Math.sqrt(Math.max(1e-4, 1 - z * z));
  return 1 - Math.exp(-z * w0 * s) * (Math.cos(wd * s) + ((z * w0) / wd) * Math.sin(wd * s));
}
