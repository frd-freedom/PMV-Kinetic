import React from 'react';
import { cubicBezier } from '../motion/easing';

export interface CameraKeyframe {
  /** Beat/word onset frame where this move hits its smooth velocity peak. */
  frame: number;
  /** Target world X coordinate (center = 0). */
  x: number;
  /** Target world Y coordinate (center = 0). */
  y: number;
  /** Camera dolly Z (+ zooms in closer, - pulls wider). */
  z?: number;
  /** Pitch in degrees. */
  rx?: number;
  /** Yaw / 3D orbit in degrees. */
  ry?: number;
  /** Roll / Dutch angle in degrees (use -90 / +90 to read rotated vertical words!). */
  rz?: number;
  /**
   * Frames BEFORE `frame` that the smooth Ease-In begins (default 8).
   * Because the ease-in starts slightly early, the camera smoothly winds up into the beat
   * with ZERO frame-1 jolt, hitting peak velocity right on the vocal onset!
   */
  leadIn?: number;
  /** Total smooth S-curve duration in frames including ease-in + long velvet ease-out tail (default 28). */
  glideFrames?: number;
  /** Smooth drift offset added via a gentle ease-in/out curve across the hold (never linear/kinky). */
  driftX?: number;
  driftY?: number;
  driftZ?: number;
  driftRy?: number;
  driftRz?: number;
  /**
   * Curve personality (ALL have zero-slope smooth Ease-In AND smooth Ease-Out!):
   * - 'velvetInOut' (default): buttery AE Easy-Ease S-curve (0.68, 0, 0.16, 1)
   * - 'whipS'                : high-influence AE 82% bell-curve whip (0.82, 0, 0.14, 1)
   * - 'silkGlide'            : ultra-soft lyrical float (0.48, 0, 0.18, 1)
   * - 'aeSnapCoast'          : alias for 'velvetInOut' (backwards compatible, zero jerk)
   */
  curve?: 'velvetInOut' | 'whipS' | 'silkGlide' | 'aeSnapCoast';
}

export interface CameraPose {
  targetX: number;
  targetY: number;
  zoomZ: number;
  rotateX: number;
  rotateY: number;
  rotateZ: number;
  motionBlurPx: number;
}

function evalSmoothSCurve(t: number, curve: NonNullable<CameraKeyframe['curve']>): number {
  const p = Math.max(0, Math.min(1, t));
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  if (curve === 'whipS') {
    // High-influence AE Graph Editor 82% Ease-In / 86% Ease-Out bell curve
    return cubicBezier(0.82, 0.0, 0.14, 1.0, p);
  }
  if (curve === 'silkGlide') {
    // Soft, creamy lyrical float with long settle
    return cubicBezier(0.48, 0.0, 0.18, 1.0, p);
  }
  // Default 'velvetInOut' (and 'aeSnapCoast'): silky Ease-In (zero sudden pop!) + long velvety Ease-Out!
  return cubicBezier(0.68, 0.0, 0.16, 1.0, p);
}

/**
 * Evaluates an Additive Overlapping S-Curve Camera Value Graph:
 *   pose(t) = k[0] + Σ_{i=1..N-1} (k[i] - k[i-1]) * S_i(t) + smoothDrift(t) + steadicamFloat(t)
 *
 * Why this feels like real After Effects Graph Editor instead of robotic interpolation:
 * 1. ZERO velocity discontinuities or corner kinks anywhere — C∞ smooth!
 * 2. Every move has true Ease-In (starts gently before beat via `leadIn`) AND long silky Ease-Out.
 * 3. Overlapping tails automatically carve graceful curved Bezier arcs between consecutive targets!
 */
