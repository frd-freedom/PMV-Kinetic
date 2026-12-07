import { CameraWaypoint, ScenePlan, SpatialTransform, TransitionType } from '../types/storyboard';
import {
  aeLiquidOut,
  aeLiquidWhip,
  beatImpulse,
  catmullRom,
  computeAudioFlow,
  cubicBezier,
} from './easing';
import { evaluateWordFocusedCamera, layoutKineticWords } from './kineticLayout';

export interface SceneSpatialLayout {
  photoPos: SpatialTransform;
  textPos: SpatialTransform;
  waypoints: CameraWaypoint[];
}

export interface Camera3DState {
  worldX: number;
  worldY: number;
  worldZ: number;
  rotateX: number;
  rotateY: number;
  rotateZ: number;
  fov: number;
  dofBlur: number;
  kickPulse: number;
  snarePulse: number;
  motionBlurPx: number;
  activeFocus: 'text' | 'photo' | 'wide';
  // v3.0 Fluid Audio-Coupled & Secondary Follow-Through Physics!
  vocalFlow: number; // 0..1 audio-integrated progress (breathes with singer's voice!)
  vocalEnergy: number; // 0..1 instantaneous vocal+RMS level
  lagX: number; // 4-frame inertia follow-through drag for UI & photo cards
  lagY: number;
  lagRotZ: number;
}

