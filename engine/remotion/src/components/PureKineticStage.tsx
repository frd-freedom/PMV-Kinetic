import React, { useMemo } from 'react';
import { ScenePlan, StylePreset } from '../types/storyboard';
import { Camera3DState } from '../motion/camera3d';
import { aeLiquidOut, cubicBezier, dampedSpring } from '../motion/easing';
import { layoutKineticWords, PlacedKineticWord } from '../motion/kineticLayout';
import { LyricIllustration } from './LyricIllustrations';

interface PureKineticStageProps {
  scene: ScenePlan;
  style: StylePreset;
  cameraState: Camera3DState;
  localFrame: number;
  fps: number;
  inverted: boolean;
}

/**
 * Pure After Effects Kinetic Typography + Animated Semantic Illustration Stage (NO Photo Required!)
 * - Places every sung word in true 3D space matching `evaluateWordFocusedCamera` so the
 *   3D camera physically flies/zooms/rolls to EVERY word on exact vocal timestamps & beats!
 * - Renders pro AE text animators (mask-rise, per-char elastic stagger, 3D rotateX flip, tracking squeeze)
 *   + self-drawing curved vector connectors + animated semantic illustrations ("eyes", "heart", etc.)!
 */
export const PureKineticStage: React.FC<PureKineticStageProps> = ({
  scene,
  style,
  cameraState,
  localFrame,
  fps,
  inverted,
}) => {
  const localSec = localFrame / fps;
  const pal = style.palette;
  const onDark =
    inverted ||
    pal.canvas.toLowerCase().startsWith('#0') ||
    pal.canvas.toLowerCase().startsWith('#1');

  const ink = onDark ? '#FFFFFF' : pal.ink;
  const { placed } = useMemo(() => layoutKineticWords(scene), [scene]);

  let activeIdx = 0;
  for (let i = 0; i < placed.length; i++) {
    if (localSec >= placed[i].word.startSec - 0.06) activeIdx = i;
  }

  const renderAnimatedWord = (item: PlacedKineticWord) => {
    const dt = localSec - item.word.startSec;
    if (dt < -0.05) return null;
    const t = Math.max(0, dt);

    const isActive = item.index === activeIdx;
    const isPast = item.index < activeIdx;
    const distFromActive = Math.abs(item.index - activeIdx);

    // Subtle real Depth-of-Field blur on distant past words so active sung word pops razor-sharp!
    const dofPx = isActive ? 0 : Math.min(4.2, distFromActive * 1.4);
    const wordOpacity = isActive ? 1 : isPast ? Math.max(0.32, 0.82 - distFromActive * 0.18) : 0.9;

    const baseTextStyle: React.CSSProperties = {
      fontFamily:
        item.variant === 'italic'
          ? `'${style.typography.serifFont}', serif`
          : item.variant === 'accent' || item.variant === 'pill'
          ? `'${style.typography.displayFont}', sans-serif`
          : `'${style.typography.sansFont}', sans-serif`,
      fontStyle: item.variant === 'italic' ? 'italic' : 'normal',
      fontSize: item.fontSize,
      fontWeight: 800,
      lineHeight: 0.98,
      letterSpacing: '-0.03em',
      whiteSpace: 'nowrap',
      textTransform: item.word.emphasis ? 'uppercase' : 'none',
      color:
        item.variant === 'outline'
          ? 'transparent'
          : item.variant === 'pill'
          ? '#FFFFFF'
          : item.variant === 'accent'
          ? pal.accent
          : ink,
      WebkitTextStroke: item.variant === 'outline' ? `3.5px ${ink}` : undefined,
      backgroundColor: item.variant === 'pill' ? pal.accent : 'transparent',
      padding: item.variant === 'pill' ? '12px 34px' : '4px 8px',
      borderRadius: item.variant === 'pill' ? 18 : 0,
      boxShadow: item.variant === 'pill' ? `0 18px 40px ${pal.accent}55` : undefined,
      textShadow:
        item.variant !== 'outline' && item.variant !== 'pill'
          ? onDark
            ? `0 10px 30px rgba(0,0,0,0.45)`
            : `0 8px 22px rgba(0,0,0,0.08)`
          : undefined,
    };

    let innerContent: React.ReactNode;

    switch (item.animator) {
      /** 1. AE Clip-Mask Baseline Rise + Subtle Skew Settle */
      case 'mask-rise': {
        const p = aeLiquidOut(Math.min(1, t / 0.36));
        innerContent = (
          <div style={{ overflow: 'hidden', padding: '10px 14px' }}>
            <div
              style={{
                ...baseTextStyle,
                transform: `translateY(${((1 - p) * 125).toFixed(1)}%) skewY(${((1 - p) * 7).toFixed(2)}deg)`,
              }}
            >
              {item.word.text}
            </div>
          </div>
        );
        break;
      }

      /** 2. Per-Character Elastic Stagger Pop (true AE Text Animator Range Selector!) */
      case 'char-spring': {
        const chars = Array.from(item.word.text);
        innerContent = (
          <div style={{ ...baseTextStyle, display: 'inline-flex', alignItems: 'baseline' }}>
            {chars.map((ch, ci) => {
              const ct = Math.max(0, t - ci * 0.025);
              const sp = dampedSpring(Math.min(1, ct / 0.42), 210, 13.5, 0.86);
              // Organic squash-and-stretch during spring pop
              const sx = 0.72 + sp * 0.28;
              const sy = 1.24 - sp * 0.24;
              return (
                <span
                  key={ci}
                  style={{
                    display: 'inline-block',
                    transform: `translateY(${((1 - sp) * 48).toFixed(1)}px) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`,
                    opacity: Math.min(1, ct * 14),
                  }}
                >
                  {ch === ' ' ? '\u00A0' : ch}
                </span>
              );
            })}
          </div>
        );
        break;
      }

      /** 3. 3D Perspective Flip-In */
      case 'flip-3d': {
        const p = aeLiquidOut(Math.min(1, t / 0.38));
        innerContent = (
          <div
            style={{
              ...baseTextStyle,
              transformOrigin: '50% 80%',
              transform: `perspective(800px) rotateX(${((1 - p) * -82).toFixed(1)}deg) translateY(${((1 - p) * 28).toFixed(1)}px)`,
              opacity: Math.min(1, p * 2.2),
            }}
          >
            {item.word.text}
          </div>
        );
        break;
      }

      /** 4. Tracking Squeeze-to-Settle + Highlighter Wipe */
      case 'tracking-squeeze':
      default: {
        const p = cubicBezier(0.12, 0.98, 0.16, 1.0, Math.min(1, t / 0.40));
        const trackEm = -0.025 + (1 - p) * 0.28;
        innerContent = (
          <div style={{ position: 'relative', display: 'inline-block' }}>
            {item.word.emphasis && item.variant !== 'pill' && (
              <div
                style={{
                  position: 'absolute',
                  left: -8,
                  right: -8,
                  top: '14%',
                  bottom: '10%',
                  backgroundColor: pal.highlight,
                  borderRadius: 10,
                  transformOrigin: 'left center',
                  transform: `scaleX(${p.toFixed(3)}) rotate(-1.2deg)`,
                  zIndex: 0,
                }}
              />
            )}
            <div
              style={{
                ...baseTextStyle,
                position: 'relative',
                zIndex: 1,
                color: item.word.emphasis && item.variant !== 'pill' ? '#141418' : baseTextStyle.color,
                letterSpacing: `${trackEm.toFixed(3)}em`,
                opacity: Math.min(1, p * 2.4),
              }}
            >
              {item.word.text}
            </div>
          </div>
        );
        break;
      }
    }

    const driftY = Math.sin(t * 2.1 + item.index) * 5;

    return (
      <React.Fragment key={item.index}>
        {/* Placed 3D Word */}
        <div
          style={{
            position: 'absolute',
            left: 540,
            top: 960,
            transform: `translate(-50%, -50%) translate3d(${(item.x + cameraState.lagX * 0.6).toFixed(1)}px, ${(
              item.y +
              driftY +
              cameraState.lagY * 0.6
            ).toFixed(1)}px, ${item.z}px) rotateY(${item.rotateY}deg) rotateZ(${item.rotateZ}deg)`,
            transformStyle: 'preserve-3d',
            opacity: wordOpacity,
            filter: dofPx > 0.25 ? `blur(${dofPx.toFixed(1)}px)` : undefined,
          }}
        >
          {innerContent}
        </div>

        {/* Animated Semantic Illustration paired directly with its trigger keyword! */}
        {item.illustration && (
          <div
            style={{
              position: 'absolute',
              left: 540,
              top: 960,
              transform: `translate(-50%, -50%) translate3d(${(
                item.x +
                (item.illusOffsetX ?? 230) +
                cameraState.lagX
              ).toFixed(1)}px, ${(
                item.y +
                (item.illusOffsetY ?? -65) +
                cameraState.lagY
              ).toFixed(1)}px, ${item.z + 35}px) rotateZ(${item.rotateZ}deg)`,
              transformStyle: 'preserve-3d',
              opacity: isActive ? 1 : Math.max(0.35, wordOpacity),
              filter: dofPx > 0.4 ? `blur(${(dofPx * 0.7).toFixed(1)}px)` : undefined,
            }}
          >
            <LyricIllustration
              type={item.illustration}
              ageSec={t}
              vocalEnergy={cameraState.vocalEnergy}
              accent={pal.accent}
              accent2={pal.accentSecondary}
              highlight={pal.highlight}
              ink={ink}
              size={205}
            />
          </div>
        )}
      </React.Fragment>
    );
  };

  return (
    <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', pointerEvents: 'none' }}>
      {/* Self-drawing curved vector connector paths between consecutive words (yvrtify / zeemo DNA!) */}
      <svg
        width="2400"
        height="3200"
        viewBox="-1200 -1600 2400 3200"
        style={{
          position: 'absolute',
          left: 540 - 1200,
          top: 960 - 1600,
          overflow: 'visible',
          transform: 'translateZ(-15px)',
        }}
      >
        {placed.slice(1).map((curr, i) => {
          const prev = placed[i];
          const dt = localSec - curr.word.startSec;
          if (dt < -0.04) return null;
          const drawP = aeLiquidOut(Math.min(1, Math.max(0, dt) / 0.38));
          const mx = (prev.x + curr.x) * 0.5 + (i % 2 === 0 ? 75 : -75);
          const my = (prev.y + curr.y) * 0.5 - 35;
          const pathLen = Math.hypot(curr.x - prev.x, curr.y - prev.y) * 1.35 + 40;
          return (
            <path
              key={i}
              d={`M ${prev.x} ${prev.y} Q ${mx} ${my} ${curr.x} ${curr.y}`}
              fill="none"
              stroke={pal.accent}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={pathLen}
              strokeDashoffset={(1 - drawP) * pathLen}
              opacity={Math.max(0.14, 0.55 - Math.abs(curr.index - activeIdx) * 0.16)}
            />
          );
        })}
      </svg>

      {/* All 3D Placed Words + Animated Semantic Illustrations */}
      {placed.map((item) => renderAnimatedWord(item))}
    </div>
  );
};
