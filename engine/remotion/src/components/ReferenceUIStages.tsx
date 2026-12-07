import React from 'react';
import { Img, staticFile } from 'remotion';
import { LyricLine, ScenePlan, StoryboardData, StylePreset } from '../types/storyboard';
import { Camera3DState } from '../motion/camera3d';
import { aeLiquidOut, aeLiquidWhip, dampedSpring, progress } from '../motion/easing';

interface ReferenceUIStagesProps {
  storyboard: StoryboardData;
  scene: ScenePlan;
  style: StylePreset;
  cameraState: Camera3DState;
  globalFrame: number;
  localFrame: number;
  fps: number;
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * 6 Living, Interactive Reference-Style 3D OS & Studio UI Worlds
 * Directly honoring `6zarr`, `itzy`, `yvrtify`, `Lia`, and `yodaee` with:
 * - Zero frozen elements (continuous secondary motion + 4-frame camera inertia lag!)
 * - Real word-by-word lyric synchronization
 * - High-influence AE liquid speed graphs following the audio flow!
 */
export const ReferenceUIStages: React.FC<ReferenceUIStagesProps> = ({
  storyboard,
  scene,
  style,
  cameraState,
  globalFrame,
  localFrame,
  fps,
}) => {
  const pal = style.palette;
  const localSec = localFrame / fps;
  const globalSec = globalFrame / fps;
  const totalSec = Math.max(1, storyboard.meta.durationSec);
  const trackPct = Math.min(100, (globalSec / totalSec) * 100);

  const photoSrc = staticFile(`${storyboard.assetPrefix}/${scene.photo.assetFile}`);
  const secPhoto = scene.secondaryPhoto ?? scene.photo;
  const secSrc = staticFile(`${storyboard.assetPrefix}/${secPhoto.assetFile}`);
  const objPos = `${(scene.photo.focusX * 100).toFixed(1)}% ${(scene.photo.focusY * 100).toFixed(1)}%`;

  const lines: LyricLine[] = scene.lyricLines ?? [];
  const allWords = lines.flatMap((l) => l.words);
  const fallbackHeadline = scene.copy.headline;

  // Words already sung up to current vocal timestamp
  const sungWords =
    allWords.length > 0
      ? allWords.filter((w) => localSec >= w.startSec - 0.04)
      : [{ text: fallbackHeadline, startSec: 0, endSec: 2, emphasis: true }];
  const activeWordIdx = Math.max(0, sungWords.length - 1);

  const caretOn = Math.floor(localFrame / 7) % 2 === 0;
  const rmsEnv = storyboard.audio.frameEnvelope.rms;
  const flow = cameraState.vocalFlow;

  // Secondary inertia transform: UI panels lag 4 frames behind camera for silky AE follow-through!
  const inertia = `translate3d(${cameraState.lagX.toFixed(1)}px, ${cameraState.lagY.toFixed(1)}px, 0) rotateZ(${cameraState.lagRotZ.toFixed(2)}deg)`;

  switch (scene.uiWorld) {
    /**
     * 1. INSTAGRAM NOTES -> 3D PROFILE GRID (6zarr signature!)
     * Upper 3D zone: Dark IG Notes card typing real lyrics + live voice waveform.
     * Lower 3D zone: Tilted IG Profile + 3-column photo carousel the camera glides right into!
     */
    case 'ig-notes-to-profile': {
      const cardSpring = dampedSpring(progress(localFrame, 0, 18), 190, 14, 0.9);
      const gridShiftY = -aeLiquidWhip(flow) * 120;
      return (
        <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d' }}>
          {/* Upper Zone (Y = -400): Floating Dark Instagram Notes Modal */}
          <div
            style={{
              position: 'absolute',
              left: 540 - 410,
              top: 960 - 650,
              width: 820,
              borderRadius: 34,
              backgroundColor: '#161722',
              border: '2px solid rgba(255,255,255,0.12)',
              boxShadow: '0 36px 90px rgba(0,0,0,0.52)',
              padding: '34px 36px 30px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 16,
              transform: `translate3d(0, ${(1 - cardSpring) * 60}px, 115px) scale(${0.86 + cardSpring * 0.14}) ${inertia}`,
            }}
          >
            <div style={{ width: 64, height: 6, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.28)', marginBottom: 4 }} />
            <div style={{ width: 126, height: 126, borderRadius: '50%', overflow: 'hidden', border: `4px solid ${pal.accent}`, boxShadow: '0 12px 30px rgba(0,0,0,0.4)' }}>
              <Img src={photoSrc} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos }} />
            </div>
            <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontSize: 18, color: 'rgba(255,255,255,0.62)' }}>
              {storyboard.meta.trackTitle} · {storyboard.meta.trackArtist}
            </div>

            {/* Real Lyrics Typing Live with Blinking Caret */}
            <div
              style={{
                minHeight: 74,
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '4px 10px',
                fontFamily: `'${style.typography.sansFont}', sans-serif`,
                fontSize: 44,
                fontWeight: 800,
                color: '#FFFFFF',
                lineHeight: 1.12,
                textAlign: 'center',
              }}
            >
              {sungWords.map((w, i) => (
                <span key={i} style={{ color: w.emphasis ? pal.highlight : '#FFFFFF' }}>
                  {w.text}
                </span>
              ))}
              <span style={{ display: 'inline-block', width: 4, height: '0.9em', backgroundColor: pal.accent, opacity: caretOn ? 1 : 0.15 }} />
            </div>

            {/* Live Audio Voice Waveform Inside Note */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, height: 34, width: '74%' }}>
              {Array.from({ length: 28 }).map((_, i) => {
                const idx = Math.max(0, Math.min(rmsEnv.length - 1, globalFrame - 14 + i));
                const h = Math.max(5, (rmsEnv[idx] ?? 0.25) * 32);
                return (
                  <div key={i} style={{ width: 4, height: h, borderRadius: 99, backgroundColor: i > 10 && i < 18 ? pal.accent : 'rgba(255,255,255,0.75)' }} />
                );
              })}
            </div>

