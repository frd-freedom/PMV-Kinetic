import React from 'react';
import { Img, staticFile } from 'remotion';
import { ScenePlan, StoryboardData } from '../types/storyboard';
import { Camera3DState } from '../motion/camera3d';
import { evalEasing, progress } from '../motion/easing';

interface DynamicUIProps {
  storyboard: StoryboardData;
  scene: ScenePlan;
  cameraState: Camera3DState;
  globalFrame: number;
  localFrame: number;
  inverted: boolean;
}

function fmtClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Persistent Live Real-Time Audio Waveform driven by real 30 FPS DSP envelope (Angkin / itzy / Lia DNA) */
export const LiveAudioWaveform: React.FC<{
  storyboard: StoryboardData;
  globalFrame: number;
  inverted: boolean;
  onDark: boolean;
}> = ({ storyboard, globalFrame, inverted, onDark }) => {
  const pal = storyboard.style.palette;
  const rmsArr = storyboard.audio.frameEnvelope.rms;
  const bassArr = storyboard.audio.frameEnvelope.bass;
  const barCount = 44;
  const lineCol = onDark || inverted ? '#FFFFFF' : pal.ink;

  return (
    <div
      style={{
        position: 'absolute',
        left: 68,
        right: 68,
        bottom: 58,
        height: 54,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 6,
        pointerEvents: 'none',
        zIndex: 55,
      }}
    >
      {Array.from({ length: barCount }).map((_, i) => {
        // Sample surrounding real audio frames for a rolling live waveform look
        const sampleIdx = Math.max(
          0,
          Math.min(rmsArr.length - 1, globalFrame - Math.floor(barCount / 2) + i)
        );
        const rms = rmsArr[sampleIdx] ?? 0.2;
        const bass = bassArr[sampleIdx] ?? 0.2;
        const envShape = Math.sin(((i + 0.5) / barCount) * Math.PI);
        const h = Math.max(5, Math.min(50, (rms * 38 + bass * 18) * (0.45 + 0.55 * envShape)));
        const isCenter = Math.abs(i - barCount / 2) < 6;
        return (
          <div
            key={i}
            style={{
              flex: 1,
              height: h,
              borderRadius: 99,
              backgroundColor: isCenter ? pal.accent : lineCol,
              opacity: isCenter ? 0.95 : 0.65,
            }}
          />
        );
      })}
    </div>
  );
};