export function getSceneSpatialLayout(scene: ScenePlan): SceneSpatialLayout {
  const dir = scene.index % 2 === 0 ? 1 : -1;
  const customWps =
    scene.customWaypoints && scene.customWaypoints.length >= 2 ? scene.customWaypoints : null;

  const subjectOffsetX = (scene.photo.focusX - 0.5) * 320;
  const subjectOffsetY = (scene.photo.focusY - 0.45) * 380;

  if (customWps) {
    return {
      textPos: { x: dir * -260, y: -320, z: 120, rotateY: dir * -8, rotateZ: dir * -2 },
      photoPos: { x: dir * 200, y: 150, z: 0, rotateY: dir * 6, rotateZ: dir * 1.5 },
      waypoints: customWps,
    };
  }

  // Dedicated living OS UI movecam paths (matched specifically to each Reference UI World!)
  if (scene.uiWorld === 'ig-notes-to-profile') {
    return {
      textPos: { x: 0, y: -420, z: 110 },
      photoPos: { x: 0, y: 190, z: 25 },
      waypoints: [
        { t: 0.0, targetX: -40, targetY: -450, zoomZ: 245, rotateX: 8, rotateY: 12, rotateZ: -6.5, dofBlur: 2.5, easing: 'aeSnappyOut' },
        { t: 0.36, targetX: 25, targetY: -410, zoomZ: 295, rotateX: 5, rotateY: 4, rotateZ: -2.5, dofBlur: 1.5, easing: 'aeSmoothDrift' },
        { t: 0.68, targetX: 0, targetY: 165, zoomZ: 180, rotateX: -4, rotateY: -9, rotateZ: 3.5, dofBlur: 0.4, easing: 'aeWhipCurve' },
        { t: 1.0, targetX: 15, targetY: 220, zoomZ: 315, rotateX: -2, rotateY: -4, rotateZ: 1.2, dofBlur: 0.0, easing: 'aeSmoothDrift' },
      ],
    };
  }

  if (scene.uiWorld === 'ios-lockscreen-stack') {
    return {
      textPos: { x: 0, y: -220, z: 95 },
      photoPos: { x: 0, y: 260, z: 130 },
      waypoints: [
        { t: 0.0, targetX: 0, targetY: -360, zoomZ: 260, rotateX: 12, rotateY: dir * -10, rotateZ: dir * -4.5, dofBlur: 1.5, easing: 'aeSnappyOut' },
        { t: 0.42, targetX: dir * 35, targetY: -30, zoomZ: 135, rotateX: 4, rotateY: dir * 6, rotateZ: dir * 2.0, dofBlur: 0.6, easing: 'aeSmoothDrift' },
        { t: 0.76, targetX: -120, targetY: 290, zoomZ: 235, rotateX: -6, rotateY: dir * 12, rotateZ: dir * -3.0, dofBlur: 0.2, easing: 'aeWhipCurve' },
        { t: 1.0, targetX: 0, targetY: 210, zoomZ: 290, rotateX: -3, rotateY: dir * 5, rotateZ: 0, dofBlur: 0.0, easing: 'aeSmoothDrift' },
      ],
    };
  }

  if (scene.uiWorld === 'whatsapp-chat-pop' || scene.uiWorld === 'ios-notes-island') {
    return {
      textPos: { x: 0, y: -260, z: 100 },
      photoPos: { x: 0, y: 120, z: 75 },
      waypoints: [
        { t: 0.0, targetX: dir * -120, targetY: -220, zoomZ: 185, rotateX: 6, rotateY: dir * 14, rotateZ: dir * -5, dofBlur: 1.5, easing: 'aeSnappyOut' },
        { t: 0.45, targetX: dir * 70, targetY: 20, zoomZ: 245, rotateX: -2, rotateY: dir * -6, rotateZ: dir * 2.5, dofBlur: 0.4, easing: 'aeSmoothDrift' },
        { t: 0.78, targetX: dir * -40, targetY: 240, zoomZ: 215, rotateX: -5, rotateY: dir * -11, rotateZ: dir * -2, dofBlur: 0.2, easing: 'aeWhipCurve' },
        { t: 1.0, targetX: 0, targetY: 80, zoomZ: 165, rotateX: 0, rotateY: dir * -4, rotateZ: 0, dofBlur: 0.0, easing: 'aeSmoothDrift' },
      ],
    };
  }

  if (scene.uiWorld === 'spotify-lyrics-player') {
    return {
      textPos: { x: 0, y: 40, z: 80 },
      photoPos: { x: -240, y: -320, z: 80 },
      waypoints: [
        { t: 0.0, targetX: -140, targetY: -180, zoomZ: 190, rotateX: 6, rotateY: -14, rotateZ: -4.5, dofBlur: 1.5, easing: 'aeSnappyOut' },
        { t: 0.40, targetX: 40, targetY: 20, zoomZ: 265, rotateX: -2, rotateY: 5, rotateZ: 2.0, dofBlur: 0.4, easing: 'aeSmoothDrift' },
        { t: 0.75, targetX: -30, targetY: 110, zoomZ: 240, rotateX: -5, rotateY: 13, rotateZ: 3.5, dofBlur: 0.2, easing: 'aeSmoothDrift' },
        { t: 1.0, targetX: 0, targetY: 30, zoomZ: 170, rotateX: 1, rotateY: 6, rotateZ: 0.5, dofBlur: 0.0, easing: 'aeSmoothDrift' },
      ],
    };
  }

  if (scene.uiWorld === 'figma-live-studio') {
    return {
      textPos: { x: 0, y: 460, z: 135 },
      photoPos: { x: 0, y: -80, z: 50 },
      waypoints: [
        { t: 0.0, targetX: -180, targetY: -220, zoomZ: 240, rotateX: 4, rotateY: 13, rotateZ: -4.5, dofBlur: 1.2, easing: 'aeSnappyOut' },
        { t: 0.42, targetX: 160, targetY: 30, zoomZ: 265, rotateX: -2, rotateY: -10, rotateZ: 3.5, dofBlur: 0.3, easing: 'aeWhipCurve' },
        { t: 0.76, targetX: 0, targetY: 360, zoomZ: 200, rotateX: 6, rotateY: 8, rotateZ: -2.5, dofBlur: 0.8, easing: 'aeWhipCurve' },
        { t: 1.0, targetX: 20, targetY: 90, zoomZ: 120, rotateX: 1, rotateY: 3, rotateZ: 0, dofBlur: 0.4, easing: 'aeSmoothDrift' },
      ],
    };
  }

  // Standard 5 Editorial Multi-Target 3D Movecam Blueprints
  switch (scene.cameraRig) {
    case 'text-to-photo-swoop': {
      const textX = dir * -310;
      const textY = -340;
      const photoX = dir * 230;
      const photoY = 170;
      return {
        textPos: { x: textX, y: textY, z: 120, rotateY: dir * -10, rotateZ: dir * -3 },
        photoPos: { x: photoX, y: photoY, z: 0, rotateY: dir * 6, rotateZ: dir * 1.5 },
        waypoints: [
          { t: 0.0, targetX: textX, targetY: textY, zoomZ: 215, rotateX: 6, rotateY: dir * 15, rotateZ: dir * -6, dofBlur: 3.8, easing: 'aeSnappyOut' },
          { t: 0.38, targetX: textX + dir * 45, targetY: textY + 35, zoomZ: 260, rotateX: 3, rotateY: dir * 8, rotateZ: dir * -2.8, dofBlur: 2.6, easing: 'aeSmoothDrift' },
          { t: 0.72, targetX: photoX + subjectOffsetX * 0.45, targetY: photoY + subjectOffsetY * 0.4, zoomZ: 245, rotateX: -4, rotateY: dir * -12, rotateZ: dir * 4.0, dofBlur: 0.5, easing: 'aeWhipCurve' },
          { t: 1.0, targetX: photoX + subjectOffsetX * 0.6, targetY: photoY + subjectOffsetY * 0.5, zoomZ: 335, rotateX: -1.5, rotateY: dir * -5, rotateZ: dir * 1.2, dofBlur: 0.0, easing: 'aeSmoothDrift' },
        ],
      };
    }

    case 'photo-to-text-pullout': {
      const photoX = dir * -105;
      const photoY = -125;
      const textX = dir * 130;
      const textY = 465;
      return {
        photoPos: { x: photoX, y: photoY, z: 20, rotateY: dir * -5, rotateZ: dir * -2 },
        textPos: { x: textX, y: textY, z: 135, rotateY: dir * 8, rotateZ: dir * 2.5 },
        waypoints: [
          { t: 0.0, targetX: photoX + subjectOffsetX * 0.6, targetY: photoY + subjectOffsetY * 0.5, zoomZ: 410, rotateX: -5, rotateY: dir * -14, rotateZ: dir * 5.5, dofBlur: 0.0, easing: 'aeExpoOut' },
          { t: 0.38, targetX: photoX + subjectOffsetX * 0.25, targetY: photoY + 25, zoomZ: 315, rotateX: -2, rotateY: dir * -6, rotateZ: dir * 2.2, dofBlur: 0.5, easing: 'aeSmoothDrift' },
          { t: 0.74, targetX: textX * 0.65, targetY: 235, zoomZ: 60, rotateX: 7, rotateY: dir * 12, rotateZ: dir * -3.5, dofBlur: 1.8, easing: 'aeWhipCurve' },
          { t: 1.0, targetX: textX * 0.4, targetY: 165, zoomZ: 25, rotateX: 3.5, rotateY: dir * 6, rotateZ: dir * -1, dofBlur: 1.2, easing: 'aeSmoothDrift' },
        ],
      };
    }

    case 'dual-photo-track': {
      const textX = dir * 200;
      const textY = 460;
      return {
        photoPos: { x: 0, y: -40, z: 10, rotateY: 0, rotateZ: 0 },
        textPos: { x: textX, y: textY, z: 130, rotateY: dir * -6, rotateZ: dir * -2 },
        waypoints: [
          { t: 0.0, targetX: dir * -280, targetY: -185, zoomZ: 290, rotateX: 4, rotateY: dir * 16, rotateZ: dir * -5.5, dofBlur: 1.0, easing: 'aeSnappyOut' },
          { t: 0.40, targetX: dir * -140, targetY: -75, zoomZ: 325, rotateX: 1, rotateY: dir * 7, rotateZ: dir * -2.2, dofBlur: 0.4, easing: 'aeSmoothDrift' },
          { t: 0.74, targetX: dir * 225, targetY: 195, zoomZ: 245, rotateX: -3.5, rotateY: dir * -14, rotateZ: dir * 4.5, dofBlur: 0.8, easing: 'aeWhipCurve' },
          { t: 1.0, targetX: dir * 155, targetY: 245, zoomZ: 195, rotateX: -1, rotateY: dir * -7, rotateZ: dir * 1.8, dofBlur: 0.5, easing: 'aeSmoothDrift' },
        ],
      };
    }

    case 'ui-scroll-dive': {
      return {
        textPos: { x: 0, y: -435, z: 110, rotateY: dir * -5, rotateZ: 0 },
        photoPos: { x: 0, y: 145, z: 25, rotateY: dir * 4, rotateZ: dir * -1.5 },
        waypoints: [
          { t: 0.0, targetX: dir * -55, targetY: -400, zoomZ: 295, rotateX: 10, rotateY: dir * 10, rotateZ: dir * -5.5, dofBlur: 3.0, easing: 'aeSnappyOut' },
          { t: 0.38, targetX: 0, targetY: -345, zoomZ: 335, rotateX: 7, rotateY: dir * 4, rotateZ: dir * -2.2, dofBlur: 2.2, easing: 'aeSmoothDrift' },
          { t: 0.74, targetX: subjectOffsetX * 0.35, targetY: 145 + subjectOffsetY * 0.25, zoomZ: 220, rotateX: -5, rotateY: dir * -8, rotateZ: dir * 2.8, dofBlur: 0.3, easing: 'aeWhipCurve' },
          { t: 1.0, targetX: subjectOffsetX * 0.45, targetY: 175 + subjectOffsetY * 0.35, zoomZ: 315, rotateX: -2, rotateY: dir * -3, rotateZ: dir * 0.8, dofBlur: 0.0, easing: 'aeSmoothDrift' },
        ],
      };
    }

    case 'orbital-showcase-arc':
    default: {
      const textX = dir * -90;
      const textY = 465;
      return {
        photoPos: { x: 0, y: -75, z: 0, rotateY: 0, rotateZ: 0 },
        textPos: { x: textX, y: textY, z: 165, rotateY: dir * 8, rotateZ: dir * -2 },
        waypoints: [
          { t: 0.0, targetX: dir * -185, targetY: -115, zoomZ: 170, rotateX: 8, rotateY: dir * -21, rotateZ: dir * -6, dofBlur: 2.0, easing: 'aeSnappyOut' },
          { t: 0.42, targetX: subjectOffsetX * 0.35, targetY: 35, zoomZ: 290, rotateX: -2, rotateY: dir * 3, rotateZ: dir * 2, dofBlur: 0.4, easing: 'aeSmoothDrift' },
          { t: 0.76, targetX: textX * 0.7, targetY: 220, zoomZ: 195, rotateX: -6, rotateY: dir * 18, rotateZ: dir * 5.2, dofBlur: 1.4, easing: 'aeWhipCurve' },
          { t: 1.0, targetX: dir * 85, targetY: 135, zoomZ: 140, rotateX: -3.5, rotateY: dir * 23, rotateZ: dir * 3.8, dofBlur: 1.0, easing: 'aeSmoothDrift' },
        ],
      };
    }
  }
}

