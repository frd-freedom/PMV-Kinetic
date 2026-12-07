import React from 'react';
import { flowRange } from './graph';

export type AETextAnimator =
  | 'charWave'
  | 'focusDrift'
  | 'flip3D'
  | 'ghostConverge'
  | 'inkHighlight'
  | 'splitWipe'
  | 'typewriter';

export interface AETextProps {
  text: string;
  frame: number;
  /** Vocal onset frame when this text animation lands (smooth ease-in starts slightly earlier). */
  start: number;
  /** Total smooth animation duration in frames (default 26). */
  dur?: number;
  /** Pro After Effects Text Animator mode — match this to the song's mood & vocal delivery! */
  animator?: AETextAnimator;
  /** Optional frame when the text softly exits (omit to keep visible). */
  exitFrame?: number;
  exitDur?: number;
  /** Per-character stagger in frames for charWave / flip3D / typewriter (default 1.8). */
  stagger?: number;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  fontStyle?: 'normal' | 'italic';
  color?: string;
  accentColor?: string;
  letterSpacing?: string;
  strokeOnly?: boolean;
  strokeColor?: string;
  /** Optional subtle vocal energy (0..1) from useAudioSync to let typography gently breathe. */
  vocalEnergy?: number;
}

/**
 * Pro After Effects Expressive Text Animator Primitives (v5.3).
 * All 7 animators use v5.2 Velvet Ease-In / Ease-Out curves (`silkyEase`, `smoothInOut`, `spring`)
 * with zero harsh frame-1 snaps!
 *
 * Mood pairing guide:
 * - Dreamy / R&B / Emotional : 'focusDrift', 'ghostConverge'
 * - Playful / Editorial / Pop: 'charWave', 'inkHighlight', 'typewriter'
 * - Bold / Dramatic / Chorus : 'flip3D', 'splitWipe'
 */
