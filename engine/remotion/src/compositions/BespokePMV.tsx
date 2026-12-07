import React from 'react';
import { AbsoluteFill, Audio, Img } from 'remotion';
import projectDataRaw from '../generated/project_data.json';
import {
  AEText,
  Camera3D,
  CameraKeyframe,
  Layer3D,
  ProjectDataSchema,
  evaluateCameraRig,
  flowRange,
  jobAsset,
  useAudioSync,
} from '../sdk';

export const projectData = projectDataRaw as unknown as ProjectDataSchema;

/**
 * Bespoke Kinetic Typography PMV — "Replay" (30.72s / 922f @ 30fps, 91.6 BPM)
 * Inspired by the reference Polaroid + Mint-Turquoise + Midnight Bokeh aesthetic,
 * reimagined from scratch with 3D Null-Camera choreography and the user's 3 cinema photos.
 */

const PALETTE = {
  studioWhite: '#F7F9FB',
  studioSoft: '#EDF2F7',
  ink: '#0F172A',
  mint: '#38D6C7',
  mintDeep: '#14B8A6',
  mintSoft: '#A7F3D0',
  midnight: '#0B0E1A',
  midnightGlow: '#17203A',
  warmAmber: '#FBBF24',
  white: '#FFFFFF',
};

interface PolaroidCardProps {
  photoIndex: number;
  width?: number;
  height?: number;
  caption?: string;
  badgeColor?: string;
  frame: number;
  enterFrame?: number;
  enterDur?: number;
  exitFrame?: number;
  shadow?: boolean;
  vocalEnergy?: number;
}

const PolaroidCard: React.FC<PolaroidCardProps> = ({
  photoIndex,
  width = 390,
  height = 460,
  caption = 'NOW SHOWING',
  badgeColor = PALETTE.mintDeep,
  frame,
  enterFrame = 0,
  enterDur = 22,
  exitFrame,
  shadow = true,
  vocalEnergy = 0,
}) => {
  const photos = projectData.photos;
  const photo = photos[photoIndex % Math.max(1, photos.length)];
  if (!photo) return null;

  const enterSc = flowRange(frame, enterFrame, enterDur, 0.72, 1, 'silkyEase');
  const enterY = flowRange(frame, enterFrame, enterDur, 90, 0, 'silkyEase');
  const enterOp = flowRange(frame, enterFrame, Math.min(14, enterDur), 0, 1, 'silkyEase');
  const exitOp = exitFrame !== undefined ? flowRange(frame, exitFrame, 14, 1, 0, 'silkyEase') : 1;
  const op = enterOp * exitOp;
  if (op <= 0.005) return null;

  const breath = 1 + vocalEnergy * 0.018;
  const pad = Math.round(width * 0.048);
  const bottomPad = Math.round(width * 0.165);
  const imgH = height - pad - bottomPad;

  return (
    <div
      style={{
        width,
        height,
        backgroundColor: PALETTE.white,
        padding: `${pad}px ${pad}px ${bottomPad}px ${pad}px`,
        borderRadius: 6,
        boxSizing: 'border-box',
        boxShadow: shadow
          ? '0 24px 55px rgba(15, 23, 42, 0.24), 0 6px 16px rgba(15, 23, 42, 0.12)'
          : '0 10px 24px rgba(15, 23, 42, 0.16)',
        border: '1px solid rgba(15, 23, 42, 0.08)',
        opacity: op,
        transform: `translateY(${enterY.toFixed(1)}px) scale(${(enterSc * breath).toFixed(4)})`,
        position: 'relative',
      }}
    >
      <div
        style={{
          width: '100%',
          height: imgH,
          overflow: 'hidden',
          borderRadius: 3,
          backgroundColor: '#111827',
          position: 'relative',
        }}
      >
        <Img
          src={jobAsset(projectData.jobId, photo.assetFile)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: `${(photo.focusX * 100).toFixed(1)}% ${(photo.focusY * 100).toFixed(1)}%`,
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: pad,
          right: pad,
          bottom: Math.round(bottomPad * 0.26),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              backgroundColor: badgeColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                border: '2px solid #FFFFFF',
              }}
            />
          </div>
          <span
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: Math.max(15, Math.round(width * 0.048)),
              fontWeight: 700,
              color: PALETTE.ink,
              letterSpacing: '-0.01em',
            }}
          >
            {caption}
          </span>
        </div>
        <span
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: Math.max(11, Math.round(width * 0.032)),
            fontWeight: 500,
            color: 'rgba(15,23,42,0.45)',
          }}
        >
          0{(photoIndex % 3) + 1}
        </span>
      </div>
    </div>
  );
};