/**
 * C1-Continuous Catmull-Rom Spline through all waypoints — ZERO stiff dead-stops!
 * Time parameter `flowT` is ALREADY driven by the real audio vocal+RMS flow integral!
 */
function sampleSmoothSpline(
  waypoints: CameraWaypoint[],
  flowT: number
): Omit<CameraWaypoint, 't' | 'easing'> {
  const n = waypoints.length;
  if (n === 0) {
    return { targetX: 0, targetY: 0, zoomZ: 0, rotateX: 0, rotateY: 0, rotateZ: 0, dofBlur: 0 };
  }
  if (n === 1) return waypoints[0];

  const t = Math.max(0, Math.min(1, flowT));
  let segIdx = n - 2;
  for (let i = 0; i < n - 1; i++) {
    if (t <= waypoints[i + 1].t) {
      segIdx = i;
      break;
    }
  }

  const w0 = waypoints[Math.max(0, segIdx - 1)];
  const w1 = waypoints[segIdx];
  const w2 = waypoints[Math.min(n - 1, segIdx + 1)];
  const w3 = waypoints[Math.min(n - 1, segIdx + 2)];

  const span = Math.max(1e-5, w2.t - w1.t);
  const localLinear = Math.max(0, Math.min(1, (t - w1.t) / span));
  // Subtle high-influence speed accent on whip segments while preserving continuous C1 carry-through
  const u =
    w2.easing === 'aeWhipCurve'
      ? 0.55 * aeLiquidWhip(localLinear) + 0.45 * localLinear
      : 0.40 * cubicBezier(0.25, 0.1, 0.25, 1.0, localLinear) + 0.60 * localLinear;

  return {
    targetX: catmullRom(w0.targetX, w1.targetX, w2.targetX, w3.targetX, u),
    targetY: catmullRom(w0.targetY, w1.targetY, w2.targetY, w3.targetY, u),
    zoomZ: catmullRom(w0.zoomZ, w1.zoomZ, w2.zoomZ, w3.zoomZ, u),
    rotateX: catmullRom(w0.rotateX, w1.rotateX, w2.rotateX, w3.rotateX, u),
    rotateY: catmullRom(w0.rotateY, w1.rotateY, w2.rotateY, w3.rotateY, u),
    rotateZ: catmullRom(w0.rotateZ, w1.rotateZ, w2.rotateZ, w3.rotateZ, u),
    dofBlur: Math.max(0, catmullRom(w0.dofBlur, w1.dofBlur, w2.dofBlur, w3.dofBlur, u)),
  };
}

