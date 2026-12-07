import React from 'react';
import { ScenePlan, SpatialTransform, StylePreset } from '../types/storyboard';
import { Camera3DState } from '../motion/camera3d';
import { cubicBezier, evalEasing, progress } from '../motion/easing';

interface KineticTypographyProps {
  scene: ScenePlan;
  style: StylePreset;
  cameraState: Camera3DState;
  textPos: SpatialTransform;
  localFrame: number;
  fps: number;
  inverted: boolean;
}

/**
 * Places Kinetic Typography at its true 3D world coordinate `textPos` so the
 * 3D Movecam can physically fly/zoom directly INTO the typography and then swoop to the photo!
 */
export const KineticTypography: React.FC<KineticTypographyProps> = ({
  scene,
  style,
  cameraState,
  textPos,
  localFrame,
  inverted,
}) => {
  const pal = style.palette;
  const onDarkBackdrop =
    inverted ||
    style.id === 'ui-dark-social' ||
    scene.photoArchetype === 'fullbleed-kinetic-punch';

  const primaryInk = onDarkBackdrop ? '#FFFFFF' : pal.ink;
  const secondaryInk = onDarkBackdrop ? 'rgba(255,255,255,0.80)' : pal.inkSecondary;

  const headline = scene.copy.headline;
  const subline = scene.copy.subline;
  const words = headline.split(/\s+/).filter(Boolean);

  // Smooth scale (zero jedag-jedug unless user opted in -> kickPulse > 0)
  const beatPop = 1 + cameraState.kickPulse * 0.04;

  const baseFontSize =
    headline.length <= 10
      ? 92
      : headline.length <= 16
      ? 74
      : headline.length <= 22
      ? 58
      : 48;

  // Positioned in 3D world space centered at (540 + textPos.x, 960 + textPos.y, textPos.z)
  const containerStyle: React.CSSProperties = {
    position: 'absolute',
    left: 540 - 430,
    top: 960 - 150,
    width: 860,
    height: 300,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    transform: `translate3d(${textPos.x}px, ${textPos.y}px, ${textPos.z}px) rotateY(${
      textPos.rotateY ?? 0
    }deg) rotateZ(${textPos.rotateZ ?? 0}deg) scale(${beatPop})`,
    transformStyle: 'preserve-3d',
    pointerEvents: 'none',
    zIndex: 35,
  };

  switch (scene.typographyStyle) {
    case 'typewriter-cursor': {
      const charCount = Math.max(
        1,
        Math.min(
          headline.length,
          Math.floor((localFrame / Math.max(10, Math.min(22, scene.durationFrames * 0.36))) * headline.length) + 1
        )
      );
      const visibleText = headline.slice(0, charCount);
      const caretOn = Math.floor(localFrame / 7) % 2 === 0;
      const subP = evalEasing('aeSnappyOut', progress(localFrame, 6, 12));

      return (
        <div style={containerStyle}>
          <div
            style={{
              backgroundColor: onDarkBackdrop ? 'rgba(14,14,19,0.78)' : 'rgba(255,255,255,0.92)',
              border: `2.5px solid ${pal.surfaceBorder}`,
              borderRadius: 22,
              padding: '24px 38px',
              boxShadow: '0 22px 48px rgba(0,0,0,0.22)',
              maxWidth: '100%',
            }}
          >
            <div
              style={{
                fontFamily: `'${style.typography.sansFont}', sans-serif`,
                fontSize: Math.min(68, baseFontSize),
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: primaryInk,
                lineHeight: 1.08,
                wordBreak: 'break-word',
              }}
            >
              {visibleText}
              <span
                style={{
                  display: 'inline-block',
                  width: 6,
                  height: '0.92em',
                  marginLeft: 6,
                  verticalAlign: '-0.1em',
                  backgroundColor: pal.accent,
                  opacity: caretOn ? 1 : 0.15,
                }}
              />
            </div>
            <div
              style={{
                marginTop: 12,
                fontFamily: `'${style.typography.monoFont}', monospace`,
                fontSize: 21,
                color: secondaryInk,
                opacity: subP,
                transform: `translateY(${(1 - subP) * 14}px)`,
              }}
            >
              {subline}
            </div>
          </div>
        </div>
      );
    }

    case 'figma-bbox': {
      const boxP = evalEasing('aeSpringOvershoot', progress(localFrame, 1, 14));
      const tilt = scene.index % 2 === 0 ? -2.0 : 2.0;
      return (
        <div style={containerStyle}>
          <div
            style={{
              position: 'relative',
              padding: '22px 42px',
              border: `3.5px dashed ${pal.accent}`,
              backgroundColor: onDarkBackdrop ? 'rgba(18,18,24,0.84)' : 'rgba(255,255,255,0.94)',
              transform: `scale(${0.72 + boxP * 0.28}) rotate(${tilt}deg)`,
              boxShadow: '0 20px 44px rgba(0,0,0,0.2)',
              maxWidth: '94%',
            }}
          >
            {[
              { top: -9, left: -9 },
              { top: -9, right: -9 },
              { bottom: -9, left: -9 },
              { bottom: -9, right: -9 },
            ].map((pos, idx) => (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  width: 16,
                  height: 16,
                  backgroundColor: pal.accent,
                  border: '2.5px solid #FFFFFF',
                  ...pos,
                }}
              />
            ))}
            <div
              style={{
                fontFamily: `'${style.typography.displayFont}', sans-serif`,
                fontSize: Math.min(76, baseFontSize),
                fontWeight: 800,
                lineHeight: 1.02,
                letterSpacing: '-0.03em',
                color: primaryInk,
                textTransform: 'uppercase',
              }}
            >
              {headline}
            </div>
            <div
              style={{
                position: 'absolute',
                right: 12,
                bottom: -24,
                backgroundColor: pal.accent,
                color: '#FFFFFF',
                padding: '4px 14px',
                borderRadius: 6,
                fontFamily: `'${style.typography.monoFont}', monospace`,
                fontSize: 16,
                fontWeight: 700,
              }}
            >
              {scene.copy.badge}
            </div>
          </div>
        </div>
      );
    }

    case 'outline-stack': {
      const p1 = evalEasing('aeExpoOut', progress(localFrame, 0, 12));
      const p2 = evalEasing('aeExpoOut', progress(localFrame, 4, 14));
      return (
        <div style={containerStyle}>
          <div
            style={{
              fontFamily: `'${style.typography.displayFont}', sans-serif`,
              fontSize: Math.min(82, baseFontSize),
              fontWeight: 800,
              lineHeight: 0.96,
              letterSpacing: '-0.035em',
              color: primaryInk,
              textTransform: 'uppercase',
              textShadow: onDarkBackdrop
                ? '0 8px 26px rgba(0,0,0,0.5)'
                : '0 4px 0 #FFFFFF, 0 -4px 0 #FFFFFF, 4px 0 0 #FFFFFF, -4px 0 0 #FFFFFF',
              transform: `translate3d(${(1 - p1) * -75}px, 0, 12px)`,
              opacity: Math.min(1, p1 * 1.6),
            }}
          >
            {headline}
          </div>
          <div
            style={{
              marginTop: 8,
              fontFamily: `'${style.typography.displayFont}', sans-serif`,
              fontSize: Math.min(58, Math.round(baseFontSize * 0.72)),
              fontWeight: 800,
              lineHeight: 1.0,
              letterSpacing: '-0.02em',
              color: 'transparent',
              WebkitTextStroke: `3px ${onDarkBackdrop ? pal.highlight : pal.accent}`,
              textTransform: 'uppercase',
              transform: `translate3d(${(1 - p2) * 75}px, 0, 24px)`,
              opacity: Math.min(1, p2 * 1.6),
            }}
          >
            {subline}
          </div>
        </div>
      );
    }

    case 'label-bars': {
      const barBg = onDarkBackdrop ? '#FFFFFF' : '#111115';
      const barText = onDarkBackdrop ? '#111115' : '#FFFFFF';
      return (
        <div style={{ ...containerStyle, gap: 12 }}>
          {words.slice(0, 4).map((w, idx) => {
            const p = evalEasing('aeSnappyOut', progress(localFrame, idx * 3, 11));
            const side = idx % 2 === 0 ? -1 : 1;
            const rot = side * (2.4 + (idx % 2) * 0.7);
            const isAccent = idx === words.length - 1;
            return (
              <div
                key={idx}
                style={{
                  backgroundColor: isAccent ? pal.accent : barBg,
                  color: isAccent ? '#FFFFFF' : barText,
                  padding: '11px 32px',
                  borderRadius: 10,
                  boxShadow: '0 14px 32px rgba(0,0,0,0.26)',
                  fontFamily: `'${style.typography.sansFont}', sans-serif`,
                  fontSize: Math.min(70, baseFontSize),
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  lineHeight: 1.04,
                  transform: `translate3d(${side * (1 - p) * 200}px, 0, ${idx * 14}px) rotate(${rot}deg) scale(${0.9 + p * 0.1})`,
                  opacity: Math.min(1, p * 1.8),
                }}
              >
                {w}
              </div>
            );
          })}
        </div>
      );
    }

    case 'word-spring-pop': {
      return (
        <div style={containerStyle}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px 16px', maxWidth: '100%' }}>
            {words.map((word, idx) => {
              const p = evalEasing('aeSpringOvershoot', progress(localFrame, idx * 3, 14));
              const highlightWord = idx % 2 === 1;
              return (
                <span
                  key={idx}
                  style={{
                    display: 'inline-block',
                    padding: '10px 24px',
                    borderRadius: 14,
                    backgroundColor: highlightWord ? pal.accent : onDarkBackdrop ? '#1C1D26' : '#FFFFFF',
                    color: highlightWord ? '#FFFFFF' : primaryInk,
                    border: `3px solid ${highlightWord ? '#FFFFFF' : pal.accent}`,
                    boxShadow: '0 12px 26px rgba(0,0,0,0.22)',
                    fontFamily: `'${style.typography.displayFont}', sans-serif`,
                    fontSize: Math.min(68, baseFontSize),
                    fontWeight: 800,
                    lineHeight: 1.05,
                    transform: `scale(${Math.max(0.01, p)}) rotate(${(1 - p) * (idx % 2 === 0 ? -10 : 10)}deg)`,
                    opacity: Math.min(1, p * 2.2),
                  }}
                >
                  {word}
                </span>
              );
            })}
          </div>
        </div>
      );
    }

    case 'tracking-expand': {
      const expandP = cubicBezier(0.16, 1.0, 0.30, 1.0, progress(localFrame, 0, Math.min(24, scene.durationFrames)));
      const maxTrack = headline.length > 16 ? 0.08 : 0.18;
      const trackEm = 0.015 + expandP * maxTrack;
      return (
        <div style={containerStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, width: '84%', marginBottom: 12, opacity: Math.min(1, expandP * 1.5) }}>
            <div style={{ flex: 1, height: 2, backgroundColor: pal.accent }} />
            <div style={{ fontFamily: `'${style.typography.monoFont}', monospace`, fontSize: 18, fontWeight: 700, color: pal.accent, letterSpacing: '0.14em' }}>
              {scene.copy.eyebrow}
            </div>
            <div style={{ flex: 1, height: 2, backgroundColor: pal.accent }} />
          </div>
          <div
            style={{
              fontFamily: `'${style.typography.sansFont}', sans-serif`,
              fontSize: Math.min(62, Math.round(baseFontSize * 0.84)),
              fontWeight: 700,
              letterSpacing: `${trackEm.toFixed(3)}em`,
              color: primaryInk,
              textTransform: 'uppercase',
              textShadow: `0 6px 24px ${pal.accent}44`,
              maxWidth: '94%',
              lineHeight: 1.12,
              transform: `scale(${0.92 + expandP * 0.08})`,
            }}
          >
            {headline}
          </div>
          <div style={{ marginTop: 10, fontFamily: `'${style.typography.serifFont}', serif`, fontStyle: 'italic', fontSize: 27, color: secondaryInk, opacity: expandP }}>
            {subline}
          </div>
        </div>
      );
    }

    case 'highlight-wipe':
    default: {
      const wipeP = evalEasing('aeExpoOut', progress(localFrame, 2, 14));
      const textP = evalEasing('aeSnappyOut', progress(localFrame, 0, 12));
      return (
        <div style={containerStyle}>
          <div style={{ position: 'relative', display: 'inline-block', padding: '14px 32px', transform: `translateY(${(1 - textP) * 28}px)`, opacity: Math.min(1, textP * 1.5) }}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 8,
                bottom: 8,
                backgroundColor: pal.highlight,
                borderRadius: 10,
                transformOrigin: 'left center',
                transform: `scaleX(${wipeP}) rotate(-1.2deg)`,
                boxShadow: '0 10px 26px rgba(0,0,0,0.16)',
              }}
            />
            <div
              style={{
                position: 'relative',
                fontFamily: `'${style.typography.displayFont}', sans-serif`,
                fontSize: Math.min(72, baseFontSize),
                fontWeight: 800,
                lineHeight: 1.05,
                color: '#141418',
                letterSpacing: '-0.025em',
              }}
            >
              {headline}
            </div>
          </div>
          <div
            style={{
              marginTop: 12,
              fontFamily: `'${style.typography.serifFont}', serif`,
              fontStyle: 'italic',
              fontSize: 30,
              fontWeight: 600,
              color: primaryInk,
              textShadow: onDarkBackdrop ? '0 4px 16px rgba(0,0,0,0.6)' : 'none',
              opacity: wipeP,
            }}
          >
            {subline}
          </div>
        </div>
      );
    }
  }
};
