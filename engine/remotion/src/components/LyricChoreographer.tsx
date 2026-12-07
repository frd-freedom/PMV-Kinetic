import React from 'react';
import { LyricLine, LyricStyle, ScenePlan, SpatialTransform, StylePreset } from '../types/storyboard';
import { Camera3DState } from '../motion/camera3d';
import { cubicBezier, evalEasing } from '../motion/easing';

interface LyricChoreographerProps {
  scene: ScenePlan;
  style: StylePreset;
  cameraState: Camera3DState;
  textPos: SpatialTransform;
  localFrame: number;
  fps: number;
  inverted: boolean;
}

/**
 * Word-Level Kinetic Lyric Engine (v2.0)
 * Animates REAL sung lyrics word-by-word at each word's exact vocal timestamp (`word.startSec`)
 * across 8 distinct After Effects-style kinetic lyric archetypes derived from the 9 references.
 */
export const LyricChoreographer: React.FC<LyricChoreographerProps> = ({
  scene,
  style,
  cameraState,
  textPos,
  localFrame,
  fps,
  inverted,
}) => {
  const lines: LyricLine[] = scene.lyricLines ?? [];
  if (lines.length === 0) return null;

  const localSec = localFrame / fps;
  const pal = style.palette;
  const onDark =
    inverted ||
    style.id === 'ui-dark-social' ||
    scene.photoArchetype === 'fullbleed-kinetic-punch' ||
    pal.canvas.toLowerCase().startsWith('#0') ||
    pal.canvas.toLowerCase().startsWith('#1');

  const ink = onDark ? '#FFFFFF' : pal.ink;
  const inkSub = onDark ? 'rgba(255,255,255,0.72)' : pal.inkSecondary;
  const beatScale = 1 + cameraState.kickPulse * 0.035;

  // Flatten all words with their line index for precise word-by-word tracking
  const allWords = lines.flatMap((ln, li) =>
    ln.words.map((w, wi) => ({ ...w, lineIdx: li, wordIdx: wi }))
  );

  // Active word index at current vocal timestamp
  let activeIdx = 0;
  for (let i = 0; i < allWords.length; i++) {
    if (localSec >= allWords[i].startSec - 0.04) activeIdx = i;
  }

  const totalChars = lines.reduce((acc, l) => acc + l.text.length, 0);
  const baseSize = totalChars <= 16 ? 78 : totalChars <= 30 ? 64 : totalChars <= 46 ? 52 : 44;

  const containerStyle: React.CSSProperties = {
    position: 'absolute',
    left: 540 - 440,
    top: 960 - 200,
    width: 880,
    minHeight: 360,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    transform: `translate3d(${textPos.x}px, ${textPos.y}px, ${textPos.z}px) rotateY(${
      textPos.rotateY ?? 0
    }deg) rotateZ(${textPos.rotateZ ?? 0}deg) scale(${beatScale})`,
    transformStyle: 'preserve-3d',
    pointerEvents: 'none',
    zIndex: 36,
  };

  const lyricStyle: LyricStyle = scene.lyricStyle ?? 'kinetic-word-cascade';

  const wordProgress = (startSec: number, durSec = 0.28): number => {
    const dt = localSec - startSec;
    if (dt < 0) return 0;
    return Math.min(1, dt / Math.max(0.12, durSec));
  };

  switch (lyricStyle) {
    /**
     * 1. KINETIC WORD CASCADE (yvrtify / dapieee / itzy DNA)
     * Every sung word pops into 3D space right on its vocal timestamp with alternating
     * bold solid / accent / hollow outline emphasis!
     */
    case 'kinetic-word-cascade': {
      return (
        <div style={containerStyle}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              alignItems: 'baseline',
              gap: '10px 16px',
              maxWidth: '96%',
            }}
          >
            {allWords.map((w, idx) => {
              const p = wordProgress(w.startSec, 0.30);
              if (p <= 0) return null;
              const spring = evalEasing('aeSpringOvershoot', p);
              const isCurrent = idx === activeIdx;
              const isOutline = !w.emphasis && idx % 4 === 2;
              const rot = (idx % 3 - 1) * 2.4;

              return (
                <span
                  key={idx}
                  style={{
                    display: 'inline-block',
                    fontFamily: `'${w.emphasis ? style.typography.displayFont : style.typography.sansFont}', sans-serif`,
                    fontSize: w.emphasis ? Math.round(baseSize * 1.18) : baseSize,
                    fontWeight: 800,
                    lineHeight: 1.02,
                    letterSpacing: '-0.03em',
                    textTransform: w.emphasis ? 'uppercase' : 'none',
                    color: isOutline ? 'transparent' : w.emphasis ? pal.accent : ink,
                    WebkitTextStroke: isOutline ? `3px ${ink}` : undefined,
                    textShadow:
                      !isOutline && !onDark
                        ? '0 4px 0 #FFFFFF, 0 -4px 0 #FFFFFF, 4px 0 0 #FFFFFF, -4px 0 0 #FFFFFF, 0 10px 22px rgba(0,0,0,0.16)'
                        : !isOutline
                        ? '0 10px 28px rgba(0,0,0,0.55)'
                        : undefined,
                    transform: `translate3d(0, ${(1 - spring) * 42}px, ${isCurrent ? 28 : 0}px) scale(${Math.max(
                      0.1,
                      spring * (isCurrent ? 1.06 : 1.0)
                    )}) rotate(${rot}deg)`,
                    opacity: Math.min(1, p * 2.6),
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        </div>
      );
    }

    /**
     * 2. LIVE TYPEWRITER OS NOTES / SOCIAL CARD (6zarr DNA)
     * Types real lyrics live at vocal cadence inside an editorial card with crimson/accent
     * highlight box around the currently sung emphasis word + blinking caret!
     */
    case 'live-typewriter-ui': {
      const caretOn = Math.floor(localFrame / 7) % 2 === 0;
      const cardBg = onDark ? 'rgba(18, 19, 26, 0.90)' : 'rgba(255, 255, 255, 0.94)';
      return (
        <div style={containerStyle}>
          <div
            style={{
              width: '92%',
              backgroundColor: cardBg,
              border: `2.5px solid ${pal.surfaceBorder}`,
              borderRadius: 26,
              padding: '26px 34px',
              boxShadow: '0 26px 60px rgba(0,0,0,0.28)',
              textAlign: 'left',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 14,
                fontFamily: `'${style.typography.monoFont}', monospace`,
                fontSize: 16,
                color: inkSub,
              }}
            >
              <span>● {scene.copy.eyebrow}</span>
              <span style={{ color: pal.accent }}>LIVE LYRICS</span>
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '8px 11px',
                fontFamily: `'${style.typography.sansFont}', sans-serif`,
                fontSize: Math.min(54, baseSize),
                fontWeight: 700,
                lineHeight: 1.22,
                color: ink,
              }}
            >
              {allWords.map((w, idx) => {
                if (localSec < w.startSec - 0.03) return null;
                const p = wordProgress(w.startSec, 0.18);
                const ease = evalEasing('aeSnappyOut', p);
                const highlight = w.emphasis || idx === activeIdx;
                return (
                  <span
                    key={idx}
                    style={{
                      display: 'inline-block',
                      padding: highlight ? '3px 14px' : '3px 0',
                      borderRadius: 10,
                      backgroundColor: highlight ? pal.accent : 'transparent',
                      color: highlight ? '#FFFFFF' : ink,
                      transform: `translateY(${(1 - ease) * 14}px)`,
                      opacity: Math.min(1, p * 2.5),
                    }}
                  >
                    {w.text}
                  </span>
                );
              })}
              <span
                style={{
                  display: 'inline-block',
                  width: 5,
                  height: '0.95em',
                  backgroundColor: pal.accent,
                  opacity: caretOn ? 1 : 0.15,
                }}
              />
            </div>
          </div>
        </div>
      );
    }

    /**
     * 3. SPOTIFY / APPLE MUSIC DOF LYRICS (6zarr / itzy DNA)
     * Stacked lines where active sung phrase pops crisp & bright while other lines soften in DOF blur!
     */
    case 'spotify-dof-lyrics': {
      return (
        <div style={{ ...containerStyle, gap: 18 }}>
          {lines.map((ln, li) => {
            const isActiveLine = localSec >= ln.startSec - 0.1 && localSec <= ln.endSec + 0.15;
            const isPast = localSec > ln.endSec + 0.15;
            const lineBlur = isActiveLine ? 0 : 3.2;
            return (
              <div
                key={li}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  gap: '6px 12px',
                  filter: lineBlur > 0 ? `blur(${lineBlur}px)` : undefined,
                  opacity: isActiveLine ? 1 : isPast ? 0.42 : 0.55,
                  transform: `scale(${isActiveLine ? 1.05 : 0.9})`,
                }}
              >
                {ln.words.map((w, wi) => {
                  const sung = localSec >= w.startSec - 0.04;
                  const p = wordProgress(w.startSec, 0.22);
                  const pop = sung ? evalEasing('aeExpoOut', p) : 0;
                  return (
                    <span
                      key={wi}
                      style={{
                        fontFamily: `'${style.typography.sansFont}', sans-serif`,
                        fontSize: Math.min(62, baseSize),
                        fontWeight: 800,
                        letterSpacing: '-0.025em',
                        color: sung ? (w.emphasis ? pal.highlight : ink) : inkSub,
                        textShadow: onDark ? '0 8px 26px rgba(0,0,0,0.55)' : '0 4px 16px rgba(0,0,0,0.12)',
                        transform: `translateY(${(1 - pop) * 10}px)`,
                      }}
                    >
                      {w.text}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      );
    }

    /**
     * 4. STICKER CUTOUT OCCLUSION (dapieee / yodaee DNA)
     * Thick sticker-outlined bold words with crisp solid + hollow contrast popping on vocal beats
     */
    case 'sticker-cutout-occlusion': {
      return (
        <div style={containerStyle}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px 14px', maxWidth: '95%' }}>
            {allWords.map((w, idx) => {
              const p = wordProgress(w.startSec, 0.26);
              if (p <= 0) return null;
              const s = evalEasing('aeSpringOvershoot', p);
              return (
                <span
                  key={idx}
                  style={{
                    display: 'inline-block',
                    padding: '6px 20px',
                    borderRadius: 999,
                    backgroundColor: w.emphasis ? pal.accent : '#FFFFFF',
                    color: w.emphasis ? '#FFFFFF' : '#14141A',
                    border: `4px solid ${w.emphasis ? '#FFFFFF' : pal.ink}`,
                    boxShadow: `6px 6px 0px ${w.emphasis ? pal.ink : pal.accent}`,
                    fontFamily: `'${style.typography.displayFont}', sans-serif`,
                    fontSize: Math.min(58, baseSize),
                    fontWeight: 800,
                    transform: `scale(${Math.max(0.1, s)}) rotate(${(idx % 2 === 0 ? -2.5 : 2.5)}deg)`,
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        </div>
      );
    }

    /**
     * 5. EDITORIAL COLLAGE HIGHLIGHT (yodaee / zeemo DNA)
     * Mixed italic serif + grotesque words highlighted live by marker strips + curved doodle arrow
     */
    case 'editorial-collage-highlight': {
      return (
        <div style={containerStyle}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '10px 14px', maxWidth: '94%' }}>
            {allWords.map((w, idx) => {
              const p = wordProgress(w.startSec, 0.25);
              if (p <= 0) return null;
              const wipe = evalEasing('aeExpoOut', p);
              const isItalic = idx % 2 === 1;
              return (
                <span key={idx} style={{ position: 'relative', display: 'inline-block', padding: '4px 12px' }}>
                  {w.emphasis && (
                    <span
                      style={{
                        position: 'absolute',
                        inset: '4px 0',
                        backgroundColor: pal.highlight,
                        borderRadius: 8,
                        transformOrigin: 'left center',
                        transform: `scaleX(${wipe}) rotate(-1.5deg)`,
                        zIndex: 0,
                      }}
                    />
                  )}
                  <span
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      fontFamily: isItalic
                        ? `'${style.typography.serifFont}', serif`
                        : `'${style.typography.sansFont}', sans-serif`,
                      fontStyle: isItalic ? 'italic' : 'normal',
                      fontSize: Math.min(62, baseSize),
                      fontWeight: 700,
                      color: w.emphasis ? '#141418' : ink,
                      opacity: Math.min(1, p * 2.5),
                    }}
                  >
                    {w.text}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      );
    }

    /**
     * 6. FIGMA DRAG BUILD (yvrtify / Lia DNA)
     * Sung lyrics snap inside an active Figma bounding box with 4 corner nodes & leaping cursor!
     */
    case 'figma-drag-build': {
      const boxP = evalEasing('aeSpringOvershoot', Math.min(1, localFrame / 14));
      const cursorStep = allWords.length > 1 ? activeIdx / (allWords.length - 1) : 0.5;
      return (
        <div style={containerStyle}>
          <div
            style={{
              position: 'relative',
              padding: '24px 36px',
              border: `3.5px dashed ${pal.accent}`,
              backgroundColor: onDark ? 'rgba(18,18,26,0.88)' : 'rgba(255,255,255,0.95)',
              boxShadow: '0 22px 48px rgba(0,0,0,0.22)',
              transform: `scale(${0.78 + boxP * 0.22}) rotate(${scene.index % 2 === 0 ? -1.8 : 1.8}deg)`,
              maxWidth: '94%',
            }}
          >
            {[
              { top: -9, left: -9 },
              { top: -9, right: -9 },
              { bottom: -9, left: -9 },
              { bottom: -9, right: -9 },
            ].map((pos, i) => (
              <div
                key={i}
                style={{ position: 'absolute', width: 16, height: 16, backgroundColor: pal.accent, border: '2.5px solid #FFFFFF', ...pos }}
              />
            ))}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px 14px' }}>
              {allWords.map((w, idx) => {
                const p = wordProgress(w.startSec, 0.24);
                if (p <= 0) return null;
                const s = evalEasing('aeExpoOut', p);
                return (
                  <span
                    key={idx}
                    style={{
                      fontFamily: `'${style.typography.displayFont}', sans-serif`,
                      fontSize: Math.min(60, baseSize),
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      color: w.emphasis ? pal.accent : ink,
                      transform: `translateY(${(1 - s) * 24}px)`,
                      opacity: Math.min(1, p * 2.4),
                    }}
                  >
                    {w.text}
                  </span>
                );
              })}
            </div>
            {/* Live OS Cursor moving along the sung words */}
            <svg
              width="38"
              height="38"
              viewBox="0 0 32 32"
              style={{
                position: 'absolute',
                left: `${12 + cursorStep * 76}%`,
                bottom: -24,
                filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.35))',
              }}
            >
              <path d="M4 3 L24 14 L15 17 L11 27 Z" fill="#111115" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      );
    }

    /**
     * 7. BOLD BAR SLAM (Angkin / Lia DNA)
     * High-contrast tilted bars slamming in word-by-word on exact vocal hits!
     */
    case 'bold-bar-slam': {
      const barBg = onDark ? '#FFFFFF' : '#111116';
      const barInk = onDark ? '#111116' : '#FFFFFF';
      return (
        <div style={containerStyle}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px 14px', maxWidth: '94%' }}>
            {allWords.map((w, idx) => {
              const p = wordProgress(w.startSec, 0.22);
              if (p <= 0) return null;
              const e = evalEasing('aeSnappyOut', p);
              const side = idx % 2 === 0 ? -1 : 1;
              return (
                <span
                  key={idx}
                  style={{
                    display: 'inline-block',
                    padding: '9px 24px',
                    borderRadius: 10,
                    backgroundColor: w.emphasis ? pal.accent : barBg,
                    color: w.emphasis ? '#FFFFFF' : barInk,
                    boxShadow: '0 14px 30px rgba(0,0,0,0.24)',
                    fontFamily: `'${style.typography.sansFont}', sans-serif`,
                    fontSize: Math.min(58, baseSize),
                    fontWeight: 800,
                    transform: `translate3d(${side * (1 - e) * 140}px, 0, ${idx * 6}px) rotate(${side * 2.6}deg)`,
                    opacity: Math.min(1, p * 2.5),
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        </div>
      );
    }

    /**
     * 8. AIRY TRACKED ECHO (zeemo DNA)
     * Wide-tracked luminous lyrics with soft translucent colored ghost echo behind active word
     */
    case 'airy-tracked-echo':
    default: {
      const expand = cubicBezier(0.16, 1.0, 0.30, 1.0, Math.min(1, localFrame / 28));
      return (
        <div style={containerStyle}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px 18px', maxWidth: '95%' }}>
            {allWords.map((w, idx) => {
              const p = wordProgress(w.startSec, 0.30);
              if (p <= 0) return null;
              const e = evalEasing('aeSnappyOut', p);
              const isActive = idx === activeIdx;
              return (
                <span
                  key={idx}
                  style={{
                    position: 'relative',
                    display: 'inline-block',
                    fontFamily: `'${style.typography.sansFont}', sans-serif`,
                    fontSize: Math.min(60, baseSize),
                    fontWeight: 700,
                    letterSpacing: `${(0.02 + expand * 0.12).toFixed(3)}em`,
                    color: w.emphasis || isActive ? pal.accent : ink,
                    textShadow: `0 6px 26px ${pal.accent}55`,
                    transform: `translateY(${(1 - e) * 20}px) scale(${isActive ? 1.08 : 1.0})`,
                    opacity: Math.min(1, p * 2.2),
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        </div>
      );
    }
  }
};
