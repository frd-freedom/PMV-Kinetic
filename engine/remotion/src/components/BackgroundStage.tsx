import React from 'react';
import { ScenePlan, StylePreset } from '../types/storyboard';
import { Camera3DState } from '../motion/camera3d';

interface BackgroundStageProps {
  scene: ScenePlan;
  style: StylePreset;
  cameraState: Camera3DState;
  localFrame: number;
  fps: number;
  inverted: boolean;
}

export const BackgroundStage: React.FC<BackgroundStageProps> = ({
  scene,
  style,
  cameraState,
  localFrame,
  fps,
  inverted,
}) => {
  const pal = style.palette;
  const bg = inverted ? pal.canvasAlt : pal.canvas;
  const ink = inverted ? '#FFFFFF' : pal.ink;
  const t = localFrame / fps;

  // Oversized far-Z backdrop so deep 3D camera swoops & orbits NEVER reveal empty canvas edges!
  const paraX = cameraState.worldX * 0.24;
  const paraY = cameraState.worldY * 0.24;
  const blurPx = cameraState.dofBlur > 0.25 ? cameraState.dofBlur * 0.75 : 0;

  return (
    <div
      style={{
        position: 'absolute',
        inset: -780,
        backgroundColor: bg,
        backgroundImage:
          style.id === 'ui-dark-social'
            ? `radial-gradient(ellipse at 50% 35%, ${pal.accentSecondary}33 0%, ${pal.canvasAlt} 52%, ${pal.canvas} 100%)`
            : style.id === 'prism-airy'
            ? `linear-gradient(155deg, #FFFFFF 0%, ${pal.canvas} 55%, ${pal.canvasAlt} 100%)`
            : `radial-gradient(circle at 50% 48%, ${bg} 0%, ${inverted ? '#000000' : pal.canvasAlt} 100%)`,
        transform: `translate3d(${paraX}px, ${paraY}px, -280px) scale(1.25)`,
        filter: blurPx > 0 ? `blur(${blurPx.toFixed(1)}px)` : undefined,
        overflow: 'hidden',
      }}
    >
      {/* Editorial perspective grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `linear-gradient(to right, ${pal.gridColor} 1.5px, transparent 1.5px), linear-gradient(to bottom, ${pal.gridColor} 1.5px, transparent 1.5px)`,
          backgroundSize: '88px 88px',
          backgroundPosition: `${(t * 14) % 88}px ${(t * 10) % 88}px`,
          opacity: style.id === 'ui-dark-social' ? 0.55 : 0.85,
        }}
      />

      {style.vfx.halftoneDots && (
        <div
          style={{
            position: 'absolute',
            top: 860,
            right: 840,
            width: 360,
            height: 360,
            backgroundImage: `radial-gradient(${pal.accent}44 3px, transparent 3.2px)`,
            backgroundSize: '20px 20px',
            borderRadius: '50%',
            transform: `rotate(${t * 10}deg)`,
            opacity: 0.65,
          }}
        />
      )}

      {/* Oversized translucent ghost kinetic typography in deep Z space */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          pointerEvents: 'none',
          opacity: inverted ? 0.09 : 0.06,
          transform: `translate3d(${Math.sin(t * 0.7) * 30}px, ${Math.cos(t * 0.55) * 18}px, 0) rotate(${scene.index % 2 === 0 ? -4 : 4}deg)`,
        }}
      >
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            style={{
              fontFamily: `'${style.typography.displayFont}', sans-serif`,
              fontSize: 210,
              fontWeight: 800,
              lineHeight: 0.92,
              letterSpacing: '-0.04em',
              color: row === 1 ? pal.accent : ink,
              whiteSpace: 'nowrap',
              transform: `translateX(${(row - 1) * 90 + Math.sin(t * 0.9 + row) * 20}px)`,
            }}
          >
            {scene.copy.headline.toUpperCase()}
          </div>
        ))}
      </div>

      {/* Comic speed lines ONLY if beatPumpIntensity > 0 on drops */}
      {scene.showSpeedLines && scene.beatPumpIntensity > 0 && (
        <svg
          width="2640"
          height="3480"
          viewBox="0 0 2640 3480"
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.16 + cameraState.kickPulse * 0.22,
          }}
        >
          {Array.from({ length: 28 }).map((_, i) => {
            const angle = (i / 28) * Math.PI * 2 + Math.floor(localFrame / 2) * 0.04;
            const r1 = 540 + (i % 3) * 65;
            const r2 = 1580;
            const x1 = 1320 + Math.cos(angle) * r1;
            const y1 = 1740 + Math.sin(angle) * r1;
            const x2 = 1320 + Math.cos(angle) * r2;
            const y2 = 1740 + Math.sin(angle) * r2;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={inverted ? '#FFFFFF' : pal.accent}
                strokeWidth={i % 3 === 0 ? 5 : 2.5}
              />
            );
          })}
        </svg>
      )}
    </div>
  );
};