export const AEText: React.FC<AETextProps> = ({
  text,
  frame,
  start,
  dur = 26,
  animator = 'charWave',
  exitFrame,
  exitDur = 16,
  stagger = 1.8,
  fontFamily = "'Syne', sans-serif",
  fontSize = 70,
  fontWeight = 800,
  fontStyle = 'normal',
  color = '#141316',
  accentColor = '#D92B2B',
  letterSpacing = '-0.02em',
  strokeOnly = false,
  strokeColor = '#141316',
  vocalEnergy = 0,
}) => {
  const s = Math.max(0, start - 4);
  const exitOp = exitFrame !== undefined ? flowRange(frame, exitFrame, exitDur, 1, 0, 'silkyEase') : 1;
  const exitY = exitFrame !== undefined ? flowRange(frame, exitFrame, exitDur, 0, -24, 'silkyEase') : 0;
  if (exitOp <= 0.005) return null;

  const baseTextStyle: React.CSSProperties = {
    fontFamily,
    fontSize,
    fontWeight,
    fontStyle,
    lineHeight: 1.0,
    letterSpacing,
    color: strokeOnly ? 'transparent' : color,
    WebkitTextStroke: strokeOnly ? `2.5px ${strokeColor}` : undefined,
    whiteSpace: 'nowrap',
  };

  const breathScale = 1 + vocalEnergy * 0.028;

  // 1. CHAR WAVE — Per-character silky vertical arc + micro tilt + scale settle (classic AE Range Selector!)
  if (animator === 'charWave') {
    const chars = Array.from(text);
    return (
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'baseline',
          overflow: 'hidden',
          padding: '16px 14px',
          opacity: exitOp,
          transform: `translateY(${exitY.toFixed(1)}px) scale(${breathScale.toFixed(4)})`,
        }}
      >
        {chars.map((ch, idx) => {
          const cs = s + idx * stagger;
          const y = flowRange(frame, cs, dur, 95, 0, 'silkyEase');
          const rot = flowRange(frame, cs, dur, idx % 2 === 0 ? -12 : 12, 0, 'silkyEase');
          const sc = flowRange(frame, cs, dur, 0.78, 1, 'silkyEase');
          const op = flowRange(frame, cs, Math.min(14, dur), 0, 1, 'silkyEase');
          return (
            <span
              key={idx}
              style={{
                ...baseTextStyle,
                display: 'inline-block',
                transform: `translateY(${y.toFixed(1)}%) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`,
                opacity: op,
                minWidth: ch === ' ' ? `${Math.round(fontSize * 0.3)}px` : undefined,
              }}
            >
              {ch === ' ' ? '\u00A0' : ch}
            </span>
          );
        })}
      </div>
    );
  }

  // 2. FOCUS DRIFT — Dreamy cinematic rack-focus blur (12px -> 0) + silky letter-spacing squeeze (R&B / soul!)
  if (animator === 'focusDrift') {
    const blur = flowRange(frame, s, dur + 4, 13, 0, 'silkyEase');
    const trackEm = flowRange(frame, s, dur + 8, 0.28, 0, 'silkyEase');
    const sc = flowRange(frame, s, dur + 6, 1.14, 1, 'silkyEase') * breathScale;
    const op = flowRange(frame, s, Math.min(18, dur), 0, 1, 'silkyEase');
    return (
      <div
        style={{
          ...baseTextStyle,
          display: 'inline-block',
          padding: '12px 18px',
          opacity: op * exitOp,
          letterSpacing: `calc(${letterSpacing} + ${trackEm.toFixed(4)}em)`,
          transform: `translateY(${exitY.toFixed(1)}px) scale(${sc.toFixed(4)})`,
          filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined,
        }}
      >
        {text}
      </div>
    );
  }

  // 3. FLIP 3D — Per-character 3D X-axis hinge unfold (rotateX -86° -> 0°) with silky ease-in/out!
  if (animator === 'flip3D') {
    const chars = Array.from(text);
    return (
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'baseline',
          padding: '14px 14px',
          perspective: '720px',
          opacity: exitOp,
          transform: `translateY(${exitY.toFixed(1)}px) scale(${breathScale.toFixed(4)})`,
        }}
      >
        {chars.map((ch, idx) => {
          const cs = s + idx * stagger;
          const rx = flowRange(frame, cs, dur, -86, 0, 'silkyEase');
          const ty = flowRange(frame, cs, dur, 26, 0, 'silkyEase');
          const op = flowRange(frame, cs, Math.min(12, dur), 0, 1, 'silkyEase');
          return (
            <span
              key={idx}
              style={{
                ...baseTextStyle,
                display: 'inline-block',
                transformOrigin: '50% 80%',
                transform: `translateY(${ty.toFixed(1)}px) rotateX(${rx.toFixed(1)}deg)`,
                opacity: op,
                minWidth: ch === ' ' ? `${Math.round(fontSize * 0.3)}px` : undefined,
              }}
            >
              {ch === ' ' ? '\u00A0' : ch}
            </span>
          );
        })}
      </div>
    );
  }

  // 4. GHOST CONVERGE — 2 airy outline echo layers glide from ±46px & converge cleanly into the solid hero word!
  if (animator === 'ghostConverge') {
    const spread = flowRange(frame, s, dur + 4, 52, 0, 'smoothInOut');
    const ghostOp = flowRange(frame, s, dur + 6, 0.72, 0, 'silkyEase');
    const mainOp = flowRange(frame, s + 3, Math.min(16, dur), 0, 1, 'silkyEase');
    const mainSc = flowRange(frame, s, dur, 0.9, 1, 'silkyEase') * breathScale;
    const outlineCol = strokeColor === '#141316' && color !== '#141316' ? color : strokeColor;
    return (
      <div
        style={{
          position: 'relative',
          display: 'inline-block',
          padding: '16px 20px',
          opacity: exitOp,
          transform: `translateY(${exitY.toFixed(1)}px)`,
        }}
      >
        {ghostOp > 0.02 && (
          <>
            <div
              style={{
                ...baseTextStyle,
                position: 'absolute',
                left: 20,
                top: 16,
                color: 'transparent',
                WebkitTextStroke: `2px ${accentColor}`,
                opacity: ghostOp * 0.65,
                transform: `translateY(${(-spread).toFixed(1)}px) scale(${(1 + spread * 0.002).toFixed(3)})`,
                pointerEvents: 'none',
              }}
            >
              {text}
            </div>
            <div
              style={{
                ...baseTextStyle,
                position: 'absolute',
                left: 20,
                top: 16,
                color: 'transparent',
                WebkitTextStroke: `2px ${outlineCol}`,
                opacity: ghostOp * 0.55,
                transform: `translateY(${spread.toFixed(1)}px) scale(${(1 + spread * 0.002).toFixed(3)})`,
                pointerEvents: 'none',
              }}
            >
              {text}
            </div>
          </>
        )}
        <div
          style={{
            ...baseTextStyle,
            opacity: mainOp,
            transform: `scale(${mainSc.toFixed(4)})`,
          }}
        >
          {text}
        </div>
      </div>
    );
  }

  // 5. INK HIGHLIGHT — Smooth velvet color-block wipe expands behind the text while text clips cleanly inside!
  if (animator === 'inkHighlight') {
    const barW = flowRange(frame, s, dur, 0, 100, 'smoothInOut');
    const textClip = flowRange(frame, s + 4, dur - 2, 100, 0, 'silkyEase');
    const op = flowRange(frame, s, 10, 0, 1, 'silkyEase');
    return (
      <div
        style={{
          position: 'relative',
          display: 'inline-block',
          padding: '14px 28px',
          opacity: op * exitOp,
          transform: `translateY(${exitY.toFixed(1)}px) scale(${breathScale.toFixed(4)})`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 4,
            bottom: 4,
            width: `${barW.toFixed(2)}%`,
            backgroundColor: accentColor,
            borderRadius: 10,
          }}
        />
        <div
          style={{
            ...baseTextStyle,
            position: 'relative',
            clipPath: `inset(0 ${textClip.toFixed(2)}% 0 0)`,
          }}
        >
          {text}
        </div>
      </div>
    );
  }

  // 6. SPLIT WIPE — Center glowing accent hairline parts smoothly to reveal crisp kinetic text!
  if (animator === 'splitWipe') {
    const open = flowRange(frame, s, dur, 50, 0, 'smoothInOut');
    const lineOp = flowRange(frame, s, 8, 0, 1, 'silkyEase') * flowRange(frame, s + dur - 8, 10, 1, 0, 'silkyEase');
    const trackEm = flowRange(frame, s, dur + 6, 0.14, 0, 'silkyEase');
    return (
      <div
        style={{
          position: 'relative',
          display: 'inline-block',
          padding: '14px 18px',
          opacity: exitOp,
          transform: `translateY(${exitY.toFixed(1)}px) scale(${breathScale.toFixed(4)})`,
        }}
      >
        <div
          style={{
            ...baseTextStyle,
            letterSpacing: `calc(${letterSpacing} + ${trackEm.toFixed(4)}em)`,
            clipPath: `inset(0 ${open.toFixed(2)}% 0 ${open.toFixed(2)}%)`,
          }}
        >
          {text}
        </div>
        {lineOp > 0.02 && (
          <div
            style={{
              position: 'absolute',
              left: `${open.toFixed(1)}%`,
              right: `${open.toFixed(1)}%`,
              bottom: 6,
              height: 4,
              borderRadius: 99,
              backgroundColor: accentColor,
              opacity: lineOp,
            }}
          />
        )}
      </div>
    );
  }

  // 7. TYPEWRITER — Crisp rhythmic typing with smooth easing cadence + glowing blinking caret!
  const chars = Array.from(text);
  const typeProg = flowRange(frame, s, Math.max(12, dur), 0, chars.length, 'silkyEase');
  const visibleCount = Math.min(chars.length, Math.max(0, Math.round(typeProg)));
  const cursorOn = Math.floor(frame / 7) % 2 === 0 && frame >= s;
  const op = flowRange(frame, s, 8, 0, 1, 'silkyEase');
  return (
    <div
      style={{
        ...baseTextStyle,
        display: 'inline-flex',
        alignItems: 'center',
        padding: '10px 14px',
        opacity: op * exitOp,
        transform: `translateY(${exitY.toFixed(1)}px)`,
      }}
    >
      <span>{chars.slice(0, visibleCount).join('')}</span>
      <span
        style={{
          display: 'inline-block',
          width: Math.max(4, Math.round(fontSize * 0.08)),
          height: Math.round(fontSize * 0.92),
          marginLeft: 6,
          borderRadius: 2,
          backgroundColor: accentColor,
          opacity: cursorOn ? 1 : 0.15,
        }}
      />
    </div>
  );
};