export const DynamicUI: React.FC<DynamicUIProps> = ({
  storyboard,
  scene,
  cameraState,
  globalFrame,
  localFrame,
  inverted,
}) => {
  const style = storyboard.style;
  const pal = style.palette;
  const fps = storyboard.meta.fps;
  const currentSec = globalFrame / fps;
  const totalSec = storyboard.meta.durationSec;
  const trackPct = Math.min(100, (currentSec / Math.max(0.1, totalSec)) * 100);
  const onDark =
    inverted ||
    style.id === 'ui-dark-social' ||
    scene.photoArchetype === 'fullbleed-kinetic-punch';
  const uiInk = onDark ? '#FFFFFF' : pal.ink;

  const enterP = evalEasing('aeSnappyOut', progress(localFrame, 2, 12));

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 50 }}>
      {/* Rounded Editorial Viewport Frame (Lia / 6zarr DNA) */}
      {style.vfx.roundedViewportFrame && (
        <div
          style={{
            position: 'absolute',
            inset: 22,
            borderRadius: 46,
            border: `4px solid ${onDark ? 'rgba(255,255,255,0.22)' : pal.surfaceBorder}`,
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)',
          }}
        />
      )}

      {/* Scene-Specific Authentic OS / Motion Graphics UI Chrome */}
      {scene.uiOverlay === 'ios-lockscreen-music' && (
        <div
          style={{
            position: 'absolute',
            top: 64,
            left: 64,
            right: 64,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
            transform: `translateY(${(1 - enterP) * -60}px)`,
            opacity: enterP,
          }}
        >
          {/* Lockscreen Time Display */}
          <div
            style={{
              fontFamily: `'${style.typography.sansFont}', sans-serif`,
              fontSize: 64,
              fontWeight: 700,
              letterSpacing: '-0.04em',
              color: uiInk,
              lineHeight: 0.95,
            }}
          >
            {fmtClock(currentSec)}
          </div>
          {/* Frosted Apple Music / Now Playing Glass Widget (itzy / 6zarr DNA) */}
          <div
            style={{
              width: '100%',
              borderRadius: 28,
              backgroundColor: onDark ? 'rgba(28, 29, 38, 0.84)' : 'rgba(255, 255, 255, 0.88)',
              border: `1.5px solid ${onDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.1)'}`,
              boxShadow: '0 20px 44px rgba(0,0,0,0.24)',
              padding: '18px 22px',
              display: 'flex',
              alignItems: 'center',
              gap: 18,
            }}
          >
            <div style={{ width: 64, height: 64, borderRadius: 14, overflow: 'hidden', flexShrink: 0 }}>
              <Img
                src={staticFile(`${storyboard.assetPrefix}/${scene.photo.assetFile}`)}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontFamily: `'${style.typography.sansFont}', sans-serif`,
                  fontWeight: 700,
                  fontSize: 22,
                  color: uiInk,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {storyboard.meta.trackTitle}
              </div>
              <div
                style={{
                  fontFamily: `'${style.typography.monoFont}', monospace`,
                  fontSize: 16,
                  color: pal.inkSecondary,
                  marginTop: 2,
                }}
              >
                {storyboard.meta.trackArtist} · {Math.round(storyboard.meta.bpm)} BPM
              </div>
              <div style={{ marginTop: 10, height: 5, borderRadius: 99, backgroundColor: `${uiInk}22`, overflow: 'hidden' }}>
                <div style={{ width: `${trackPct}%`, height: '100%', backgroundColor: pal.accent }} />
              </div>
            </div>
            <div style={{ fontSize: 28, color: pal.accent, fontWeight: 900 }}>❚❚</div>
          </div>
        </div>
      )}

      {scene.uiOverlay === 'notes-dynamic-island' && (
        <div
          style={{
            position: 'absolute',
            top: 52,
            left: 64,
            right: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            transform: `translateY(${(1 - enterP) * -40}px)`,
            opacity: enterP,
          }}
        >
          <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontWeight: 700, fontSize: 24, color: uiInk }}>
            {fmtClock(currentSec)}
          </div>
          {/* iOS Dynamic Island Pill (6zarr DNA) */}
          <div
            style={{
              width: 240 + cameraState.kickPulse * 24,
              height: 52,
              borderRadius: 999,
              backgroundColor: '#0A0A0D',
              border: '1.5px solid rgba(255,255,255,0.16)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 18px',
            }}
          >
            <div style={{ width: 22, height: 22, borderRadius: '50%', backgroundColor: pal.accent }} />
            <div style={{ fontFamily: `'${style.typography.monoFont}', monospace`, fontSize: 15, color: '#FFFFFF', fontWeight: 700 }}>
              {Math.round(storyboard.meta.bpm)} BPM
            </div>
          </div>
          <div style={{ fontFamily: `'${style.typography.monoFont}', monospace`, fontSize: 20, fontWeight: 700, color: pal.accent }}>
            REC ●
          </div>
        </div>
      )}

      {scene.uiOverlay === 'notification-banner' && (
        <div
          style={{
            position: 'absolute',
            top: 66,
            left: 68,
            right: 68,
            borderRadius: 24,
            backgroundColor: onDark ? 'rgba(26,27,34,0.88)' : 'rgba(255,255,255,0.92)',
            border: `2px solid ${pal.surfaceBorder}`,
            boxShadow: '0 18px 42px rgba(0,0,0,0.22)',
            padding: '16px 22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            transform: `translateY(${(1 - enterP) * -85}px) scale(${0.92 + enterP * 0.08})`,
            opacity: enterP,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor: pal.accent,
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: 22,
              }}
            >
              ▶
            </div>
            <div>
              <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontWeight: 700, fontSize: 21, color: uiInk }}>
                {storyboard.meta.trackTitle}
              </div>
              <div style={{ fontFamily: `'${style.typography.monoFont}', monospace`, fontSize: 16, color: pal.inkSecondary }}>
                {scene.copy.eyebrow} · {fmtClock(currentSec)} / {fmtClock(totalSec)}
              </div>
            </div>
          </div>
          <div style={{ fontFamily: `'${style.typography.monoFont}', monospace`, fontSize: 15, color: pal.inkSecondary }}>
            now
          </div>
        </div>
      )}

      {scene.uiOverlay === 'camcorder-rec' && (
        <div
          style={{
            position: 'absolute',
            top: 64,
            left: 64,
            right: 64,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: `'${style.typography.monoFont}', monospace`,
            fontWeight: 700,
            fontSize: 22,
            color: uiInk,
            opacity: enterP,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: '50%',
                backgroundColor: '#FF2E43',
                opacity: Math.floor(globalFrame / 10) % 2 === 0 ? 1 : 0.25,
              }}
            />
            <span>REC {fmtClock(currentSec)}:{String(globalFrame % fps).padStart(2, '0')}</span>
          </div>
          <div style={{ color: pal.accent }}>30FPS // {Math.round(storyboard.meta.bpm)} BPM</div>
        </div>
      )}

      {(scene.uiOverlay === 'figma-guides' || scene.uiOverlay === 'minimal-hud') && (
        <div
          style={{
            position: 'absolute',
            top: 62,
            left: 68,
            right: 68,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: `'${style.typography.monoFont}', monospace`,
            fontSize: 19,
            fontWeight: 700,
            color: uiInk,
            opacity: 0.82 * enterP,
          }}
        >
          <span>{storyboard.meta.trackTitle.toUpperCase()}</span>
          <span style={{ color: pal.accent }}>{scene.copy.eyebrow}</span>
          <span>{fmtClock(currentSec)}</span>
        </div>
      )}

      {/* Persistent Live Audio Waveform */}
      {style.vfx.persistentWaveform && (
        <LiveAudioWaveform
          storyboard={storyboard}
          globalFrame={globalFrame}
          inverted={inverted}
          onDark={onDark}
        />
      )}
    </div>
  );
};
