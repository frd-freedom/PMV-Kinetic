import React from 'react';
import { ScenePlan, StylePreset } from '../types/storyboard';
import { aeLiquidOut, aeLiquidWhip, cubicBezier, progress } from '../motion/easing';

interface TransitionWrapperProps {
  scene: ScenePlan;
  style: StylePreset;
  localFrame: number;
  children: React.ReactNode;
}

/**
 * Seamless 3D Camera + Continuous Object-Based Transition Bridge (v4.5)
 * Includes 5 silky continuous object transitions (morphing orb portal, rolling vinyl disc wipe,
 * 3-layer liquid silk wave ribbon, 45° diagonal split-blade door, and 3D rounded zoom-portal)
 * plus match-velocity 3D camera transitions.
 */
export const TransitionWrapper: React.FC<TransitionWrapperProps> = ({
  scene,
  style,
  localFrame,
  children,
}) => {
  const isObjTrans = scene.transitionIn.startsWith('obj-');
  const dur = isObjTrans ? Math.max(14, scene.transitionFrames) : Math.max(7, scene.transitionFrames);
  const p = progress(localFrame, 0, dur);
  const whip = aeLiquidWhip(p);
  const smoothOut = aeLiquidOut(p);
  const pal = style.palette;

  let opacity = 1;
  let clipPath: string | undefined;
  let containerTransform: string | undefined;
  let borderRadius: number | undefined;
  let boxShadow: string | undefined;
  let overlay: React.ReactNode = null;

  switch (scene.transitionIn) {
    /**
     * 1. CONTINUOUS MORPHING ORB / CIRCLE PORTAL (`Lia` / `dimas` DNA)
     * Elastic accent orb blooms smoothly from the beat center to unveil the new scene seamlessly!
     */
    case 'obj-circle-portal-morph': {
      const rad = whip * 130;
      clipPath = `circle(${rad.toFixed(2)}% at 50% 50%)`;
      if (p < 0.96) {
        const ringRad = Math.min(145, whip * 138 + 4);
        const strokeFade = Math.max(0, 1 - Math.max(0, (p - 0.55) / 0.45));
        overlay = (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 88, overflow: 'hidden' }}>
            <svg width="1080" height="1920" viewBox="0 0 1080 1920">
              <circle
                cx="540"
                cy="960"
                r={ringRad * 11.2}
                fill="none"
                stroke={pal.accent}
                strokeWidth={Math.max(4, 52 * (1 - p * 0.78))}
                opacity={strokeFade}
              />
              <circle
                cx="540"
                cy="960"
                r={Math.max(0, ringRad * 11.2 - 34)}
                fill="none"
                stroke={pal.highlight}
                strokeWidth={Math.max(2, 22 * (1 - p * 0.75))}
                opacity={strokeFade * 0.85}
              />
            </svg>
          </div>
        );
      }
      break;
    }

    /**
     * 2. CONTINUOUS ROLLING VINYL DISC WIPE (`yodaee` / `Lia` DNA)
     * A giant spinning stylized vinyl disc rolls horizontally across the frame,
     * smoothly unveiling the incoming scene right behind its trailing edge!
     */
    case 'obj-vinyl-roll-wipe': {
      const edgePct = whip * 124 - 12;
      clipPath = `inset(0 ${Math.max(0, 100 - edgePct).toFixed(2)}% 0 0)`;
      if (p < 0.98) {
        const discX = -260 + whip * 1620;
        const spinDeg = whip * 420;
        overlay = (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 88,
              overflow: 'hidden',
            }}
          >
            <svg
              width="760"
              height="760"
              viewBox="0 0 400 400"
              style={{
                position: 'absolute',
                left: discX - 380,
                top: 960 - 380,
                transform: `rotate(${spinDeg.toFixed(1)}deg)`,
                filter: 'drop-shadow(0 28px 60px rgba(0,0,0,0.38))',
              }}
            >
              <circle cx="200" cy="200" r="192" fill={pal.ink} stroke={pal.accent} strokeWidth="10" />
              <circle cx="200" cy="200" r="150" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="4" strokeDasharray="55 28" />
              <circle cx="200" cy="200" r="112" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="4" strokeDasharray="36 20" />
              <circle cx="200" cy="200" r="68" fill={pal.accent} />
              <circle cx="200" cy="200" r="46" fill="none" stroke={pal.highlight} strokeWidth="4" />
              <circle cx="200" cy="200" r="16" fill="#FFFFFF" />
            </svg>
          </div>
        );
      }
      break;
    }

    /**
     * 3. CONTINUOUS 3-LAYER LIQUID SILK WAVE RIBBON (`dimas` / `zeemo` DNA)
     * 3 staggered curved wave bands sweep fluidly upward, parting like silk to reveal the new scene!
     */
    case 'obj-ribbon-liquid-wave': {
      const revealTop = Math.max(0, 100 - whip * 112);
      clipPath = `inset(${revealTop.toFixed(2)}% 0 0 0)`;
      if (p < 0.98) {
        const layers = [
          { col: pal.accent, lag: 0.0, amp: 58 },
          { col: pal.highlight, lag: 0.12, amp: 44 },
          { col: pal.accentSecondary, lag: 0.22, amp: 32 },
        ];
        overlay = (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 88, overflow: 'hidden' }}>
            {layers.map((ly, idx) => {
              const lp = aeLiquidWhip(Math.max(0, Math.min(1, (p - ly.lag) / (1 - ly.lag))));
              const yPos = 2050 - lp * 2450;
              return (
                <svg
                  key={idx}
                  width="1080"
                  height="380"
                  viewBox="0 0 1080 380"
                  style={{ position: 'absolute', left: 0, top: yPos }}
                >
                  <path
                    d={`M 0 120 Q 270 ${120 - ly.amp} 540 120 T 1080 120 L 1080 280 Q 810 ${280 + ly.amp} 540 280 T 0 280 Z`}
                    fill={ly.col}
                    opacity={Math.max(0, 1 - lp * 0.4)}
                  />
                </svg>
              );
            })}
          </div>
        );
      }
      break;
    }

    /**
     * 4. CONTINUOUS DIAGONAL SHUTTER BLADE SPLIT (`zeemo` / `yvrtify` DNA)
     * Crisp 45° diagonal ribbon opens smoothly from the center diagonal outward to unveil the new scene!
     */
    case 'obj-shutter-blade-iris': {
      const halfOpen = whip * 105;
      // Expanding diagonal band from center line (50%, 50%) outward
      const a = Math.max(0, 50 - halfOpen);
      const b = Math.min(100, 50 + halfOpen);
      clipPath = `polygon(${a}% 0%, ${b}% 0%, 100% ${a}%, 100% ${b}%, ${b}% 100%, ${a}% 100%, 0% ${b}%, 0% ${a}%)`;
      if (p < 0.94) {
        const lineAlpha = Math.max(0, 1 - p * 1.15);
        overlay = (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 88 }}>
            <div
              style={{
                position: 'absolute',
                left: -400,
                right: -400,
                top: '50%',
                height: Math.max(4, 34 * (1 - p)),
                backgroundColor: pal.accent,
                transform: `translateY(${(-whip * 900).toFixed(1)}px) rotate(-32deg)`,
                opacity: lineAlpha,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: -400,
                right: -400,
                top: '50%',
                height: Math.max(4, 34 * (1 - p)),
                backgroundColor: pal.highlight,
                transform: `translateY(${(whip * 900).toFixed(1)}px) rotate(-32deg)`,
                opacity: lineAlpha,
              }}
            />
          </div>
        );
      }
      break;
    }

    /**
     * 5. CONTINUOUS 3D ZOOM-PORTAL CARD (`6zarr` / `itzy` DNA)
     * Incoming scene enters as a floating 3D tilted rounded card that smoothly zooms & unfolds
     * directly to full-frame 1080x1920 over the living outgoing scene!
     */
    case 'obj-card-zoom-portal': {
      const sc = 0.28 + smoothOut * 0.72;
      const ry = (1 - smoothOut) * (scene.index % 2 === 0 ? -26 : 26);
      const rz = (1 - smoothOut) * (scene.index % 2 === 0 ? -9 : 9);
      const ty = (1 - smoothOut) * 240;
      containerTransform = `perspective(1200px) translate3d(0, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(
        3
      )}) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
      borderRadius = p < 0.95 ? Math.round((1 - smoothOut) * 76) : 0;
      boxShadow = p < 0.95 ? `0 40px 100px rgba(0,0,0,0.48), 0 0 0 6px ${pal.accent}` : undefined;
      opacity = Math.min(1, p * 3.5);
      break;
    }

    case 'cam-whip-orbit-left':
    case 'cam-whip-orbit-right':
    case 'cam-dolly-plunge':
    case 'cam-dolly-pull-spin':
    case 'cam-tilt-crane-down':
    case 'cam-tilt-crane-up': {
      opacity =
        scene.index === 0
          ? Math.min(1, localFrame / 5)
          : cubicBezier(0.2, 0.8, 0.3, 1.0, progress(localFrame, 0, 5));
      break;
    }

    case 'iris-reveal-zoom': {
      const rad = cubicBezier(0.14, 1.0, 0.28, 1.0, p) * 135;
      clipPath = `circle(${rad}% at 50% 50%)`;
      if (p < 0.85) {
        overlay = (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 80 }}>
            <div style={{ width: `${rad * 2.1}%`, aspectRatio: '1 / 1', borderRadius: '50%', border: `16px solid ${pal.accent}`, opacity: Math.max(0, 1 - p * 1.25) }} />
          </div>
        );
      }
      break;
    }

    case 'blinds-mask-cut': {
      if (p < 0.96) {
        const barH = Math.max(0, 1 - smoothOut);
        overlay = (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 80 }}>
            {[0, 1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: `${idx * 20}%`,
                  height: '20.5%',
                  backgroundColor: idx % 2 === 0 ? pal.accent : pal.ink,
                  transformOrigin: idx % 2 === 0 ? 'top center' : 'bottom center',
                  transform: `scaleY(${barH})`,
                }}
              />
            ))}
          </div>
        );
      }
      break;
    }

    case 'clean-beat-cut':
    default: {
      opacity = 1;
      break;
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity,
        clipPath,
        transform: containerTransform,
        borderRadius,
        boxShadow,
        overflow: borderRadius ? 'hidden' : undefined,
        transformStyle: 'preserve-3d',
      }}
    >
      {children}
      {overlay}
    </div>
  );
};
