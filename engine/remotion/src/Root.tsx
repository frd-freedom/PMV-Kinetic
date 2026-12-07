import React from 'react';
import { Composition } from 'remotion';
import { BespokePMV, projectData } from './compositions/BespokePMV';
import { PMVComposition, PMVCompositionProps } from './compositions/PMVComposition';
import { StoryboardData } from './types/storyboard';

const FALLBACK_STORYBOARD: StoryboardData = {
  version: '1.0.0',
  assetPrefix: '_preview',
  meta: {
    trackTitle: 'KINETIC TYPOGRAPHY PMV',
    trackArtist: 'STUDIO PREVIEW',
    durationSec: 5,
    fps: 30,
    width: 1080,
    height: 1920,
    totalFrames: 150,
    bpm: 120,
    photoCount: 0,
    sceneCount: 0,
    audioAsset: 'original_audio.m4a',
    beatPumpMode: 'off',
  },
  style: {
    id: 'vector-editorial',
    name: 'Vector Editorial Canvas',
    inspiredBy: ['yvrtify', 'dapieee'],
    palette: {
      canvas: '#FFFFFF',
      canvasAlt: '#F6F6F8',
      ink: '#18181D',
      inkSecondary: '#52525E',
      accent: '#E63329',
      accentSecondary: '#18181D',
      highlight: '#FFE14D',
      surface: '#FFFFFF',
      surfaceBorder: '#222228',
      gridColor: 'rgba(24,24,29,0.09)',
    },
    typography: {
      displayFont: 'Syne',
      sansFont: 'Space Grotesk',
      serifFont: 'Playfair Display',
      monoFont: 'JetBrains Mono',
      allowOutlineStack: true,
      allowBoundingBox: true,
    },
    vfx: {
      filmGrain: 0.04,
      prismLeak: 0,
      chromaticAberration: 0.35,
      halftoneDots: true,
      roundedViewportFrame: false,
      persistentWaveform: true,
    },
    preferredArchetypes: ['figma-frames-dual'],
    preferredThreeObject: 'wire-grid-and-stars',
  },
  audio: {
    bpm: 120,
    summary: {
      avgEnergy: 0.5,
      dynamicRange: 0.4,
      bassRatio: 1.0,
      tempoClass: 'medium',
      beatCount: 0,
      kickCount: 0,
      snareCount: 0,
    },
    beats: [],
    downbeats: [],
    kicks: [],
    snares: [],
    sections: [],
    frameEnvelope: { rms: [0.3], bass: [0.3], mid: [0.3], high: [0.3] },
  },
  scenes: [],
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="BespokePMV"
        component={BespokePMV}
        durationInFrames={Math.max(30, projectData.totalFrames || 150)}
        fps={projectData.fps || 30}
        width={projectData.width || 1080}
        height={projectData.height || 1920}
        calculateMetadata={() => ({
          durationInFrames: Math.max(30, projectData.totalFrames || 150),
          fps: projectData.fps || 30,
          width: projectData.width || 1080,
          height: projectData.height || 1920,
        })}
      />
      <Composition
        id="KineticPMV"
        component={PMVComposition as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          storyboard: FALLBACK_STORYBOARD,
          enableWebGL: true,
        }}
        calculateMetadata={({ props }) => {
          const p = props as unknown as PMVCompositionProps;
          const sb = p.storyboard ?? FALLBACK_STORYBOARD;
          return {
            durationInFrames: Math.max(30, sb.meta.totalFrames),
            fps: sb.meta.fps || 30,
            width: sb.meta.width || 1080,
            height: sb.meta.height || 1920,
          };
        }}
      />
    </>
  );
};