/** Hand-coded animated SVG Music Staff & Floating Notes for "Shawty's like a Melody" */
const MelodyStaffSVG: React.FC<{ frame: number; startFrame: number; mid: number }> = ({
  frame,
  startFrame,
  mid,
}) => {
  const local = frame - startFrame;
  const drawProg = flowRange(frame, startFrame, 30, 0, 1, 'smoothInOut');
  const floatWave = Math.sin(local * 0.14) * 14;
  const noteBob = (offset: number) => Math.sin(local * 0.18 + offset) * (10 + mid * 14);
  const noteRot = (offset: number) => Math.cos(local * 0.12 + offset) * 9;

  return (
    <svg
      width="1080"
      height="1920"
      viewBox="0 0 1080 1920"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      {/* Sweeping curved 5-line musical staff */}
      {[0, 1, 2, 3, 4].map((i) => {
        const yOff = i * 24;
        const dashLen = 2400;
        return (
          <path
            key={i}
            d={`M -80 ${1520 + yOff} C 260 ${1360 + yOff + floatWave}, 420 ${760 + yOff - floatWave}, 640 ${480 + yOff} S 1020 ${160 + yOff}, 1180 ${40 + yOff}`}
            fill="none"
            stroke="rgba(15, 23, 42, 0.58)"
            strokeWidth={3.2}
            strokeDasharray={dashLen}
            strokeDashoffset={dashLen * (1 - drawProg)}
          />
        );
      })}

      {/* Floating Eighth & Beamed Notes */}
      {[
        { x: 210, y: 690, sc: 1.35, off: 0.2 },
        { x: 420, y: 540, sc: 1.1, off: 1.1 },
        { x: 770, y: 640, sc: 1.4, off: 2.0 },
        { x: 260, y: 1180, sc: 1.25, off: 2.9 },
        { x: 780, y: 1120, sc: 1.2, off: 3.8 },
        { x: 540, y: 1320, sc: 1.05, off: 4.5 },
        { x: 860, y: 840, sc: 0.95, off: 5.2 },
      ].map((n, idx) => {
        const pop = flowRange(frame, startFrame + 4 + idx * 3, 18, 0, 1, 'spring');
        return (
          <g
            key={idx}
            transform={`translate(${n.x}, ${(n.y + noteBob(n.off)).toFixed(1)}) rotate(${noteRot(n.off).toFixed(1)}) scale(${(n.sc * pop).toFixed(3)})`}
            opacity={pop * 0.92}
          >
            {idx % 2 === 0 ? (
              /* Beamed double eighth note */
              <g fill={PALETTE.ink}>
                <ellipse cx="-20" cy="24" rx="16" ry="12" transform="rotate(-18 -20 24)" />
                <ellipse cx="28" cy="14" rx="16" ry="12" transform="rotate(-18 28 14)" />
                <rect x="-8" y="-42" width="7" height="66" rx="2" />
                <rect x="40" y="-52" width="7" height="66" rx="2" />
                <polygon points="-8,-42 47,-54 47,-40 -8,-28" />
              </g>
            ) : (
              /* Single eighth note with flag */
              <g fill={PALETTE.ink}>
                <ellipse cx="0" cy="26" rx="17" ry="12" transform="rotate(-20 0 26)" />
                <rect x="11" y="-44" width="7" height="70" rx="2" />
                <path d="M 14 -44 C 42 -34, 48 -6, 30 12 C 38 -6, 32 -22, 14 -28 Z" />
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
};

/** Warm golden & cyan bokeh dots for Midnight Drop acts */
const MidnightBokehLayer: React.FC<{ frame: number; startFrame: number; bass: number }> = ({
  frame,
  startFrame,
  bass,
}) => {
  const local = frame - startFrame;
  const particles = [
    { x: 140, y: 240, r: 24, col: '#FDE68A', sp: 0.9, op: 0.7 },
    { x: 880, y: 280, r: 16, col: '#FFFFFF', sp: 1.2, op: 0.65 },
    { x: 260, y: 520, r: 12, col: '#38D6C7', sp: 0.7, op: 0.55 },
    { x: 920, y: 640, r: 20, col: '#FBBF24', sp: 1.0, op: 0.6 },
    { x: 110, y: 980, r: 28, col: '#FDE68A', sp: 0.6, op: 0.45 },
    { x: 960, y: 1140, r: 14, col: '#FFFFFF', sp: 1.3, op: 0.7 },
    { x: 220, y: 1480, r: 22, col: '#38D6C7', sp: 0.85, op: 0.55 },
    { x: 820, y: 1580, r: 26, col: '#FBBF24', sp: 0.75, op: 0.5 },
    { x: 480, y: 310, r: 10, col: '#FFFFFF', sp: 1.4, op: 0.75 },
    { x: 640, y: 1680, r: 14, col: '#FFFFFF', sp: 1.1, op: 0.65 },
    { x: 350, y: 1260, r: 10, col: '#FDE68A', sp: 1.25, op: 0.6 },
    { x: 740, y: 420, r: 12, col: '#38D6C7', sp: 0.95, op: 0.55 },
  ];

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      {/* Subtle warm top-left flare just like the reference */}
      <div
        style={{
          position: 'absolute',
          left: -180,
          top: -160,
          width: 640,
          height: 640,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(251,191,36,0.38) 0%, rgba(251,191,36,0.12) 45%, rgba(11,14,26,0) 75%)',
          transform: `scale(${(1 + bass * 0.12).toFixed(3)})`,
        }}
      />
      {/* Subtle cyan bottom-right counter-glow */}
      <div
        style={{
          position: 'absolute',
          right: -180,
          bottom: -140,
          width: 580,
          height: 580,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(56,214,199,0.28) 0%, rgba(56,214,199,0.08) 45%, rgba(11,14,26,0) 75%)',
        }}
      />
      {particles.map((p, idx) => {
        const dy = Math.sin(local * 0.045 * p.sp + idx) * 26 - local * 0.45 * p.sp;
        const dx = Math.cos(local * 0.035 * p.sp + idx * 1.7) * 18;
        const twinkle = 0.65 + 0.35 * Math.sin(local * 0.14 + idx * 2.1);
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: p.x + dx,
              top: ((p.y + dy) % 1980 + 1980) % 1980 - 30,
              width: p.r * 2,
              height: p.r * 2,
              borderRadius: '50%',
              backgroundColor: p.col,
              opacity: p.op * twinkle,
              boxShadow: `0 0 ${p.r * 1.4}px ${p.col}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Perspective Grid Wall Background for "STUCK on REPLAY" acts */
const PerspectiveGridWall: React.FC<{ frame: number; startFrame: number; flip?: boolean }> = ({
  frame,
  startFrame,
  flip = false,
}) => {
  const local = frame - startFrame;
  const shift = (local * 2.2) % 120;
  return (
    <AbsoluteFill
      style={{
        backgroundColor: PALETTE.studioWhite,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: -450,
          top: -450,
          width: 1980,
          height: 2820,
          transform: `rotate(${flip ? 16 : -16}deg) translate3d(${shift.toFixed(1)}px, ${(shift * 0.5).toFixed(1)}px, 0)`,
          backgroundImage: `
            linear-gradient(to right, rgba(15, 23, 42, 0.12) 2px, transparent 2px),
            linear-gradient(to bottom, rgba(15, 23, 42, 0.12) 2px, transparent 2px)
          `,
          backgroundSize: '120px 120px',
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * 3D Camera Keyframes per Act — Velvet S-Curve overlapping moves synced to real beats!
 */
const ACT1_CAM: CameraKeyframe[] = [
  { frame: 0, x: -240, y: 120, z: 40, rz: -4, driftZ: 35 },
  { frame: 24, x: 220, y: 40, z: 95, rz: 3, leadIn: 7, glideFrames: 24, driftZ: 30, curve: 'velvetInOut' },
  { frame: 44, x: -160, y: -120, z: 120, rz: -2, leadIn: 7, glideFrames: 24, driftZ: 28, curve: 'whipS' },
  { frame: 64, x: 200, y: -140, z: 105, rz: 4, leadIn: 7, glideFrames: 24, driftZ: 25, curve: 'velvetInOut' },
  { frame: 102, x: -30, y: 380, z: 10, rz: -1, leadIn: 9, glideFrames: 28, driftZ: 35, curve: 'velvetInOut' },
  { frame: 142, x: 25, y: 460, z: 50, rz: 3, leadIn: 8, glideFrames: 26, driftZ: 35, curve: 'silkGlide' },
  { frame: 164, x: 60, y: 880, z: 150, rz: -18, leadIn: 8, glideFrames: 24, driftZ: 60, curve: 'whipS' },
];

const ACT2_GALLERY_CAM: CameraKeyframe[] = [
  { frame: 258, x: 0, y: 0, z: 110, rz: -3, driftZ: 35 },
  { frame: 282, x: -220, y: -260, z: 60, ry: 8, rz: 4, leadIn: 8, glideFrames: 26, driftZ: 30, curve: 'velvetInOut' },
  { frame: 306, x: 230, y: 240, z: 95, ry: -8, rz: -5, leadIn: 8, glideFrames: 26, driftZ: 35, curve: 'velvetInOut' },
  { frame: 326, x: 0, y: 20, z: 185, ry: 0, rz: 2, leadIn: 7, glideFrames: 22, driftZ: 40, curve: 'whipS' },
];

const ACT3_DROP_CAM: CameraKeyframe[] = [
  { frame: 341, x: 0, y: 0, z: -20, rz: -4, driftZ: 45 },
  { frame: 351, x: -40, y: -50, z: 45, rz: 4, leadIn: 5, glideFrames: 18, driftZ: 22, curve: 'velvetInOut' },
  { frame: 361, x: 50, y: 30, z: 85, rz: -5, leadIn: 5, glideFrames: 18, driftZ: 22, curve: 'velvetInOut' },
  { frame: 371, x: -30, y: 40, z: 120, rz: 3, leadIn: 5, glideFrames: 18, driftZ: 25, curve: 'velvetInOut' },
  { frame: 382, x: 0, y: 120, z: 175, rz: 0, leadIn: 7, glideFrames: 24, driftZ: 40, curve: 'whipS' },
];

const ACT4_GRID_CAM: CameraKeyframe[] = [
  { frame: 419, x: -120, y: -80, z: 30, rx: 4, ry: -6, rz: -8, driftZ: 40 },
  { frame: 444, x: 90, y: 60, z: 115, rx: -2, ry: 5, rz: 3, leadIn: 9, glideFrames: 28, driftZ: 45, curve: 'velvetInOut' },
  { frame: 472, x: 0, y: 20, z: 170, rx: 0, ry: 0, rz: -2, leadIn: 8, glideFrames: 24, driftZ: 40, curve: 'silkGlide' },
];

const ACT5_GALLERY2_CAM: CameraKeyframe[] = [
  { frame: 575, x: 180, y: -220, z: 80, ry: -7, rz: 5, driftZ: 35 },
  { frame: 602, x: -210, y: 180, z: 105, ry: 8, rz: -5, leadIn: 8, glideFrames: 26, driftZ: 35, curve: 'velvetInOut' },
  { frame: 632, x: 0, y: 0, z: 165, ry: 0, rz: 2, leadIn: 8, glideFrames: 24, driftZ: 45, curve: 'whipS' },
];

const ACT6_DROP2_CAM: CameraKeyframe[] = [
  { frame: 656, x: 0, y: 0, z: -10, rz: 5, driftZ: 45 },
  { frame: 666, x: 50, y: -40, z: 50, rz: -4, leadIn: 5, glideFrames: 18, driftZ: 22, curve: 'velvetInOut' },
  { frame: 676, x: -55, y: 35, z: 95, rz: 5, leadIn: 5, glideFrames: 18, driftZ: 22, curve: 'velvetInOut' },
  { frame: 686, x: 35, y: 45, z: 130, rz: -3, leadIn: 5, glideFrames: 18, driftZ: 25, curve: 'velvetInOut' },
  { frame: 698, x: 0, y: 110, z: 185, rz: 0, leadIn: 7, glideFrames: 24, driftZ: 40, curve: 'whipS' },
];

const ACT7_GRID2_CAM: CameraKeyframe[] = [
  { frame: 736, x: 130, y: -70, z: 35, rx: -3, ry: 7, rz: 8, driftZ: 40 },
  { frame: 762, x: -95, y: 70, z: 120, rx: 3, ry: -5, rz: -4, leadIn: 9, glideFrames: 28, driftZ: 45, curve: 'velvetInOut' },
  { frame: 790, x: 0, y: 0, z: 180, rx: 0, ry: 0, rz: 2, leadIn: 8, glideFrames: 24, driftZ: 35, curve: 'silkGlide' },
];

export const BespokePMV: React.FC = () => {
  const audio = useAudioSync(projectData, 0, projectData.totalFrames);
  const f = audio.frame;

  // Act visibility windows (overlapping slightly for velvety seamless transitions)
  const inAct1 = f >= 0 && f <= 194;
  const inMelody1 = f >= 178 && f <= 268;
  const inGallery1 = f >= 254 && f <= 350;
  const inDrop1 = f >= 336 && f <= 428;
  const inGrid1 = f >= 414 && f <= 508;
  const inMelody2 = f >= 492 && f <= 584;
  const inGallery2 = f >= 570 && f <= 666;
  const inDrop2 = f >= 650 && f <= 744;
  const inGrid2 = f >= 730 && f <= 826;
  const inOutro = f >= 808;

  // Act 1 Camera
  const cam1 = evaluateCameraRig(ACT1_CAM, f, { vocalFlow: audio.vocalFlow, floatAmp: 5 });
  // Gallery 1 Camera
  const camGal1 = evaluateCameraRig(ACT2_GALLERY_CAM, f, { vocalFlow: audio.vocalFlow, floatAmp: 6 });
  // Drop 1 Camera
  const camDrop1 = evaluateCameraRig(ACT3_DROP_CAM, f, { vocalFlow: audio.vocalFlow, floatAmp: 5 });
  // Grid 1 Camera
  const camGrid1 = evaluateCameraRig(ACT4_GRID_CAM, f, { vocalFlow: audio.vocalFlow, floatAmp: 5 });
  // Gallery 2 Camera
  const camGal2 = evaluateCameraRig(ACT5_GALLERY2_CAM, f, { vocalFlow: audio.vocalFlow, floatAmp: 6 });
  // Drop 2 Camera
  const camDrop2 = evaluateCameraRig(ACT6_DROP2_CAM, f, { vocalFlow: audio.vocalFlow, floatAmp: 5 });
  // Grid 2 Camera
  const camGrid2 = evaluateCameraRig(ACT7_GRID2_CAM, f, { vocalFlow: audio.vocalFlow, floatAmp: 5 });

  // Diagonal Turquoise Stripe Wipe helper (used during "In my head")
  const renderMelodyAct = (
    startF: number,
    stripeF: number,
    endF: number,
    photoIdx: number,
    altAngle: boolean
  ) => {
    const enterOp = flowRange(f, startF, 12, 0, 1, 'silkyEase');
    const exitOp = flowRange(f, endF - 12, 12, 1, 0, 'silkyEase');
    const stripeProg = flowRange(f, stripeF, 24, 0, 1, 'smoothInOut');
    const camZ = flowRange(f, startF, endF - startF, 20, 145, 'silkyEase');
    const camRz = flowRange(f, startF, endF - startF, altAngle ? 5 : -5, altAngle ? -3 : 3, 'silkyEase');
    const cardPop = flowRange(f, startF, 22, 0.78, 1, 'silkyEase');

    return (
      <AbsoluteFill
        style={{
          opacity: enterOp * exitOp,
          background: `radial-gradient(circle at 25% 25%, #A7F3D0 0%, ${PALETTE.mint} 46%, #14B8A6 100%)`,
          overflow: 'hidden',
        }}
      >
        {/* Animated SVG Musical Staff & Notes */}
        <MelodyStaffSVG frame={f} startFrame={startF} mid={audio.mid} />

        {/* Subtle Polaroid preview on Chorus 2 opening before Melody takes over */}
        {altAngle && f < stripeF + 8 && (
          <Layer3D
            x={-260}
            y={-420}
            z={30}
            rotateZ={-12}
            scale={0.72 * cardPop}
            opacity={flowRange(f, stripeF - 8, 14, 0.92, 0, 'silkyEase')}
          >
            <PolaroidCard
              photoIndex={photoIdx}
              width={320}
              height={380}
              caption="NOW SHOWING"
              frame={f}
              enterFrame={startF}
              vocalEnergy={audio.vocalEnergy}
            />
          </Layer3D>
        )}

        {/* Diagonal Turquoise-White Stripes sweeping in for "In my head" */}
        {stripeProg > 0.01 && (
          <AbsoluteFill
            style={{
              opacity: stripeProg,
              backgroundColor: PALETTE.white,
              overflow: 'hidden',
            }}
          >
            {[-4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((i) => {
              const slideX = flowRange(f, stripeF + Math.abs(i) * 1.2, 22, altAngle ? 1400 : -1400, 0, 'smoothInOut');
              return (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    left: -400,
                    top: i * 240,
                    width: 2100,
                    height: 112,
                    backgroundColor: PALETTE.mint,
                    transform: `rotate(${altAngle ? -26 : 26}deg) translateX(${slideX.toFixed(1)}px)`,
                    opacity: 0.92,
                  }}
                />
              );
            })}
            {/* Faint music staff watermark over stripes */}
            <div style={{ opacity: 0.25 }}>
              <MelodyStaffSVG frame={f} startFrame={startF} mid={audio.mid} />
            </div>
          </AbsoluteFill>
        )}

        <Camera3D zoomZ={camZ} rotateZ={camRz}>
          {/* "Shawty's" */}
          {f < startF + 26 && (
            <Layer3D x={0} y={-90} z={40}>
              <AEText
                text="Shawty's"
                frame={f}
                start={startF + 2}
                dur={18}
                exitFrame={startF + 18}
                exitDur={10}
                animator="charWave"
                fontFamily="'Playfair Display', serif"
                fontStyle="italic"
                fontSize={106}
                fontWeight={700}
                color={PALETTE.ink}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>
          )}

          {/* "Melody" */}
          {f >= startF + 14 && f < stripeF + 10 && (
            <Layer3D x={0} y={20} z={70}>
              <div
                style={{
                  filter: 'drop-shadow(0 12px 24px rgba(15,23,42,0.28))',
                }}
              >
                <AEText
                  text="Melody"
                  frame={f}
                  start={startF + 18}
                  dur={22}
                  exitFrame={stripeF - 2}
                  exitDur={10}
                  animator="flip3D"
                  fontFamily="'Syne', sans-serif"
                  fontSize={124}
                  fontWeight={800}
                  color={PALETTE.white}
                  vocalEnergy={audio.vocalEnergy}
                />
              </div>
            </Layer3D>
          )}

          {/* "In my head" */}
          {f >= stripeF - 2 && (
            <Layer3D x={0} y={0} z={80}>
              <div
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.92)',
                  padding: '8px 34px',
                  borderRadius: 18,
                  boxShadow: '0 16px 38px rgba(15,23,42,0.22)',
                  border: `3px solid ${PALETTE.ink}`,
                }}
              >
                <AEText
                  text="In my head"
                  frame={f}
                  start={stripeF + 4}
                  dur={22}
                  animator="ghostConverge"
                  fontFamily="'Playfair Display', serif"
                  fontStyle="italic"
                  fontSize={92}
                  fontWeight={700}
                  color={PALETTE.ink}
                  strokeColor={PALETTE.mintDeep}
                  accentColor={PALETTE.mintDeep}
                  vocalEnergy={audio.vocalEnergy}
                />
              </div>
            </Layer3D>
          )}
        </Camera3D>
      </AbsoluteFill>
    );
  };

  /** Reusable Midnight Bokeh "NA NA NA NA / EVERYDAY" Drop renderer */
  const renderMidnightDrop = (
    startF: number,
    endF: number,
    camPose: ReturnType<typeof evaluateCameraRig>,
    heroPhotoIdx: number,
    useIris: boolean
  ) => {
    const irisRadius = useIris
      ? flowRange(f, startF, 22, 0, 140, 'smoothInOut')
      : 140;
    const fadeOp = useIris
      ? 1
      : flowRange(f, startF, 12, 0, 1, 'silkyEase');
    const exitOp = flowRange(f, endF - 12, 12, 1, 0, 'silkyEase');
    const local = f - startF;

    const naBeats = [
      { f: startF + 2, x: -240, y: -390, z: 60, rz: -9, sz: 118 },
      { f: startF + 12, x: 260, y: -120, z: 90, rz: 8, sz: 124 },
      { f: startF + 22, x: -230, y: 260, z: 110, rz: -7, sz: 128 },
      { f: startF + 32, x: 240, y: 400, z: 130, rz: 9, sz: 136 },
    ];
    const everydayF = startF + 40;

    return (
      <AbsoluteFill
        style={{
          backgroundColor: PALETTE.midnight,
          opacity: fadeOp * exitOp,
          clipPath: useIris && irisRadius < 138 ? `circle(${irisRadius.toFixed(1)}% at 50% 50%)` : undefined,
        }}
      >
        <MidnightBokehLayer frame={f} startFrame={startF} bass={audio.bass} />

        <Camera3D {...camPose}>
          {/* Center Hero Polaroid orbiting gently in midnight space */}
          <Layer3D
            x={0}
            y={-30}
            z={20}
            rotateZ={Math.sin(local * 0.08) * 6 - 3}
            rotateY={Math.cos(local * 0.07) * 9}
          >
            <PolaroidCard
              photoIndex={heroPhotoIdx}
              width={410}
              height={485}
              caption={heroPhotoIdx === 1 ? 'your name. 4K' : 'NOW SHOWING'}
              badgeColor={PALETTE.mint}
              frame={f}
              enterFrame={startF}
              enterDur={20}
              vocalEnergy={audio.vocalEnergy}
            />
          </Layer3D>

          {/* 4 Orbiting Bold "NA" Explosions */}
          {naBeats.map((nb, idx) =>
            f >= nb.f - 4 ? (
              <Layer3D
                key={idx}
                x={nb.x}
                y={nb.y}
                z={nb.z}
                rotateZ={nb.rz}
                opacity={flowRange(f, everydayF + 8, 12, 1, 0.25, 'silkyEase')}
              >
                <AEText
                  text="NA"
                  frame={f}
                  start={nb.f}
                  dur={16}
                  animator="flip3D"
                  fontFamily="'Syne', sans-serif"
                  fontSize={nb.sz}
                  fontWeight={800}
                  color={idx % 2 === 0 ? PALETTE.white : 'rgba(255,255,255,0.88)'}
                  vocalEnergy={audio.vocalEnergy}
                />
              </Layer3D>
            ) : null
          )}

          {/* Giant Turquoise "EVERYDAY" */}
          {f >= everydayF - 4 && (
            <Layer3D x={0} y={295} z={90}>
              <div
                style={{
                  backgroundColor: 'rgba(11, 14, 26, 0.82)',
                  padding: '8px 24px',
                  borderRadius: 14,
                  border: `2px solid ${PALETTE.mint}`,
                  boxShadow: `0 0 36px rgba(56, 214, 199, 0.35)`,
                }}
              >
                <AEText
                  text="EVERYDAY"
                  frame={f}
                  start={everydayF}
                  dur={20}
                  animator="splitWipe"
                  fontFamily="'Syne', sans-serif"
                  fontSize={64}
                  fontWeight={800}
                  letterSpacing="0.04em"
                  color={PALETTE.mint}
                  accentColor={PALETTE.white}
                  vocalEnergy={audio.vocalEnergy}
                />
              </div>
            </Layer3D>
          )}
        </Camera3D>
      </AbsoluteFill>
    );
  };

  /** Reusable Perspective Grid Wall "STUCK on REPLAY" renderer */
  const renderGridWallAct = (
    startF: number,
    endF: number,
    camPose: ReturnType<typeof evaluateCameraRig>,
    flip: boolean,
    withRibbonWipe: boolean
  ) => {
    const enterOp = flowRange(f, startF, 12, 0, 1, 'silkyEase');
    const exitOp = flowRange(f, endF - 12, 12, 1, 0, 'silkyEase');
    const ribbonStart = endF - 24;
    const ribbonProg = withRibbonWipe ? flowRange(f, ribbonStart, 22, 0, 1, 'smoothInOut') : 0;

    return (
      <AbsoluteFill style={{ opacity: enterOp * exitOp }}>
        <PerspectiveGridWall frame={f} startFrame={startF} flip={flip} />

        <Camera3D {...camPose}>
          {/* Tiled 3D Polaroid Collage showcasing all 3 user photos */}
          <Layer3D x={-260} y={-420} z={-40} rotateZ={flip ? 11 : -11}>
            <PolaroidCard
              photoIndex={0}
              width={360}
              height={425}
              caption="CGV CINEMA"
              frame={f}
              enterFrame={startF}
              enterDur={20}
              vocalEnergy={audio.vocalEnergy}
            />
          </Layer3D>

          <Layer3D x={250} y={-320} z={-20} rotateZ={flip ? -9 : 9}>
            <PolaroidCard
              photoIndex={2}
              width={355}
              height={420}
              caption="your name."
              badgeColor={PALETTE.ink}
              frame={f}
              enterFrame={startF + 4}
              enterDur={20}
              vocalEnergy={audio.vocalEnergy}
            />
          </Layer3D>

          {/* Center Hero Polaroid slightly in front */}
          <Layer3D x={-45} y={40} z={55} rotateZ={flip ? -5 : 5}>
            <PolaroidCard
              photoIndex={1}
              width={420}
              height={495}
              caption="NOW SHOWING"
              badgeColor={PALETTE.mintDeep}
              frame={f}
              enterFrame={startF + 2}
              enterDur={22}
              vocalEnergy={audio.vocalEnergy}
            />
          </Layer3D>

          <Layer3D x={230} y={450} z={-10} rotateZ={flip ? 12 : -12}>
            <PolaroidCard
              photoIndex={0}
              width={350}
              height={415}
              caption="REPLAY • 01"
              frame={f}
              enterFrame={startF + 8}
              enterDur={20}
              vocalEnergy={audio.vocalEnergy}
            />
          </Layer3D>

          {/* Kinetic "STUCK on REPLAY" */}
          <Layer3D x={0} y={325} z={80} rotateZ={flip ? 2 : -2}>
            <AEText
              text="STUCK ON REPLAY"
              frame={f}
              start={startF + 16}
              dur={22}
              animator="inkHighlight"
              fontFamily="'Syne', sans-serif"
              fontSize={48}
              fontWeight={800}
              color={PALETTE.white}
              accentColor={PALETTE.ink}
              vocalEnergy={audio.vocalEnergy}
            />
          </Layer3D>

          {/* Echo "REPLAY" */}
          {f >= startF + 44 && (
            <Layer3D x={0} y={425} z={95}>
              <AEText
                text="REPLAY"
                frame={f}
                start={startF + 46}
                dur={18}
                animator="ghostConverge"
                fontFamily="'Syne', sans-serif"
                fontSize={68}
                fontWeight={800}
                color={PALETTE.mintDeep}
                strokeColor={PALETTE.ink}
                accentColor={PALETTE.mint}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>
          )}
        </Camera3D>

        {/* Reference-style Centered Horizontal Turquoise Ribbon Wipe Transition */}
        {withRibbonWipe && ribbonProg > 0.01 && (
          <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
            <div
              style={{
                position: 'absolute',
                left: `${flowRange(f, ribbonStart, 20, -110, 0, 'smoothInOut').toFixed(1)}%`,
                top: 660,
                width: '110%',
                height: 600,
                backgroundColor: PALETTE.white,
                borderTop: `34px solid ${PALETTE.mint}`,
                borderBottom: `34px solid ${PALETTE.mint}`,
                boxShadow: '0 20px 65px rgba(15,23,42,0.34)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span
                style={{
                  fontFamily: "'Syne', sans-serif",
                  fontSize: 82,
                  fontWeight: 800,
                  color: PALETTE.ink,
                  letterSpacing: '0.12em',
                }}
              >
                REPLAY
              </span>
            </div>
          </AbsoluteFill>
        )}
      </AbsoluteFill>
    );
  };

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.studioWhite }}>
      {/* Frame-locked Original Song Audio */}
      {projectData.jobId && projectData.audioAsset ? (
        <Audio src={jobAsset(projectData.jobId, projectData.audioAsset)} />
      ) : null}

      {/* ===================================================================== */}
      {/* ACT 1 (0.00s–6.06s / f0–f182): STUDIO WHITE + GEOMETRIC + POLAROIDS   */}
      {/* "That girl is a gun to my holster / She's runnin' through my mind"    */}
      {/* ===================================================================== */}
      {inAct1 && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 45%, #FFFFFF 0%, ${PALETTE.studioWhite} 58%, #DDE3EC 100%)`,
            opacity: flowRange(f, 178, 14, 1, 0, 'silkyEase'),
          }}
        >
          <Camera3D {...cam1}>
            {/* Geometric Studio Shapes around the "She's runnin'" zone (y ~ 360) */}
            <Layer3D
              x={290}
              y={-150}
              z={-120}
              scale={flowRange(f, 92, 24, 0, 1, 'spring')}
            >
              <div
                style={{
                  width: 310,
                  height: 310,
                  borderRadius: '50%',
                  backgroundColor: '#374151',
                  opacity: 0.85,
                }}
              />
            </Layer3D>

            <Layer3D
              x={260}
              y={660}
              z={-90}
              scale={flowRange(f, 98, 26, 0, 1, 'spring')}
            >
              <div
                style={{
                  width: 440,
                  height: 440,
                  borderRadius: '50%',
                  backgroundColor: PALETTE.mint,
                  opacity: 0.78,
                }}
              />
            </Layer3D>

            {/* Twin Vertical Pill Bars (reference graphic nod) */}
            <Layer3D
              x={-310}
              y={680}
              z={-40}
              opacity={flowRange(f, 102, 20, 0, 1, 'silkyEase')}
            >
              <div style={{ display: 'flex', gap: 22, alignItems: 'flex-end' }}>
                <div
                  style={{
                    width: 44,
                    height: flowRange(f, 102, 28, 0, 340, 'silkyEase'),
                    borderRadius: 99,
                    backgroundColor: PALETTE.ink,
                  }}
                />
                <div
                  style={{
                    width: 44,
                    height: flowRange(f, 108, 28, 0, 230, 'silkyEase'),
                    borderRadius: 99,
                    backgroundColor: PALETTE.ink,
                  }}
                />
              </div>
            </Layer3D>

            {/* Kinetic Word 1: "That" */}
            <Layer3D x={-240} y={120} z={40}>
              <AEText
                text="That"
                frame={f}
                start={12}
                dur={20}
                exitFrame={96}
                animator="charWave"
                fontFamily="'Syne', sans-serif"
                fontSize={96}
                fontWeight={800}
                color={PALETTE.mint}
                strokeColor={PALETTE.ink}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>

            {/* Kinetic Word 2: "girl" */}
            <Layer3D x={220} y={40} z={70} rotateZ={-4}>
              <AEText
                text="girl"
                frame={f}
                start={24}
                dur={20}
                exitFrame={96}
                animator="flip3D"
                fontFamily="'Syne', sans-serif"
                fontSize={108}
                fontWeight={800}
                color={PALETTE.ink}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>

            {/* Kinetic Word 3: "is a gun" */}
            <Layer3D x={-160} y={-120} z={85}>
              <AEText
                text="is a gun"
                frame={f}
                start={42}
                dur={20}
                exitFrame={98}
                animator="splitWipe"
                fontFamily="'Space Grotesk', sans-serif"
                fontSize={82}
                fontWeight={700}
                color={PALETTE.ink}
                accentColor={PALETTE.mint}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>

            {/* Kinetic Word 4: "to my holster" */}
            <Layer3D x={200} y={-140} z={95}>
              <AEText
                text="to my holster"
                frame={f}
                start={62}
                dur={22}
                exitFrame={100}
                animator="inkHighlight"
                fontFamily="'Space Grotesk', sans-serif"
                fontSize={64}
                fontWeight={700}
                color={PALETTE.ink}
                accentColor={PALETTE.mint}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>

            {/* "She's runnin' / through / My mind / all day" + Polaroids of User Photos */}
            <Layer3D x={-195} y={240} z={45}>
              <AEText
                text="She's runnin'"
                frame={f}
                start={100}
                dur={22}
                animator="focusDrift"
                fontFamily="'Playfair Display', serif"
                fontStyle="italic"
                fontSize={54}
                fontWeight={700}
                color={PALETTE.ink}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>

            <Layer3D x={-205} y={325} z={52}>
              <AEText
                text="through"
                frame={f}
                start={116}
                dur={20}
                animator="charWave"
                fontFamily="'Syne', sans-serif"
                fontSize={56}
                fontWeight={800}
                color={PALETTE.mintDeep}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>

            <Layer3D x={-195} y={415} z={60}>
              <AEText
                text="My mind"
                frame={f}
                start={128}
                dur={20}
                animator="flip3D"
                fontFamily="'Syne', sans-serif"
                fontSize={60}
                fontWeight={800}
                color={PALETTE.ink}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>

            <Layer3D x={-200} y={505} z={68}>
              <AEText
                text="all day"
                frame={f}
                start={142}
                dur={20}
                animator="inkHighlight"
                fontFamily="'Syne', sans-serif"
                fontSize={56}
                fontWeight={800}
                color={PALETTE.white}
                accentColor={PALETTE.mintDeep}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>

            {/* User Photo Polaroid Stack on the right side (just like reference 0:04-0:05!) */}
            {f >= 108 && (
              <Layer3D x={210} y={420} z={45} rotateZ={10}>
                <PolaroidCard
                  photoIndex={0}
                  width={360}
                  height={425}
                  caption="NOW SHOWING"
                  frame={f}
                  enterFrame={110}
                  enterDur={22}
                  vocalEnergy={audio.vocalEnergy}
                />
              </Layer3D>
            )}

            {f >= 126 && (
              <Layer3D x={265} y={625} z={20} rotateZ={-8}>
                <PolaroidCard
                  photoIndex={1}
                  width={330}
                  height={390}
                  caption="your name."
                  badgeColor={PALETTE.ink}
                  frame={f}
                  enterFrame={128}
                  enterDur={22}
                  vocalEnergy={audio.vocalEnergy}
                />
              </Layer3D>
            )}

            {/* Diagonal Polaroid swoop into Chorus 1 ("ayy!") */}
            {f >= 152 && (
              <Layer3D x={60} y={910} z={90} rotateZ={-18}>
                <PolaroidCard
                  photoIndex={2}
                  width={390}
                  height={460}
                  caption="CGV • 4K"
                  badgeColor={PALETTE.mint}
                  frame={f}
                  enterFrame={154}
                  enterDur={20}
                  vocalEnergy={audio.vocalEnergy}
                />
              </Layer3D>
            )}
          </Camera3D>
        </AbsoluteFill>
      )}

      {/* ===================================================================== */}
      {/* ACT 2A (6.06s–8.71s / f182–f261): MELODY + MUSIC STAFF + STRIPES      */}
      {/* ===================================================================== */}
      {inMelody1 && renderMelodyAct(180, 224, 266, 0, false)}

      {/* ===================================================================== */}
      {/* ACT 2B (8.71s–11.38s / f261–f341): 3D POLAROID GALLERY ON WHITE       */}
      {/* "That I can't keep out, got me singin' like"                          */}
      {/* ===================================================================== */}
      {inGallery1 && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 50%, #FFFFFF 0%, ${PALETTE.studioWhite} 70%, #E2E8F0 100%)`,
            opacity:
              flowRange(f, 256, 12, 0, 1, 'silkyEase') *
              flowRange(f, 336, 12, 1, 0, 'silkyEase'),
          }}
        >
          <Camera3D {...camGal1}>
            {/* Center Hero Polaroid */}
            <Layer3D x={0} y={0} z={40} rotateZ={-4}>
              <PolaroidCard
                photoIndex={0}
                width={410}
                height={485}
                caption="NOW SHOWING"
                frame={f}
                enterFrame={258}
                enterDur={20}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>

            {/* Upper-Left Polaroid */}
            <Layer3D x={-260} y={-340} z={-10} rotateZ={9}>
              <PolaroidCard
                photoIndex={1}
                width={355}
                height={420}
                caption="your name. 4K"
                badgeColor={PALETTE.ink}
                frame={f}
                enterFrame={266}
                enterDur={22}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>

            {/* Lower-Right Polaroid */}
            <Layer3D x={255} y={320} z={20} rotateZ={-8}>
              <PolaroidCard
                photoIndex={2}
                width={365}
                height={430}
                caption="CGV CINEMA"
                badgeColor={PALETTE.mintDeep}
                frame={f}
                enterFrame={276}
                enterDur={22}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>

            {/* Minimal clean lyric accent */}
            <Layer3D x={-170} y={-620} z={80}>
              <AEText
                text="can't keep out"
                frame={f}
                start={282}
                dur={20}
                animator="typewriter"
                fontFamily="'JetBrains Mono', monospace"
                fontSize={34}
                fontWeight={700}
                color={PALETTE.ink}
                accentColor={PALETTE.mintDeep}
              />
            </Layer3D>

            <Layer3D x={150} y={610} z={85}>
              <AEText
                text="singin' like"
                frame={f}
                start={306}
                dur={20}
                animator="focusDrift"
                fontFamily="'Playfair Display', serif"
                fontStyle="italic"
                fontSize={58}
                fontWeight={700}
                color={PALETTE.ink}
              />
            </Layer3D>
          </Camera3D>
        </AbsoluteFill>
      )}

      {/* ===================================================================== */}
      {/* ACT 3 (11.38s–13.98s / f341–f419): MIDNIGHT BOKEH DROP 1              */}
      {/* "Na na na na, everyday"                                               */}
      {/* ===================================================================== */}
      {inDrop1 && renderMidnightDrop(341, 424, camDrop1, 1, false)}

      {/* ===================================================================== */}
      {/* ACT 4 (13.98s–16.58s / f419–f497): PERSPECTIVE GRID WALL 1            */}
      {/* "It's like my iPod's stuck on replay, replay"                         */}
      {/* ===================================================================== */}
      {inGrid1 && renderGridWallAct(419, 502, camGrid1, false, true)}

      {/* ===================================================================== */}
      {/* ACT 5A (16.58s–19.23s / f497–f577): CHORUS 2 MELODY + STRIPES         */}
      {/* ===================================================================== */}
      {inMelody2 && renderMelodyAct(495, 540, 580, 2, true)}

      {/* ===================================================================== */}
      {/* ACT 5B (19.23s–21.87s / f577–f656): 3D POLAROID SHOWCASE 2            */}
      {/* (Clean photo-first breathing moment before Drop 2!)                   */}
      {/* ===================================================================== */}
      {inGallery2 && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 50%, #FFFFFF 0%, ${PALETTE.studioWhite} 72%, #E2E8F0 100%)`,
            opacity:
              flowRange(f, 574, 12, 0, 1, 'silkyEase') *
              flowRange(f, 654, 12, 1, 0, 'silkyEase'),
          }}
        >
          <Camera3D {...camGal2}>
            <Layer3D x={200} y={-260} z={45} rotateZ={7}>
              <PolaroidCard
                photoIndex={2}
                width={395}
                height={465}
                caption="your name. 4K"
                badgeColor={PALETTE.mintDeep}
                frame={f}
                enterFrame={576}
                enterDur={20}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>

            <Layer3D x={-215} y={200} z={65} rotateZ={-7}>
              <PolaroidCard
                photoIndex={0}
                width={405}
                height={475}
                caption="NOW SHOWING"
                badgeColor={PALETTE.ink}
                frame={f}
                enterFrame={592}
                enterDur={22}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>

            <Layer3D x={20} y={-20} z={-40} rotateZ={-3}>
              <PolaroidCard
                photoIndex={1}
                width={340}
                height={400}
                caption="CGV • 02"
                badgeColor={PALETTE.mint}
                frame={f}
                enterFrame={584}
                enterDur={22}
                vocalEnergy={audio.vocalEnergy}
              />
            </Layer3D>

            {/* Subtle vocal cue right before the iris drop */}
            <Layer3D x={0} y={560} z={110}>
              <AEText
                text="got me singin' like"
                frame={f}
                start={616}
                dur={20}
                animator="focusDrift"
                fontFamily="'Playfair Display', serif"
                fontStyle="italic"
                fontSize={52}
                fontWeight={700}
                color={PALETTE.ink}
              />
            </Layer3D>
          </Camera3D>
        </AbsoluteFill>
      )}

      {/* ===================================================================== */}
      {/* ACT 6 (21.87s–24.52s / f656–f736): MIDNIGHT BOKEH DROP 2 (IRIS!)      */}
      {/* "Na na na na, everyday"                                               */}
      {/* ===================================================================== */}
      {inDrop2 && renderMidnightDrop(656, 740, camDrop2, 2, true)}

      {/* ===================================================================== */}
      {/* ACT 7 (24.52s–27.17s / f736–f815): PERSPECTIVE GRID WALL 2            */}
      {/* "It's like my iPod's stuck on replay, replay"                         */}
      {/* ===================================================================== */}
      {inGrid2 && renderGridWallAct(736, 822, camGrid2, true, false)}

      {/* ===================================================================== */}
      {/* ACT 8 (27.17s–30.72s / f815–f922): DREAMY MIDNIGHT CINEMA OUTRO       */}
      {/* "I can be your melody..."                                             */}
      {/* ===================================================================== */}
      {inOutro && (
        <AbsoluteFill
          style={{
            background: `linear-gradient(155deg, #272B3B 0%, ${PALETTE.midnight} 55%, #05070E 100%)`,
            opacity: flowRange(f, 812, 18, 0, 1, 'silkyEase'),
          }}
        >
          {/* Warm top-left cinematic lens flare matching reference outro */}
          <div
            style={{
              position: 'absolute',
              left: -160,
              top: -160,
              width: 680,
              height: 680,
              borderRadius: '50%',
              background:
                'radial-gradient(circle, rgba(251,191,36,0.42) 0%, rgba(251,191,36,0.14) 42%, rgba(11,14,26,0) 74%)',
              opacity: flowRange(f, 875, 42, 1, 0.15, 'silkyEase'),
            }}
          />

          <Camera3D
            zoomZ={flowRange(f, 815, 105, 0, 90, 'silkyEase')}
            rotateZ={flowRange(f, 815, 105, -2, 1.5, 'silkyEase')}
          >
            {/* Floating translucent Polaroid triptych echo in the background */}
            <Layer3D
              x={0}
              y={-260}
              z={-90}
              rotateZ={-4}
              opacity={flowRange(f, 818, 22, 0, 0.42, 'silkyEase') * flowRange(f, 875, 38, 1, 0, 'silkyEase')}
            >
              <PolaroidCard
                photoIndex={1}
                width={310}
                height={365}
                caption="NOW SHOWING"
                frame={f}
                enterFrame={818}
                shadow={false}
              />
            </Layer3D>

            {/* Glowing Outro Title */}
            <Layer3D x={0} y={40} z={40}>
              <div style={{ filter: 'drop-shadow(0 0 24px rgba(255,255,255,0.42))' }}>
                <AEText
                  text="REPLAY"
                  frame={f}
                  start={824}
                  dur={28}
                  exitFrame={880}
                  exitDur={34}
                  animator="focusDrift"
                  fontFamily="'Syne', sans-serif"
                  fontSize={104}
                  fontWeight={800}
                  letterSpacing="0.16em"
                  color={PALETTE.white}
                  vocalEnergy={audio.vocalEnergy}
                />
              </div>
            </Layer3D>

            <Layer3D x={0} y={145} z={50}>
              <AEText
                text="NOW SHOWING"
                frame={f}
                start={838}
                dur={24}
                exitFrame={880}
                exitDur={30}
                animator="typewriter"
                fontFamily="'JetBrains Mono', monospace"
                fontSize={28}
                fontWeight={500}
                letterSpacing="0.28em"
                color={PALETTE.mint}
                accentColor={PALETTE.white}
              />
            </Layer3D>
          </Camera3D>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