/**
 * Per-Word Silky Camera Micro-Tracking:
 * Gently nudges & leans the 3D camera toward every sung word as it attacks in the lyrics!
 */
function computeWordTrackNudge(
  scene: ScenePlan,
  localSec: number
): { wx: number; wy: number; wz: number; wRoll: number } {
  const words = (scene.lyricLines ?? []).flatMap((l) => l.words);
  if (words.length === 0) return { wx: 0, wy: 0, wz: 0, wRoll: 0 };

  let wx = 0;
  let wy = 0;
  let wz = 0;
  let wRoll = 0;

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const dt = localSec - w.startSec;
    if (dt >= 0 && dt < 0.75) {
      // Smooth liquid attack + long gentle settle (NEVER a harsh kick!)
      const env = Math.sin(Math.min(1, dt / 0.22) * Math.PI * 0.5) * Math.exp(-3.4 * dt);
      const side = i % 2 === 0 ? -1 : 1;
      const amp = w.emphasis ? 1.45 : 0.75;
      wx += side * 26 * amp * env;
      wy += (i % 3 === 0 ? -14 : 12) * amp * env;
      wz += 34 * amp * env;
      wRoll += side * 1.4 * amp * env;
    }
  }
  return { wx, wy, wz, wRoll };
}

function transitionCameraDelta(
  type: TransitionType,
  phase: 'in' | 'out',
  pRaw: number
): { dx: number; dy: number; dz: number; drx: number; dry: number; drz: number } {
  const p = Math.max(0, Math.min(1, pRaw));
  // 92% AE liquid ease: ultra-silky deceleration on entry, explosive fluid acceleration on exit!
  const mag =
    phase === 'in'
      ? 1 - aeLiquidOut(p)
      : cubicBezier(0.84, 0.0, 1.0, 0.35, p);

  const sign = phase === 'in' ? 1 : -1;

  switch (type) {
    case 'cam-whip-orbit-left':
      return { dx: sign * 820 * mag, dy: 0, dz: -180 * mag, drx: 0, dry: sign * -38 * mag, drz: sign * -14 * mag };
    case 'cam-whip-orbit-right':
      return { dx: sign * -820 * mag, dy: 0, dz: -180 * mag, drx: 0, dry: sign * 38 * mag, drz: sign * 14 * mag };
    case 'cam-dolly-plunge':
      return { dx: 0, dy: 0, dz: phase === 'in' ? -720 * mag : 820 * mag, drx: 0, dry: 0, drz: sign * 16 * mag };
    case 'cam-dolly-pull-spin':
      return { dx: 0, dy: 0, dz: phase === 'in' ? 560 * mag : -540 * mag, drx: sign * 12 * mag, dry: 0, drz: sign * -34 * mag };
    case 'cam-tilt-crane-down':
      return { dx: 0, dy: sign * -940 * mag, dz: -160 * mag, drx: sign * 30 * mag, dry: 0, drz: 0 };
    case 'cam-tilt-crane-up':
      return { dx: 0, dy: sign * 940 * mag, dz: -160 * mag, drx: sign * -30 * mag, dry: 0, drz: 0 };
    case 'iris-reveal-zoom':
      return { dx: 0, dy: 0, dz: phase === 'in' ? -260 * mag : 0, drx: 0, dry: 0, drz: phase === 'in' ? -7 * mag : 0 };
    case 'blinds-mask-cut':
      return { dx: 0, dy: 0, dz: phase === 'in' ? -150 * mag : 0, drx: 0, dry: phase === 'in' ? 9 * mag : 0, drz: 0 };
    case 'clean-beat-cut':
    default:
      return { dx: 0, dy: 0, dz: 0, drx: 0, dry: 0, drz: 0 };
  }
}

