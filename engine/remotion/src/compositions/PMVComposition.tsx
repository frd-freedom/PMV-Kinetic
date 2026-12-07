import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ScenePlan, StoryboardData } from '../types/storyboard';
import { computeCameraState, getSceneSpatialLayout } from '../motion/camera3d';
import { BackgroundStage } from '../components/BackgroundStage';
import { ThreeScene3D } from '../components/ThreeScene3D';
import { PhotoStage } from '../components/PhotoStage';
import { KineticTypography } from '../components/KineticTypography';
import { LyricChoreographer } from '../components/LyricChoreographer';
import { ReferenceUIStages } from '../components/ReferenceUIStages';
import { PureKineticStage } from '../components/PureKineticStage';
import { DynamicUI } from '../components/DynamicUI';
import { TransitionWrapper } from '../components/Transitions';
import { VisualEffects } from '../components/VisualEffects';

interface SceneLayerProps {
  storyboard: StoryboardData;
  scene: ScenePlan;
  enableWebGL: boolean;
}

const SceneLayer: React.FC<SceneLayerProps> = ({ storyboard, scene, enableWebGL }) => {
  const localFrame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const globalFrame = scene.startFrame + localFrame;

  const env = storyboard.audio.frameEnvelope;
  const idx = Math.max(0, Math.min(env.bass.length - 1, globalFrame));
  const bass = env.bass[idx] ?? 0.25;
  const mid = env.mid[idx] ?? 0.25;

  const layout = useMemo(() => getSceneSpatialLayout(scene), [scene]);
  const cameraState = computeCameraState(
    scene,
    layout,
    localFrame,
    fps,
    bass,
    env.rms,
    env.mid
  );
  const inverted = scene.invertCanvas;
  const isPureKinetic = scene.uiWorld === 'pure-kinetic-stage';
  const usesUIWorld = Boolean(scene.uiWorld && scene.uiWorld !== 'editorial-stage' && !isPureKinetic);

  // Support per-scene bespoke palette overrides from the AI Creative Director
  const effectiveStyle = useMemo(() => {
    if (!scene.paletteOverride) return storyboard.style;
    return {
      ...storyboard.style,
      palette: { ...storyboard.style.palette, ...scene.paletteOverride },
    };
  }, [storyboard.style, scene.paletteOverride]);

  // Unified 6-DOF Liquid 3D Camera Matrix (with audio-coupled flow & Steadicam banking!)
  const cameraTransform = `perspective(${cameraState.fov}px) translate3d(${cameraState.worldX.toFixed(
    2
  )}px, ${cameraState.worldY.toFixed(2)}px, ${cameraState.worldZ.toFixed(
    2
  )}px) rotateX(${cameraState.rotateX.toFixed(2)}deg) rotateY(${cameraState.rotateY.toFixed(
    2
  )}deg) rotateZ(${cameraState.rotateZ.toFixed(2)}deg)`;

  return (
    <TransitionWrapper scene={scene} style={effectiveStyle} localFrame={localFrame}>
      <AbsoluteFill
        style={{
          overflow: 'hidden',
          backgroundColor: inverted ? effectiveStyle.palette.canvasAlt : effectiveStyle.palette.canvas,
          filter:
            cameraState.motionBlurPx > 0.35
              ? `blur(${(cameraState.motionBlurPx * 0.42).toFixed(2)}px)`
              : undefined,
        }}
      >
        {/* Layer 1 (Z = -280px): Far editorial background & ghost typography */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformStyle: 'preserve-3d',
            transform: cameraTransform,
          }}
        >
          <BackgroundStage
            scene={scene}
            style={effectiveStyle}
            cameraState={cameraState}
            localFrame={localFrame}
            fps={fps}
            inverted={inverted}
          />
        </div>

        {/* Layer 2 (Mid-Back WebGL 3D): Real Three.js Floor Grid & Hero Geometry behind subject */}
        {enableWebGL && (
          <ThreeScene3D
            width={width}
            height={height}
            scene={scene}
            style={effectiveStyle}
            cameraState={cameraState}
            localFrame={localFrame}
            fps={fps}
            bass={bass}
            mid={mid}
            inverted={inverted}
          />
        )}

        {/* Layer 3 (3D Spatial World): Living Reference UI Worlds OR Editorial Photo + Word-Synced Lyrics */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformStyle: 'preserve-3d',
            transform: cameraTransform,
          }}
        >
          {isPureKinetic ? (
            <PureKineticStage
              scene={scene}
              style={effectiveStyle}
              cameraState={cameraState}
              localFrame={localFrame}
              fps={fps}
              inverted={inverted}
            />
          ) : usesUIWorld ? (
            <ReferenceUIStages
              storyboard={{ ...storyboard, style: effectiveStyle }}
              scene={scene}
              style={effectiveStyle}
              cameraState={cameraState}
              globalFrame={globalFrame}
              localFrame={localFrame}
              fps={fps}
            />
          ) : (
            <>
              <PhotoStage
                scene={scene}
                style={effectiveStyle}
                assetPrefix={storyboard.assetPrefix}
                cameraState={cameraState}
                photoPos={layout.photoPos}
                localFrame={localFrame}
                fps={fps}
                inverted={inverted}
              />

              {scene.hasLyrics && scene.lyricLines && scene.lyricLines.length > 0 ? (
                <LyricChoreographer
                  scene={scene}
                  style={effectiveStyle}
                  cameraState={cameraState}
                  textPos={layout.textPos}
                  localFrame={localFrame}
                  fps={fps}
                  inverted={inverted}
                />
              ) : (
                <KineticTypography
                  scene={scene}
                  style={effectiveStyle}
                  cameraState={cameraState}
                  textPos={layout.textPos}
                  localFrame={localFrame}
                  fps={fps}
                  inverted={inverted}
                />
              )}
            </>
          )}
        </div>

        {/* Layer 4 (Screen-Space OS Chrome & Live Audio Waveform — hidden when scene IS a full OS UI world) */}
        {!usesUIWorld && (
          <DynamicUI
            storyboard={{ ...storyboard, style: effectiveStyle }}
            scene={scene}
            cameraState={cameraState}
            globalFrame={globalFrame}
            localFrame={localFrame}
            inverted={inverted}
          />
        )}

        {/* Layer 5 (Restrained VFX) */}
        <VisualEffects
          style={effectiveStyle}
          cameraState={cameraState}
          globalFrame={globalFrame}
          bass={bass}
        />
      </AbsoluteFill>
    </TransitionWrapper>
  );
};

