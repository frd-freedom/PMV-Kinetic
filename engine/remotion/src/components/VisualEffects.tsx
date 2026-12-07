import React from 'react';
import { StylePreset } from '../types/storyboard';
import { Camera3DState } from '../motion/camera3d';

interface VisualEffectsProps {
  style: StylePreset;
  cameraState: Camera3DState;
  globalFrame: number;
  bass: number;
}

/**
 * Restrained, editorial VFX layer:
 * - Prismatic rainbow lens leak (zeemo / yodaee DNA)
 * - Subtle film grain unifying photography & vector UI
 * - Chromatic aberration ONLY on fast camera whips or explicit beat-pump (zero unwanted jedag-jedug!)
 */
export const VisualEffects: React.FC<VisualEffectsProps> = ({
  style,
  cameraState,
  globalFrame,
}) => {
  const vfx = style.vfx;
  const whipFringe = cameraState.motionBlurPx > 4.2 ? (cameraState.motionBlurPx - 4.2) * 0.14 : 0;
  const chromaStrength = Math.min(1, vfx.chromaticAberration * (cameraState.kickPulse * 0.85 + whipFringe));

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 70 }}>
      {/* Prismatic Rainbow Lens Leak (smooth slow drift, zero beat flashing) */}
      {vfx.prismLeak > 0.05 && (
        <div
          style={{
            position: 'absolute',
            left: -120,
            right: -120,
            bottom: -140,
            height: 580,
            background:
              'radial-gradient(ellipse at 42% 88%, rgba(255,95,162,0.26) 0%, rgba(120,210,255,0.20) 26%, rgba(255,220,120,0.16) 46%, transparent 72%)',
            filter: 'blur(26px)',
            opacity: vfx.prismLeak * 0.82,
            transform: `translateX(${Math.sin(globalFrame * 0.03) * 40}px)`,
            mixBlendMode: 'screen',
          }}
        />
      )}

      {/* Chromatic Aberration Edge Fringe ONLY on fast camera whips or explicit beat-pump */}
      {chromaStrength > 0.16 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            boxShadow: `inset ${Math.round(chromaStrength * 12)}px 0 ${Math.round(
              chromaStrength * 22
            )}px rgba(255, 40, 95, ${(chromaStrength * 0.22).toFixed(3)}), inset -${Math.round(
              chromaStrength * 12
            )}px 0 ${Math.round(chromaStrength * 22)}px rgba(30, 215, 255, ${(
              chromaStrength * 0.22
            ).toFixed(3)})`,
          }}
        />
      )}

      {/* Subtle Animated Film Grain (100% offline SVG) */}
      {vfx.filmGrain > 0 && (
        <svg
          width="1080"
          height="1920"
          style={{
            position: 'absolute',
            inset: 0,
            opacity: vfx.filmGrain,
            mixBlendMode: 'overlay',
          }}
        >
          <filter id={`grain_${globalFrame % 6}`}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.78"
              numOctaves="2"
              seed={globalFrame % 17}
              stitchTiles="stitch"
            />
          </filter>
          <rect width="1080" height="1920" filter={`url(#grain_${globalFrame % 6})`} />
        </svg>
      )}
    </div>
  );
};