function evalBaseCamera(
  scene: ScenePlan,
  layout: SceneSpatialLayout,
  localFrame: number,
  fps: number,
  rmsArr: number[],
  midArr: number[],
  bassEnergy: number
) {
  const dur = Math.max(1, scene.durationFrames);
  const localSec = localFrame / fps;

  // Audio-driven graph flow: camera speed breathes continuously with the singer's voice!
  const { flow, vocalEnergy } = computeAudioFlow(rmsArr, midArr, scene.startFrame, dur, localFrame);

  // If this scene is a PURE KINETIC TYPOGRAPHY stage, lock 3D camera directly to EVERY sung word & illustration!
  let wp: Omit<CameraWaypoint, 't' | 'easing'>;
  let wordNudge: { wx: number; wy: number; wz: number; wRoll: number };
  if (scene.uiWorld === 'pure-kinetic-stage') {
    const { placed } = layoutKineticWords(scene);
    const wf = evaluateWordFocusedCamera(placed, localSec);
    wp = {
      targetX: wf.targetX,
      targetY: wf.targetY,
      zoomZ: wf.zoomZ,
      rotateX: wf.rotateX,
      rotateY: wf.rotateY,
      rotateZ: wf.rotateZ,
      dofBlur: 0.4,
    };
    wordNudge = { wx: 0, wy: 0, wz: 0, wRoll: 0 };
  } else {
    wp = sampleSmoothSpline(layout.waypoints, flow);
    wordNudge = computeWordTrackNudge(scene, localSec);
  }

  // Smooth multi-harmonic floating breath (never stiff!)
  const breathX = Math.sin(localSec * 1.55 + scene.index * 1.7) * 11 + Math.cos(localSec * 0.85) * 5;
  const breathY = Math.cos(localSec * 1.25 + scene.index * 0.9) * 9;
  const breathRoll = Math.sin(localSec * 1.15 + scene.index) * 0.95;

  // Optional jedag-jedug ONLY when beatPumpIntensity > 0 (off by default!)
  const pump = Math.max(0, Math.min(1, scene.beatPumpIntensity ?? 0));
  const kickPulse = pump > 0 ? beatImpulse(localSec, scene.beatHits.kicks, 9.0) * pump : 0;
  const snarePulse = pump > 0 ? beatImpulse(localSec, scene.beatHits.snares, 10.5) * pump : 0;

  const inFrames = Math.max(8, scene.transitionFrames + 2);
  const outFrames = Math.max(7, Math.min(11, scene.transitionFrames));
  const inDelta =
    localFrame < inFrames
      ? transitionCameraDelta(scene.transitionIn, 'in', localFrame / inFrames)
      : { dx: 0, dy: 0, dz: 0, drx: 0, dry: 0, drz: 0 };

  const framesRemaining = dur - localFrame;
  const outDelta =
    framesRemaining < outFrames && framesRemaining >= -outFrames
      ? transitionCameraDelta(
          scene.transitionOut,
          'out',
          Math.max(0, Math.min(1, (outFrames - framesRemaining) / outFrames))
        )
      : { dx: 0, dy: 0, dz: 0, drx: 0, dry: 0, drz: 0 };

  const pumpShakeX = pump > 0 ? Math.sin(localFrame * 2.9) * (kickPulse * 14 + snarePulse * 7) : 0;
  const pumpShakeY = pump > 0 ? Math.cos(localFrame * 3.4) * (kickPulse * 11 + snarePulse * 5) : 0;
  const pumpZ = pump > 0 ? kickPulse * 85 + bassEnergy * 18 * pump : 0;
  const pumpRoll = pump > 0 ? Math.sin(localFrame * 2.2) * kickPulse * 2.6 : 0;

  const worldX = -wp.targetX + wordNudge.wx + breathX + inDelta.dx + outDelta.dx + pumpShakeX;
  const worldY = -wp.targetY + wordNudge.wy + breathY + inDelta.dy + outDelta.dy + pumpShakeY;
  const worldZ = wp.zoomZ + wordNudge.wz + vocalEnergy * 24 + inDelta.dz + outDelta.dz + pumpZ;
  const rotateX = wp.rotateX + inDelta.drx + outDelta.drx;
  const rotateY = wp.rotateY + inDelta.dry + outDelta.dry;
  const rotateZ = wp.rotateZ + wordNudge.wRoll + breathRoll + inDelta.drz + outDelta.drz + pumpRoll;

  const dText = Math.hypot(wp.targetX - layout.textPos.x, wp.targetY - layout.textPos.y);
  const dPhoto = Math.hypot(wp.targetX - layout.photoPos.x, wp.targetY - layout.photoPos.y);
  const activeFocus: Camera3DState['activeFocus'] =
    wp.zoomZ < 110 ? 'wide' : dText < dPhoto ? 'text' : 'photo';

  return {
    worldX,
    worldY,
    worldZ,
    rotateX,
    rotateY,
    rotateZ,
    fov: 1120,
    dofBlur: wp.dofBlur,
    kickPulse,
    snarePulse,
    activeFocus,
    vocalFlow: flow,
    vocalEnergy,
  };
}

