import React from 'react';
import { Img, staticFile } from 'remotion';
import { PhotoMeta, ScenePlan, SpatialTransform, StylePreset } from '../types/storyboard';
import { Camera3DState } from '../motion/camera3d';
import { cubicBezier, easedRange, evalEasing, progress } from '../motion/easing';

interface PhotoStageProps {
  scene: ScenePlan;
  style: StylePreset;
  assetPrefix: string;
  cameraState: Camera3DState;
  photoPos: SpatialTransform;
  localFrame: number;
  fps: number;
  inverted: boolean;
}

function imgSrc(prefix: string, file: string): string {
  return staticFile(`${prefix}/${file}`);
}

function objPosition(photo: PhotoMeta, crop: ScenePlan['crop']): string {
  const x = Math.max(10, Math.min(90, (photo.focusX + crop.shiftX) * 100));
  const y = Math.max(8, Math.min(88, (photo.focusY + crop.shiftY) * 100));
  return `${x.toFixed(1)}% ${y.toFixed(1)}%`;
}

export const PhotoStage: React.FC<PhotoStageProps> = ({
  scene,
  style,
  assetPrefix,
  cameraState,
  photoPos,
  localFrame,
  fps,
  inverted,
}) => {
  const pal = style.palette;
  const photo = scene.photo;
  const secondary = scene.secondaryPhoto;
  const src = imgSrc(assetPrefix, photo.assetFile);
  const objPos = objPosition(photo, scene.crop);
  const t = localFrame / fps;

  const enterP = evalEasing(scene.easing, progress(localFrame, 0, 15));
  // Smooth scale with ZERO jedag-jedug unless kickPulse > 0 (user opted into beat-pump)
  const beatScale = 1 + cameraState.kickPulse * 0.055;
  const cropZoom = scene.crop.zoom;

  // Position photo at its true 3D world coordinate + 4-frame inertia lag so it never feels stiff!
  const floatY = Math.sin(t * 1.35 + scene.index) * 8;
  const worldTransform = `translate3d(${(photoPos.x + cameraState.lagX).toFixed(1)}px, ${(
    photoPos.y +
    floatY +
    cameraState.lagY
  ).toFixed(1)}px, ${photoPos.z}px) rotateY(${photoPos.rotateY ?? 0}deg) rotateZ(${(
    (photoPos.rotateZ ?? 0) +
    cameraState.lagRotZ
  ).toFixed(2)}deg) scale(${beatScale})`;

  // Subtle rack-focus when camera is tightly focused on off-axis text
  const photoBlur =
    scene.rackFocus && cameraState.activeFocus === 'text'
      ? Math.min(3.5, cameraState.dofBlur * 0.55)
      : 0;

  const stageWrapper: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transform: worldTransform,
    transformStyle: 'preserve-3d',
    filter: photoBlur > 0.25 ? `blur(${photoBlur.toFixed(1)}px)` : undefined,
  };

  switch (scene.photoArchetype) {
    /**
     * 1. CUTOUT STICKER 3D (dapieee / yodaee / zeemo DNA)
     */
    case 'cutout-sticker-3d': {
      const cutSrc = photo.cutoutFile ? imgSrc(assetPrefix, photo.cutoutFile) : src;
      const riseY = (1 - enterP) * 140;
      const strokeCol = inverted ? '#FFFFFF' : pal.accent;
      return (
        <div style={stageWrapper}>
          <div
            style={{
              position: 'relative',
              width: 780,
              height: 1000,
              transform: `translate3d(0, ${riseY}px, 35px)`,
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Colored silhouette echo offset in Z-depth */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                transform: `translate3d(-26px, 20px, -45px) scale(1.03)`,
                opacity: 0.36,
                filter: `drop-shadow(0 0 0 ${pal.accent}) blur(2px)`,
              }}
            >
              <Img
                src={cutSrc}
                style={{ width: '100%', height: '100%', objectFit: 'contain', filter: 'brightness(0) opacity(0.5)' }}
              />
            </div>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                filter: `drop-shadow(0 0 5px #FFFFFF) drop-shadow(0 0 2px #FFFFFF) drop-shadow(8px 10px 0px ${strokeCol}99) drop-shadow(0 26px 44px rgba(0,0,0,0.24))`,
              }}
            >
              <Img src={cutSrc} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
          </div>
        </div>
      );
    }

    /**
     * 2. SLICED MOSAIC 3D (zeemo DNA)
     */
    case 'sliced-mosaic-3d': {
      const stripCount = 5;
      const frameW = 740;
      const frameH = 910;
      const stripH = frameH / stripCount;
      return (
        <div style={stageWrapper}>
          <div style={{ position: 'relative', width: frameW, height: frameH, transformStyle: 'preserve-3d' }}>
            {Array.from({ length: stripCount }).map((_, idx) => {
              const sp = evalEasing('aeSnappyOut', progress(localFrame, idx * 2, 14));
              const side = idx % 2 === 0 ? -1 : 1;
              const slideX = side * (1 - sp) * 210 + side * Math.sin(t * 1.5 + idx) * 6;
              const zOff = (idx - 2) * 22;
              return (
                <div
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: idx * stripH,
                    width: frameW,
                    height: stripH - 7,
                    overflow: 'hidden',
                    borderRadius: 10,
                    boxShadow: '0 18px 38px rgba(0,0,0,0.24)',
                    border: `2px solid ${pal.surfaceBorder}`,
                    transform: `translate3d(${slideX}px, 0, ${zOff}px)`,
                    opacity: Math.min(1, sp * 1.4),
                  }}
                >
                  <Img
                    src={src}
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: -idx * stripH,
                      width: frameW,
                      height: frameH,
                      objectFit: 'cover',
                      objectPosition: objPos,
                      transform: `scale(${cropZoom})`,
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    /**
     * 3. VINYL / CD SPIN (yodaee DNA)
     */
    case 'vinyl-cd-spin': {
      const discSize = 680;
      const popScale = easedRange(localFrame, 0, 16, 0.72, 1.0, 'aeSnappyOut');
      const spinDeg = t * 22;
      return (
        <div style={stageWrapper}>
          <div
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `scale(${popScale})`,
              transformStyle: 'preserve-3d',
            }}
          >
            <svg
              width={discSize + 150}
              height={discSize + 150}
              viewBox="0 0 830 830"
              style={{ position: 'absolute', transform: `rotate(${-spinDeg * 0.5}deg) translateZ(-28px)` }}
            >
              <circle cx="415" cy="415" r="382" fill="none" stroke={pal.accent} strokeWidth="4" strokeDasharray="24 14" opacity={0.78} />
              <circle cx="415" cy="415" r="402" fill="none" stroke={inverted ? '#FFFFFF' : pal.ink} strokeWidth="2.5" strokeDasharray="170 40" opacity={0.42} />
            </svg>
            <div
              style={{
                width: discSize,
                height: discSize,
                borderRadius: '50%',
                overflow: 'hidden',
                position: 'relative',
                border: `10px solid ${pal.surface}`,
                boxShadow: `0 0 0 4px ${pal.accent}, 0 32px 64px rgba(0,0,0,0.28)`,
                transform: `rotate(${spinDeg}deg)`,
              }}
            >
              <Img
                src={src}
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos, transform: `scale(${Math.max(1.06, cropZoom)})` }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'conic-gradient(from 0deg, rgba(255,255,255,0.16), rgba(100,180,255,0.10), rgba(255,140,210,0.12), rgba(255,255,255,0.16))',
                  mixBlendMode: 'screen',
                }}
              />
            </div>
            <div
              style={{
                position: 'absolute',
                width: 112,
                height: 112,
                borderRadius: '50%',
                backgroundColor: inverted ? pal.canvasAlt : pal.canvas,
                border: `6px solid ${pal.accent}`,
                boxShadow: 'inset 0 4px 14px rgba(0,0,0,0.22)',
                transform: 'translateZ(18px)',
              }}
            />
          </div>
        </div>
      );
    }

    /**
     * 4. FIGMA FRAMES DUAL (yvrtify DNA) — spaced widely so camera tracks from Left Frame -> Right Frame!
     */
    case 'figma-frames-dual': {
      const secSrc = secondary ? imgSrc(assetPrefix, secondary.assetFile) : src;
      const secPos = secondary ? objPosition(secondary, { zoom: 1.0, shiftX: 0, shiftY: 0 }) : objPos;
      const barClose = 1 - evalEasing('aeSnappyOut', progress(localFrame, 1, 13));
      const secondEnter = evalEasing('aeSpringOvershoot', progress(localFrame, 6, 15));
      const cursorX = easedRange(localFrame, 0, 26, -340, 290, 'aeWhipCurve');
      const cursorY = easedRange(localFrame, 0, 26, -240, 240, 'aeWhipCurve');

      const renderHandles = () => (
        <>
          {[
            { top: -9, left: -9 },
            { top: -9, right: -9 },
            { bottom: -9, left: -9 },
            { bottom: -9, right: -9 },
          ].map((pos, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                width: 18,
                height: 18,
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                border: `3.5px solid ${pal.accent}`,
                ...pos,
              }}
            />
          ))}
        </>
      );

      return (
        <div style={stageWrapper}>
          <div style={{ position: 'relative', width: 960, height: 960, transformStyle: 'preserve-3d' }}>
            {/* Left-Upper Figma Frame */}
            <div
              style={{
                position: 'absolute',
                left: 10,
                top: 30,
                width: 530,
                height: 610,
                border: `4px solid ${pal.accent}`,
                backgroundColor: pal.surface,
                boxShadow: '0 24px 48px rgba(0,0,0,0.2)',
                transform: `translate3d(0, ${(1 - enterP) * -80}px, 0px) rotate(-2.4deg)`,
              }}
            >
              <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
                <Img
                  src={src}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos, transform: `scale(${cropZoom})` }}
                />
                {[0, 1, 2, 3].map((b) => (
                  <div
                    key={b}
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: `${b * 25}%`,
                      width: '100%',
                      height: '25%',
                      backgroundColor: pal.accent,
                      transformOrigin: 'top center',
                      transform: `scaleY(${Math.max(0, barClose)})`,
                    }}
                  />
                ))}
                <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                  <div style={{ position: 'absolute', top: '33.3%', left: 0, right: 0, height: 2, background: `${pal.accent}99` }} />
                  <div style={{ position: 'absolute', top: '66.6%', left: 0, right: 0, height: 2, background: `${pal.accent}99` }} />
                </div>
              </div>
              {renderHandles()}
            </div>

            {/* Right-Lower Figma Frame at Z+65 */}
            <div
              style={{
                position: 'absolute',
                right: 10,
                bottom: 20,
                width: 520,
                height: 590,
                border: `4px solid ${pal.accent}`,
                backgroundColor: pal.surface,
                boxShadow: '0 28px 58px rgba(0,0,0,0.26)',
                transform: `translate3d(${(1 - secondEnter) * 110}px, 0, 65px) scale(${0.88 + secondEnter * 0.12}) rotate(2.2deg)`,
                opacity: Math.min(1, secondEnter * 1.4),
              }}
            >
              <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
                <Img src={secSrc} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: secPos }} />
                <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 2, background: `${pal.accent}99` }} />
              </div>
              {renderHandles()}
            </div>

            {/* Animated Vector Cursor */}
            <svg
              width="46"
              height="46"
              viewBox="0 0 32 32"
              style={{
                position: 'absolute',
                left: 480 + cursorX,
                top: 480 + cursorY,
                transform: 'translateZ(120px)',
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
     * 5. SOCIAL UI CAROUSEL (6zarr / itzy DNA)
     */
    case 'social-ui-carousel': {
      const secSrc = secondary ? imgSrc(assetPrefix, secondary.assetFile) : src;
      const cardPop = evalEasing('aeSnappyOut', progress(localFrame, 0, 14));
      const isDarkCard = style.id === 'ui-dark-social' || inverted;
      const cardBg = isDarkCard ? '#17181F' : '#FFFFFF';
      const cardInk = isDarkCard ? '#F6F7FA' : '#18181D';

      return (
        <div style={stageWrapper}>
          {[-1, 1].map((side) => (
            <div
              key={side}
              style={{
                position: 'absolute',
                width: 580,
                height: 760,
                borderRadius: 28,
                overflow: 'hidden',
                backgroundColor: cardBg,
                border: `2px solid ${pal.surfaceBorder}`,
                transform: `translate3d(${side * 650}px, 30px, -110px) rotateY(${-side * 18}deg)`,
                opacity: 0.62,
                filter: 'blur(2px)',
              }}
            >
              <Img src={secSrc} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos }} />
            </div>
          ))}

          <div
            style={{
              width: 720,
              borderRadius: 34,
              backgroundColor: cardBg,
              border: `2px solid ${isDarkCard ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.1)'}`,
              boxShadow: '0 36px 80px rgba(0,0,0,0.34)',
              padding: 22,
              transform: `translate3d(0, ${(1 - cardPop) * 80}px, 35px)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 50, height: 50, borderRadius: '50%', overflow: 'hidden', border: `2.5px solid ${pal.accent}` }}>
                  <Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos }} />
                </div>
                <div>
                  <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontWeight: 700, fontSize: 22, color: cardInk }}>
                    {scene.copy.eyebrow}
                  </div>
                  <div style={{ fontFamily: `'${style.typography.monoFont}', monospace`, fontSize: 15, color: pal.inkSecondary }}>
                    {scene.copy.badge}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {[0, 1, 2].map((d) => (
                  <div key={d} style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: pal.inkSecondary }} />
                ))}
              </div>
            </div>

            <div style={{ width: '100%', height: 680, borderRadius: 22, overflow: 'hidden', position: 'relative' }}>
              <Img
                src={src}
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos, transform: `scale(${cropZoom})` }}
              />
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 6, background: 'rgba(255,255,255,0.28)' }}>
                <div
                  style={{
                    width: `${Math.min(100, (localFrame / Math.max(1, scene.durationFrames)) * 100)}%`,
                    height: '100%',
                    backgroundColor: pal.accent,
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, padding: '0 6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontFamily: `'${style.typography.monoFont}', monospace`, fontSize: 17, fontWeight: 700, color: cardInk }}>
                <span style={{ color: pal.accent }}>♥ 2.4K</span>
                <span>◉ {scene.index + 1}</span>
              </div>
              <div
                style={{
                  padding: '6px 16px',
                  borderRadius: 999,
                  backgroundColor: pal.accent,
                  color: '#FFFFFF',
                  fontFamily: `'${style.typography.sansFont}', sans-serif`,
                  fontWeight: 700,
                  fontSize: 15,
                }}
              >
                PLAYING
              </div>
            </div>
          </div>
        </div>
      );
    }

    /**
     * 6. POLAROID TILT DEPTH (itzy / dimas / dapieee DNA)
     */
    case 'polaroid-tilt-depth': {
      const tilt = scene.index % 2 === 0 ? -3.2 : 3.2;
      return (
        <div style={stageWrapper}>
          {/* Blurred background parallax depth echo */}
          <div
            style={{
              position: 'absolute',
              width: 760,
              height: 900,
              borderRadius: 24,
              overflow: 'hidden',
              transform: `translate3d(0, 35px, -135px) scale(1.14)`,
              opacity: 0.28,
              filter: 'blur(18px)',
            }}
          >
            <Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos }} />
          </div>

          <div
            style={{
              width: 700,
              backgroundColor: '#FFFFFF',
              padding: '26px 26px 86px 26px',
              borderRadius: 14,
              boxShadow: `0 34px 72px rgba(0,0,0,0.28), 12px 12px 0px ${pal.accent}`,
              transform: `rotate(${tilt}deg) translateZ(35px)`,
            }}
          >
            <div style={{ width: '100%', height: 730, overflow: 'hidden', borderRadius: 6, background: '#111' }}>
              <Img
                src={src}
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos, transform: `scale(${cropZoom})` }}
              />
            </div>
            <div
              style={{
                marginTop: 22,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontFamily: `'${style.typography.monoFont}', monospace`,
                fontSize: 21,
                fontWeight: 700,
                color: '#18181D',
              }}
            >
              <span>{scene.copy.eyebrow}</span>
              <span style={{ color: pal.accent }}>{scene.copy.badge}</span>
            </div>
          </div>
        </div>
      );
    }

    /**
     * 7. SPLIT SCREEN CONTRAST (Angkin DNA)
     */
    case 'split-screen-contrast': {
      const secSrc = secondary ? imgSrc(assetPrefix, secondary.assetFile) : src;
      const secPos = secondary ? objPosition(secondary, { zoom: 1.0, shiftX: 0, shiftY: 0 }) : objPos;
      const slideIn = evalEasing('aeSnappyOut', progress(localFrame, 0, 14));
      return (
        <div style={stageWrapper}>
          <div style={{ display: 'flex', gap: 28, width: 920, alignItems: 'center', transformStyle: 'preserve-3d' }}>
            <div
              style={{
                flex: 1,
                height: 860,
                borderRadius: 22,
                overflow: 'hidden',
                border: `6px solid ${pal.accent}`,
                boxShadow: '0 24px 52px rgba(0,0,0,0.24)',
                transform: `translate3d(${(1 - slideIn) * -180}px, -22px, 20px) rotate(-1.5deg)`,
              }}
            >
              <Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos, transform: `scale(${cropZoom})` }} />
            </div>
            <div
              style={{
                flex: 1,
                height: 860,
                borderRadius: 22,
                overflow: 'hidden',
                border: `6px solid ${pal.accentSecondary}`,
                boxShadow: '0 24px 52px rgba(0,0,0,0.24)',
                transform: `translate3d(${(1 - slideIn) * 180}px, 22px, 50px) rotate(1.5deg)`,
              }}
            >
              <Img src={secSrc} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: secPos }} />
            </div>
          </div>
        </div>
      );
    }

    /**
     * 8. FULLBLEED KINETIC PUNCH (large editorial hero panel in 3D space so camera glides across it smoothly)
     */
    case 'fullbleed-kinetic-punch':
    default: {
      const gentleDrift = cubicBezier(0.25, 0.0, 0.75, 1.0, progress(localFrame, 0, scene.durationFrames));
      const scale = Math.max(1.06, cropZoom) + gentleDrift * 0.06;
      return (
        <div
          style={{
            position: 'absolute',
            left: -420,
            right: -420,
            top: -540,
            bottom: -540,
            overflow: 'hidden',
            transform: `translate3d(${photoPos.x * 0.4}px, ${photoPos.y * 0.4}px, -45px)`,
          }}
        >
          <Img
            src={src}
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos, transform: `scale(${scale})` }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'radial-gradient(ellipse at 50% 48%, rgba(10,10,16,0.12) 0%, rgba(10,10,16,0.62) 100%)',
            }}
          />
        </div>
      );
    }
  }
};