function sampleAdditivePose(
  keyframes: CameraKeyframe[],
  frame: number,
  vocalFlow: number,
  sec: number,
  floatAmp: number
): Omit<CameraPose, 'motionBlurPx'> {
  if (keyframes.length === 0) {
    return { targetX: 0, targetY: 0, zoomZ: 0, rotateX: 0, rotateY: 0, rotateZ: 0 };
  }

  const k0 = keyframes[0];
  let x = k0.x;
  let y = k0.y;
  let z = k0.z ?? 0;
  let rx = k0.rx ?? 0;
  let ry = k0.ry ?? 0;
  let rz = k0.rz ?? 0;

  // Apply gentle smooth drift for k0 across its initial span
  const k0Span = keyframes.length > 1 ? Math.max(18, keyframes[1].frame - k0.frame) : 60;
  const k0DriftE = cubicBezier(0.38, 0.0, 0.28, 1.0, Math.max(0, Math.min(1, (frame - k0.frame) / k0Span)));
  x += (k0.driftX ?? 0) * k0DriftE;
  y += (k0.driftY ?? 0) * k0DriftE;
  z += (k0.driftZ ?? 28) * k0DriftE;
  ry += (k0.driftRy ?? 0) * k0DriftE;
  rz += (k0.driftRz ?? 0) * k0DriftE;

  // Accumulate each subsequent target delta with overlapping smooth Ease-In / Ease-Out S-curves!
  for (let i = 1; i < keyframes.length; i++) {
    const prev = keyframes[i - 1];
    const curr = keyframes[i];
    const next = keyframes[i + 1];

    // Effective start of previous keyframe after its drift completes
    const prevX = prev.x + (prev.driftX ?? 0);
    const prevY = prev.y + (prev.driftY ?? 0);
    const prevZ = (prev.z ?? 0) + (prev.driftZ ?? 28);
    const prevRx = prev.rx ?? 0;
    const prevRy = (prev.ry ?? 0) + (prev.driftRy ?? 0);
    const prevRz = (prev.rz ?? 0) + (prev.driftRz ?? 0);

    const leadIn = curr.leadIn ?? 7;
    const dur = curr.glideFrames ?? 28;
    const startF = curr.frame - leadIn;
    const u = (frame - startF) / Math.max(1, dur);
    const e = evalSmoothSCurve(u, curr.curve ?? 'velvetInOut');

    x += (curr.x - prevX) * e;
    y += (curr.y - prevY) * e;
    z += ((curr.z ?? 0) - prevZ) * e;
    rx += ((curr.rx ?? 0) - prevRx) * e;
    ry += ((curr.ry ?? 0) - prevRy) * e;
    rz += ((curr.rz ?? 0) - prevRz) * e;

    // Gentle secondary ease-in/out drift AFTER arriving near curr (adds living breath without kinks)
    const holdSpan = next ? Math.max(20, next.frame - curr.frame) : 45;
    const driftStart = curr.frame + Math.min(6, dur * 0.2);
    const uDrift = Math.max(0, Math.min(1, (frame - driftStart) / holdSpan));
    const eDrift = cubicBezier(0.42, 0.0, 0.24, 1.0, uDrift);
    x += (curr.driftX ?? 0) * eDrift;
    y += (curr.driftY ?? 0) * eDrift;
    z += (curr.driftZ ?? 28) * eDrift;
    ry += (curr.driftRy ?? 0) * eDrift;
    rz += (curr.driftRz ?? 0) * eDrift;
  }

  // Organic C∞ Steadicam breathing + vocal-coupled Z breath
  const breathX = Math.sin(sec * 1.05) * floatAmp + Math.sin(sec * 0.48) * (floatAmp * 0.45);
  const breathY = Math.cos(sec * 0.88) * floatAmp + Math.cos(sec * 0.42) * (floatAmp * 0.45);
  const breathRy = Math.sin(sec * 0.65) * 1.5;
  const breathRz = Math.cos(sec * 0.58) * 0.8;

  return {
    targetX: x + breathX,
    targetY: y + breathY,
    zoomZ: z + vocalFlow * 18,
    rotateX: rx,
    rotateY: ry + breathRy,
    rotateZ: rz + breathRz,
  };
}

/**
 * After Effects Multi-Target 3D Null-Camera Evaluator (v5.2 Additive Smooth S-Curves).
 * Pass word-by-word and photo-by-photo keyframes (`CameraKeyframe[]`) and get back
 * liquid Ease-In / Ease-Out camera motion with curved overlapping arcs, continuous breathing,
 * and automatic velocity-coupled shutter motion blur!
 */