/**
 * Evaluates full 6-DOF Liquid 3D Movecam + Natural Steadicam Banking +
 * 4-Frame Secondary Inertia Lag + Velocity-Coupled Shutter Motion Blur!
 */
export function computeCameraState(
  scene: ScenePlan,
  layout: SceneSpatialLayout,
  localFrame: number,
  fps: number,
  bassEnergy: number,
  rmsArr: number[] = [],
  midArr: number[] = []
): Camera3DState {
  const curr = evalBaseCamera(scene, layout, localFrame, fps, rmsArr, midArr, bassEnergy);
  const prev = evalBaseCamera(scene, layout, Math.max(0, localFrame - 1), fps, rmsArr, midArr, bassEnergy);
  const lagged = evalBaseCamera(scene, layout, Math.max(0, localFrame - 4), fps, rmsArr, midArr, bassEnergy);

  const vx = curr.worldX - prev.worldX;
  const vy = curr.worldY - prev.worldY;
  const vz = curr.worldZ - prev.worldZ;
  const vRot =
    Math.abs(curr.rotateZ - prev.rotateZ) +
    Math.abs(curr.rotateY - prev.rotateY) +
    Math.abs(curr.rotateX - prev.rotateX);

  // Natural Steadicam banking: lateral pans tilt gently into the turn; vertical cranes pitch softly!
  const bankRoll = Math.max(-7.5, Math.min(7.5, -vx * 0.055));
  const bankPitch = Math.max(-5.5, Math.min(5.5, vy * 0.035));

  // 4-frame inertia lag exported so foreground cards/UI panels exhibit silky AE follow-through!
  const lagX = Math.max(-36, Math.min(36, (lagged.worldX - curr.worldX) * 0.14));
  const lagY = Math.max(-36, Math.min(36, (lagged.worldY - curr.worldY) * 0.14));
  const lagRotZ = Math.max(-4.5, Math.min(4.5, (lagged.rotateZ - curr.rotateZ) * 0.28));

  const speed = Math.hypot(vx, vy) * 0.42 + Math.abs(vz) * 0.24 + vRot * 2.4;
  const motionBlurPx = speed > 20 ? Math.min(8.0, (speed - 20) * 0.115) : 0;

  return {
    ...curr,
    rotateX: curr.rotateX + bankPitch,
    rotateZ: curr.rotateZ + bankRoll,
    motionBlurPx,
    lagX,
    lagY,
    lagRotZ,
  };
}