export interface PMVCompositionProps {
  storyboard: StoryboardData;
  enableWebGL?: boolean;
}

export const PMVComposition: React.FC<PMVCompositionProps> = ({
  storyboard,
  enableWebGL = true,
}) => {
  const audioSrc = staticFile(`${storyboard.assetPrefix}/${storyboard.meta.audioAsset}`);

  return (
    <AbsoluteFill style={{ backgroundColor: storyboard.style.palette.canvas }}>
      <Audio src={audioSrc} />

      {storyboard.scenes.map((scene, idx) => {
        const isLast = idx === storyboard.scenes.length - 1;
        const nextTrans = !isLast ? storyboard.scenes[idx + 1].transitionIn : '';
        // Continuous object transitions get a 15-frame overlap so Scene A glides continuously behind the morph/wipe!
        const overlapTail = isLast
          ? 0
          : nextTrans.startsWith('obj-')
          ? 15
          : Math.min(8, storyboard.scenes[idx + 1].transitionFrames);
        const seqDuration = Math.min(
          storyboard.meta.totalFrames - scene.startFrame,
          scene.durationFrames + overlapTail
        );
        if (seqDuration <= 0) return null;

        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={seqDuration}
            name={`${scene.id}_${scene.uiWorld || scene.cameraRig}`}
          >
            <SceneLayer
              storyboard={storyboard}
              scene={scene}
              enableWebGL={enableWebGL}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