export function evaluateCameraRig(
  keyframes: CameraKeyframe[],
  frame: number,
  opts?: { vocalFlow?: number; fps?: number; floatAmp?: number; maxBlurPx?: number }
): CameraPose {
  const fps = opts?.fps ?? 30;
  const vocalFlow = opts?.vocalFlow ?? 0;
  const floatAmp = opts?.floatAmp ?? 6;
  const maxBlurPx = opts?.maxBlurPx ?? 4.2;

  const curr = sampleAdditivePose(keyframes, frame, vocalFlow, frame / fps, floatAmp);
  const prev = sampleAdditivePose(keyframes, Math.max(0, frame - 1), vocalFlow, Math.max(0, frame - 1) / fps, floatAmp);

  const posSpeed = Math.hypot(curr.targetX - prev.targetX, curr.targetY - prev.targetY, (curr.zoomZ - prev.zoomZ) * 0.7);
  const rotSpeed = Math.abs(curr.rotateZ - prev.rotateZ) * 8 + Math.abs(curr.rotateY - prev.rotateY) * 5;
  const rawSpeed = posSpeed + rotSpeed;
  const motionBlurPx = rawSpeed > 36 ? Math.min(maxBlurPx, (rawSpeed - 36) * 0.028) : 0;

  return { ...curr, motionBlurPx };
}

export interface Camera3DProps {
  /** World X coordinate the camera aims at (center = 0). */
  targetX?: number;
  /** World Y coordinate the camera aims at (center = 0). */
  targetY?: number;
  /** Camera Z dolly (+ zooms IN closer, - pulls OUT wider). */
  zoomZ?: number;
  /** Pitch in degrees. */
  rotateX?: number;
  /** Yaw / 3D orbit in degrees. */
  rotateY?: number;
  /** Dutch roll / Steadicam bank in degrees. */
  rotateZ?: number;
  /** Perspective FOV in px (default 1120). */
  fov?: number;
  /** Velocity-coupled shutter motion blur in px (default 0). */
  motionBlurPx?: number;
  backgroundColor?: string;
  children: React.ReactNode;
}

/**
 * True 6-DOF After Effects Null-Camera Stage Primitive.
 * Place `<Layer3D x y z>` children inside at any 3D coordinates and animate
 * `targetX, targetY, zoomZ, rotateX, rotateY, rotateZ` with `evaluateCameraRig`!
 */
export const Camera3D: React.FC<Camera3DProps> = ({
  targetX = 0,
  targetY = 0,
  zoomZ = 0,
  rotateX = 0,
  rotateY = 0,
  rotateZ = 0,
  fov = 1120,
  motionBlurPx = 0,
  backgroundColor = 'transparent',
  children,
}) => {
  const transform = `perspective(${fov}px) translate3d(0px, 0px, ${zoomZ.toFixed(
    2
  )}px) rotateZ(${rotateZ.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) rotateX(${rotateX.toFixed(
    2
  )}deg) translate3d(${(-targetX).toFixed(2)}px, ${(-targetY).toFixed(2)}px, 0px)`;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        backgroundColor,
        filter: motionBlurPx > 0.35 ? `blur(${motionBlurPx.toFixed(2)}px)` : undefined,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformStyle: 'preserve-3d',
          transform,
        }}
      >
        {children}
      </div>
    </div>
  );
};

export interface Layer3DProps {
  x?: number;
  y?: number;
  z?: number;
  rotateX?: number;
  rotateY?: number;
  rotateZ?: number;
  scale?: number;
  opacity?: number;
  blurPx?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * Places any custom photo, kinetic word, UI panel, or SVG illustration at exact
 * 3D world coordinates `(x, y, z)` centered around `(540, 960)`.
 */
export const Layer3D: React.FC<Layer3DProps> = ({
  x = 0,
  y = 0,
  z = 0,
  rotateX = 0,
  rotateY = 0,
  rotateZ = 0,
  scale = 1,
  opacity = 1,
  blurPx = 0,
  style,
  children,
}) => {
  return (
    <div
      style={{
        position: 'absolute',
        left: 540,
        top: 960,
        transform: `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(
          1
        )}px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) rotateZ(${rotateZ.toFixed(
          2
        )}deg) scale(${scale.toFixed(4)})`,
        transformStyle: 'preserve-3d',
        opacity,
        filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
};