            {/* Indigo Action Pill Button (6zarr signature!) */}
            <div
              style={{
                width: '86%',
                padding: '16px 0',
                borderRadius: 16,
                backgroundColor: pal.accent,
                color: '#FFFFFF',
                fontFamily: `'${style.typography.sansFont}', sans-serif`,
                fontSize: 22,
                fontWeight: 700,
                textAlign: 'center',
                boxShadow: `0 10px 26px ${pal.accent}55`,
              }}
            >
              Now Playing · {Math.round(storyboard.meta.bpm)} BPM
            </div>
          </div>

          {/* Lower Zone (Y = +190): 3D Tilted Instagram Profile & Photo Grid */}
          <div
            style={{
              position: 'absolute',
              left: 540 - 440,
              top: 960 - 110,
              width: 880,
              borderRadius: 34,
              backgroundColor: '#12131B',
              border: '2px solid rgba(255,255,255,0.12)',
              boxShadow: '0 40px 90px rgba(0,0,0,0.48)',
              padding: 26,
              transform: `translate3d(0, ${gridShiftY}px, 25px) rotateY(-4deg) ${inertia}`,
            }}
          >
            {/* Profile Stats Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <div style={{ width: 76, height: 76, borderRadius: '50%', overflow: 'hidden', border: `3px solid ${pal.accentSecondary}` }}>
                  <Img src={secSrc} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, color: '#FFFFFF' }}>
                  <div style={{ fontSize: 24, fontWeight: 800 }}>{storyboard.meta.trackTitle}</div>
                  <div style={{ fontSize: 17, color: 'rgba(255,255,255,0.65)', marginTop: 2 }}>{storyboard.meta.trackArtist}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 22, fontFamily: `'${style.typography.monoFont}', monospace`, fontSize: 18, color: '#FFFFFF', textAlign: 'center' }}>
                <div><div style={{ fontWeight: 800 }}>{storyboard.meta.photoCount}</div><div style={{ fontSize: 13, opacity: 0.6 }}>posts</div></div>
                <div><div style={{ fontWeight: 800 }}>{Math.round(storyboard.meta.bpm)}</div><div style={{ fontSize: 13, opacity: 0.6 }}>bpm</div></div>
              </div>
            </div>

            {/* 3-Column Photo Grid (Hero Center Photo Pops Forward in Z!) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.25fr 1fr', gap: 14, alignItems: 'center' }}>
              <div style={{ height: 420, borderRadius: 16, overflow: 'hidden', opacity: 0.72, transform: 'translateZ(-20px)' }}>
                <Img src={secSrc} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div
                style={{
                  height: 490,
                  borderRadius: 20,
                  overflow: 'hidden',
                  border: `3.5px solid ${pal.accent}`,
                  boxShadow: '0 24px 54px rgba(0,0,0,0.45)',
                  transform: 'translateZ(35px)',
                }}
              >
                <Img src={photoSrc} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos }} />
              </div>
              <div style={{ height: 420, borderRadius: 16, overflow: 'hidden', opacity: 0.72, transform: 'translateZ(-20px)' }}>
                <Img src={secSrc} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            </div>
          </div>
        </div>
      );
    }

    /**
     * 2. iOS LOCKSCREEN + NOW PLAYING + LIVE LYRIC NOTIFICATION (itzy signature!)
     * Stacked bold clock, frosted Apple Music player sliding up elastically, and live photo+lyric notification card!
     */
    case 'ios-lockscreen-stack': {
      const musicPop = dampedSpring(progress(localFrame, 3, 18), 185, 14, 0.9);
      const notifPop = dampedSpring(progress(localFrame, 10, 20), 195, 13.5, 0.88);
      const minuteTick = localFrame > Math.floor(scene.durationFrames * 0.45) ? 13 : 12;

      return (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 26,
            transformStyle: 'preserve-3d',
            transform: inertia,
          }}
        >
          {/* Giant Stacked iOS Lockscreen Clock (itzy DNA!) */}
          <div
            style={{
              textAlign: 'center',
              transform: `translate3d(0, -40px, 60px)`,
            }}
          >
            <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontSize: 138, fontWeight: 900, color: '#FFFFFF', lineHeight: 0.86, letterSpacing: '-0.05em' }}>
              22
            </div>
            <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontSize: 138, fontWeight: 900, color: '#FFFFFF', lineHeight: 0.86, letterSpacing: '-0.05em' }}>
              {minuteTick}
            </div>
            <div style={{ fontFamily: `'${style.typography.monoFont}', monospace`, fontSize: 22, color: 'rgba(255,255,255,0.72)', marginTop: 14 }}>
              {storyboard.meta.trackTitle} · {fmtTime(globalSec)}
            </div>
          </div>

          {/* Frosted Glass Now Playing Music Widget */}
          <div
            style={{
              width: 820,
              borderRadius: 34,
              backgroundColor: 'rgba(34, 36, 46, 0.86)',
              border: '2px solid rgba(255,255,255,0.16)',
              boxShadow: '0 30px 70px rgba(0,0,0,0.52)',
              padding: '26px 30px',
              transform: `translate3d(0, ${(1 - musicPop) * 160}px, 95px) scale(${0.82 + musicPop * 0.18})`,
              opacity: Math.min(1, musicPop * 1.5),
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <div style={{ width: 92, height: 92, borderRadius: 18, overflow: 'hidden', flexShrink: 0, boxShadow: '0 10px 24px rgba(0,0,0,0.4)' }}>
                <Img src={photoSrc} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos }} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontSize: 28, fontWeight: 800, color: '#FFFFFF' }}>
                  {storyboard.meta.trackTitle}
                </div>
                <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontSize: 20, color: 'rgba(255,255,255,0.65)', marginTop: 2 }}>
                  {storyboard.meta.trackArtist}
                </div>
              </div>
              <div style={{ fontSize: 24, color: pal.accent }}>◉</div>
            </div>
            <div style={{ marginTop: 20, height: 7, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.22)', overflow: 'hidden' }}>
              <div style={{ width: `${trackPct}%`, height: '100%', backgroundColor: '#FFFFFF', borderRadius: 99 }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, color: '#FFFFFF', fontSize: 34, padding: '0 90px' }}>
              <span>⏮</span>
              <span style={{ fontSize: 40 }}>❚❚</span>
              <span>⏭</span>
            </div>
          </div>

          {/* Floating Photo + Live Word-Highlighted Lyric Notification Card (itzy DNA!) */}
          <div
            style={{
              width: 820,
              borderRadius: 34,
              backgroundColor: 'rgba(30, 32, 42, 0.90)',
              border: `2.5px solid ${pal.accent}88`,
              boxShadow: '0 34px 76px rgba(0,0,0,0.55)',
              padding: 24,
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              transform: `translate3d(0, ${(1 - notifPop) * 190}px, 130px) scale(${0.8 + notifPop * 0.2})`,
              opacity: Math.min(1, notifPop * 1.5),
            }}
          >
            <div style={{ width: 250, height: 290, borderRadius: 24, overflow: 'hidden', flexShrink: 0, boxShadow: '0 14px 32px rgba(0,0,0,0.45)' }}>
              <Img src={photoSrc} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos }} />
            </div>
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px 10px',
                fontFamily: `'${style.typography.sansFont}', sans-serif`,
                fontSize: 40,
                fontWeight: 800,
                lineHeight: 1.15,
              }}
            >
              {(allWords.length > 0 ? allWords : sungWords).map((w, i) => {
                const sung = localSec >= w.startSec - 0.04;
                return (
                  <span key={i} style={{ color: sung ? (w.emphasis ? pal.highlight : '#FFFFFF') : 'rgba(255,255,255,0.34)' }}>
                    {w.text}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    /**
     * 3. WHATSAPP / CHAT BUBBLE PHOTO POP (itzy / 6zarr signature!)
     * Floating notification banner -> Photo message card springing into chat thread -> Live typing input bar!
     */
    case 'whatsapp-chat-pop': {
      const notifSlide = aeLiquidOut(progress(localFrame, 0, 14));
      const bubblePop = dampedSpring(progress(localFrame, 5, 22), 190, 13.5, 0.9);
      const secPop = dampedSpring(progress(localFrame, 14, 22), 185, 14, 0.9);

      return (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 28,
            transformStyle: 'preserve-3d',
            transform: inertia,
          }}
        >
          {/* Floating Messenger Banner */}
          <div
            style={{
              width: 820,
              borderRadius: 26,
              backgroundColor: 'rgba(255,255,255,0.95)',
              boxShadow: '0 22px 54px rgba(0,0,0,0.16)',
              border: '1.5px solid rgba(0,0,0,0.08)',
              padding: '20px 26px',
              transform: `translate3d(0, ${(1 - notifSlide) * -120}px, 110px)`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: `'${style.typography.monoFont}', monospace`, fontSize: 16, color: '#6E7280', marginBottom: 6 }}>
              <span style={{ color: '#25D366', fontWeight: 800 }}>● MESSAGE</span>
              <span>now</span>
            </div>
            <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontSize: 25, fontWeight: 800, color: '#14151B' }}>
              {storyboard.meta.trackTitle}
            </div>
            <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontSize: 22, color: '#4B4F5C', marginTop: 2 }}>
              {lines[0]?.text ?? scene.copy.headline}
            </div>
          </div>

          {/* Popping Photo Chat Bubble Card */}
          <div style={{ position: 'relative', width: 820, height: 760, transformStyle: 'preserve-3d' }}>
            <div
              style={{
                position: 'absolute',
                left: 10,
                top: 0,
                width: 580,
                borderRadius: 28,
                backgroundColor: '#FFFFFF',
                padding: '16px 16px 22px',
                boxShadow: '0 30px 68px rgba(0,0,0,0.22)',
                border: `3px solid ${pal.accent}`,
                transform: `translate3d(0, ${(1 - bubblePop) * 140}px, 75px) scale(${0.75 + bubblePop * 0.25}) rotate(-2.5deg)`,
              }}
            >
              <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontSize: 18, fontWeight: 800, color: pal.accent, marginBottom: 10, paddingLeft: 6 }}>
                {storyboard.meta.trackArtist}
              </div>
              <div style={{ width: '100%', height: 610, borderRadius: 18, overflow: 'hidden' }}>
                <Img src={photoSrc} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos }} />
              </div>
            </div>

            {/* Reply Speech Bubble with Secondary Photo */}
            <div
              style={{
                position: 'absolute',
                right: 0,
                bottom: 0,
                width: 340,
                borderRadius: 24,
                backgroundColor: pal.accent,
                padding: 14,
                boxShadow: '0 24px 52px rgba(0,0,0,0.28)',
                transform: `translate3d(${(1 - secPop) * 120}px, 0, 125px) scale(${0.75 + secPop * 0.25}) rotate(3deg)`,
                opacity: Math.min(1, secPop * 1.5),
              }}
            >
              <div style={{ width: '100%', height: 260, borderRadius: 16, overflow: 'hidden' }}>
                <Img src={secSrc} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            </div>
          </div>

          {/* Live Chat Input Bar Typing Real Sung Lyrics! */}
          <div
            style={{
              width: 820,
              borderRadius: 999,
              backgroundColor: '#FFFFFF',
              boxShadow: '0 20px 50px rgba(0,0,0,0.18)',
              border: '2px solid rgba(0,0,0,0.08)',
              padding: '20px 30px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              transform: 'translateZ(135px)',
            }}
          >
            <div style={{ fontSize: 30, opacity: 0.7 }}>☺</div>
            <div
              style={{
                flex: 1,
                fontFamily: `'${style.typography.sansFont}', sans-serif`,
                fontSize: 32,
                fontWeight: 700,
                color: '#14151B',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '4px 9px',
              }}
            >
              {sungWords.map((w, i) => (
                <span key={i} style={{ color: w.emphasis ? pal.accent : '#14151B' }}>
                  {w.text}
                </span>
              ))}
              <span style={{ display: 'inline-block', width: 4, height: '0.95em', backgroundColor: pal.accent, opacity: caretOn ? 1 : 0.15 }} />
            </div>
            <div style={{ width: 52, height: 52, borderRadius: '50%', backgroundColor: '#25D366', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 900 }}>
              ➤
            </div>
          </div>
        </div>
      );
    }

    /**
     * 4. iOS NOTES + DYNAMIC ISLAND + PHOTO SPLIT (6zarr signature!)
     */
    case 'ios-notes-island': {
      const cardIn = dampedSpring(progress(localFrame, 2, 20), 185, 14, 0.9);
      const islandW = 240 + cameraState.vocalEnergy * 55;
      return (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 32,
            transformStyle: 'preserve-3d',
            transform: inertia,
          }}
        >
          {/* Top iOS Status Bar + Dynamic Island */}
          <div
            style={{
              width: 840,
              borderRadius: 34,
              backgroundColor: '#111218',
              border: '2px solid rgba(255,255,255,0.14)',
              boxShadow: '0 36px 86px rgba(0,0,0,0.5)',
              padding: '28px 36px 38px',
              transform: `translateZ(95px) scale(${0.86 + cardIn * 0.14})`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
              <span style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontSize: 24, fontWeight: 700, color: '#FFFFFF' }}>9:41</span>
              <div
                style={{
                  width: islandW,
                  height: 54,
                  borderRadius: 999,
                  backgroundColor: '#000000',
                  border: '1.5px solid rgba(255,255,255,0.18)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0 18px',
                }}
              >
                <div style={{ width: 22, height: 22, borderRadius: '50%', backgroundColor: pal.accent }} />
                <div style={{ fontFamily: `'${style.typography.monoFont}', monospace`, fontSize: 15, color: '#FFFFFF' }}>
                  {fmtTime(globalSec)}
                </div>
              </div>
              <span style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontSize: 22, fontWeight: 700, color: '#F5B82E' }}>Done</span>
            </div>

            <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontSize: 20, color: '#F5B82E', marginBottom: 22 }}>
              ‹ All iCloud · {storyboard.meta.trackTitle}
            </div>

            {/* Bold Notes Kinetic Lyrics with Active Crimson/Accent Pill */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '10px 14px',
                fontFamily: `'${style.typography.displayFont}', sans-serif`,
                fontSize: 54,
                fontWeight: 800,
                lineHeight: 1.12,
                textTransform: 'uppercase',
              }}
            >
              {sungWords.map((w, i) => {
                const isHot = w.emphasis || i === activeWordIdx;
                return (
                  <span
                    key={i}
                    style={{
                      padding: isHot ? '4px 18px' : '4px 0',
                      borderRadius: 12,
                      backgroundColor: isHot ? pal.accent : 'transparent',
                      color: '#FFFFFF',
                    }}
                  >
                    {w.text}
                  </span>
                );
              })}
              <span style={{ display: 'inline-block', width: 6, height: '0.92em', backgroundColor: '#F5B82E', opacity: caretOn ? 1 : 0.15 }} />
            </div>

            {/* Embedded Note Photo Attachment */}
            <div style={{ marginTop: 30, width: '100%', height: 610, borderRadius: 22, overflow: 'hidden', position: 'relative' }}>
              <Img
                src={photoSrc}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: objPos,
                  transform: `scale(${1.02 + flow * 0.08})`,
                }}
              />
            </div>
          </div>
        </div>
      );
    }

    /**
     * 5. SPOTIFY / APPLE MUSIC DOF LYRICS STAGE (6zarr / itzy signature!)
     */
    case 'spotify-lyrics-player': {
      return (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            transformStyle: 'preserve-3d',
            transform: inertia,
          }}
        >
          {/* Full-Bleed Blurred Ambient Album Art Backdrop */}
          <div style={{ position: 'absolute', inset: -240, transform: 'translateZ(-120px) scale(1.2)', filter: 'blur(38px) saturate(145%) brightness(0.68)' }}>
            <Img src={photoSrc} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos }} />
          </div>

          {/* Crisp Floating Album Card + Live DOF Lyrics Sheet */}
          <div
            style={{
              width: 840,
              borderRadius: 38,
              backgroundColor: 'rgba(18, 20, 28, 0.58)',
              border: '2px solid rgba(255,255,255,0.2)',
              boxShadow: '0 40px 90px rgba(0,0,0,0.45)',
              padding: '34px 38px',
              display: 'flex',
              flexDirection: 'column',
              gap: 28,
              transform: 'translateZ(80px)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
              <div style={{ width: 132, height: 132, borderRadius: 22, overflow: 'hidden', boxShadow: '0 16px 36px rgba(0,0,0,0.42)' }}>
                <Img src={photoSrc} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos }} />
              </div>
              <div>
                <div style={{ fontFamily: `'${style.typography.monoFont}', monospace`, fontSize: 16, letterSpacing: '0.18em', color: pal.highlight, fontWeight: 800 }}>
                  LYRICS · SYNCED
                </div>
                <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontSize: 34, fontWeight: 800, color: '#FFFFFF', marginTop: 4 }}>
                  {storyboard.meta.trackTitle}
                </div>
                <div style={{ fontFamily: `'${style.typography.sansFont}', sans-serif`, fontSize: 22, color: 'rgba(255,255,255,0.72)' }}>
                  {storyboard.meta.trackArtist}
                </div>
              </div>
            </div>

            {/* Stacked Depth-of-Field Lyrics */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, padding: '14px 0', minHeight: 420, justifyContent: 'center' }}>
              {(lines.length > 0 ? lines : [{ text: fallbackHeadline, startSec: 0, endSec: 4, words: sungWords }]).map((ln, li) => {
                const active = localSec >= ln.startSec - 0.1 && localSec <= ln.endSec + 0.18;
                return (
                  <div
                    key={li}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '6px 12px',
                      filter: active ? undefined : 'blur(3.2px)',
                      opacity: active ? 1 : 0.45,
                      transform: `scale(${active ? 1.04 : 0.92})`,
                      transformOrigin: 'left center',
                    }}
                  >
                    {ln.words.map((w, wi) => {
                      const sung = localSec >= w.startSec - 0.04;
                      return (
                        <span
                          key={wi}
                          style={{
                            fontFamily: `'${style.typography.sansFont}', sans-serif`,
                            fontSize: 56,
                            fontWeight: 900,
                            letterSpacing: '-0.03em',
                            lineHeight: 1.08,
                            color: sung ? (w.emphasis ? pal.highlight : '#FFFFFF') : 'rgba(255,255,255,0.38)',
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

            {/* Bottom Player Scrubber Controls */}
            <div>
              <div style={{ height: 7, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.24)', overflow: 'hidden' }}>
                <div style={{ width: `${trackPct}%`, height: '100%', backgroundColor: pal.highlight }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontFamily: `'${style.typography.monoFont}', monospace`, fontSize: 16, color: 'rgba(255,255,255,0.72)' }}>
                <span>{fmtTime(globalSec)}</span>
                <span>⏮ &nbsp;&nbsp; ❚❚ &nbsp;&nbsp; ⏭</span>
                <span>{fmtTime(totalSec)}</span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    /**
     * 6. FIGMA LIVE RESIZING ARTBOARD (yvrtify / Lia signature!)
     * Animated mouse cursor actively drags & RESIZES the photo frames live while
     * Venetian accent bars retract, curved arrows draw themselves, and words snap into bounding boxes!
     */
    case 'figma-live-studio':
    default: {
      // Live dynamic resizing of photo frame driven by audio flow!
      const resizeW = 460 + aeLiquidOut(flow) * 120;
      const resizeH = 540 + aeLiquidOut(flow) * 110;
      const barClose = 1 - aeLiquidOut(progress(localFrame, 1, 14));
      const secSpring = dampedSpring(progress(localFrame, 8, 22), 195, 13.5, 0.88);
      const arrowDash = Math.max(0, 220 * (1 - aeLiquidOut(progress(localFrame, 6, 20))));

      // Cursor tracks live from bottom-right resize corner of Frame 1 -> over to Sung Lyric Box!
      const curT = aeLiquidWhip(flow);
      const curX = 110 + resizeW + curT * 140;
      const curY = 260 + resizeH - curT * 90;

      const handles = () => (
        <>
          {[
            { top: -9, left: -9 },
            { top: -9, right: -9 },
            { bottom: -9, left: -9 },
            { bottom: -9, right: -9 },
          ].map((pos, i) => (
            <div key={i} style={{ position: 'absolute', width: 18, height: 18, borderRadius: '50%', backgroundColor: '#FFFFFF', border: `3.5px solid ${pal.accent}`, ...pos }} />
          ))}
        </>
      );

      return (
        <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: inertia }}>
          {/* Live Resizing Frame 1 */}
          <div
            style={{
              position: 'absolute',
              left: 110,
              top: 260,
              width: resizeW,
              height: resizeH,
              border: `4px solid ${pal.accent}`,
              backgroundColor: pal.surface,
              boxShadow: '0 28px 60px rgba(0,0,0,0.2)',
              transform: 'translateZ(35px) rotate(-2.2deg)',
            }}
          >
            <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
              <Img src={photoSrc} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: objPos }} />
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
              <div style={{ position: 'absolute', top: '33.3%', left: 0, right: 0, height: 2, background: `${pal.accent}99` }} />
              <div style={{ position: 'absolute', top: '66.6%', left: 0, right: 0, height: 2, background: `${pal.accent}99` }} />
            </div>
            {handles()}
            {/* Live Figma Dimension Pill */}
            <div
              style={{
                position: 'absolute',
                left: '50%',
                bottom: -36,
                transform: 'translateX(-50%)',
                backgroundColor: pal.accent,
                color: '#FFFFFF',
                padding: '4px 14px',
                borderRadius: 6,
                fontFamily: `'${style.typography.monoFont}', monospace`,
                fontSize: 16,
                fontWeight: 700,
                whiteSpace: 'nowrap',
              }}
            >
              {Math.round(resizeW)} × {Math.round(resizeH)}
            </div>
          </div>

          {/* Secondary Overlapping Frame 2 Popping In */}
          <div
            style={{
              position: 'absolute',
              right: 85,
              top: 660,
              width: 480,
              height: 550,
              border: `4px solid ${pal.accent}`,
              backgroundColor: pal.surface,
              boxShadow: '0 30px 64px rgba(0,0,0,0.26)',
              transform: `translate3d(${(1 - secSpring) * 140}px, 0, 85px) scale(${0.82 + secSpring * 0.18}) rotate(2.6deg)`,
              opacity: Math.min(1, secSpring * 1.6),
            }}
          >
            <div style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
              <Img src={secSrc} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            {handles()}
          </div>

          {/* Hand-Drawn Vector Curved Arrow Drawing Itself Live! */}
          <svg width="260" height="200" viewBox="0 0 260 200" style={{ position: 'absolute', right: 120, top: 430, transform: 'translateZ(110px)' }}>
            <path
              d="M 20 140 Q 120 20 220 90"
              fill="none"
              stroke={pal.accent}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="220"
              strokeDashoffset={arrowDash}
            />
            <path d="M 202 74 L 224 92 L 198 104" fill="none" stroke={pal.accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" opacity={arrowDash < 35 ? 1 : 0} />
          </svg>

          {/* Dashed Lyric Bounding Box Building Word-by-Word */}
          <div
            style={{
              position: 'absolute',
              left: 95,
              right: 95,
              bottom: 245,
              padding: '22px 32px',
              border: `3.5px dashed ${pal.accent}`,
              backgroundColor: 'rgba(255,255,255,0.95)',
              boxShadow: '0 22px 50px rgba(0,0,0,0.2)',
              transform: 'translateZ(135px) rotate(-1.6deg)',
            }}
          >
            {handles()}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px 14px' }}>
              {sungWords.map((w, i) => (
                <span
                  key={i}
                  style={{
                    fontFamily: `'${style.typography.displayFont}', sans-serif`,
                    fontSize: 52,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    color: w.emphasis ? pal.accent : '#16171E',
                  }}
                >
                  {w.text}
                </span>
              ))}
            </div>
          </div>

          {/* Animated OS Mouse Pointer Live-Dragging */}
          <svg
            width="48"
            height="48"
            viewBox="0 0 32 32"
            style={{
              position: 'absolute',
              left: curX,
              top: curY,
              transform: 'translateZ(160px)',
              filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.38))',
            }}
          >
            <path d="M4 3 L24 14 L15 17 L11 27 Z" fill="#111115" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
          </svg>
        </div>
      );
    }
  }
};
