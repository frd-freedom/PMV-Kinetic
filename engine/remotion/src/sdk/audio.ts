import { staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { computeAudioFlow, beatImpulse } from '../motion/easing';
import { PhotoMeta } from '../types/storyboard';

export interface ProjectDataSchema {
  jobId: string;
  trackTitle: string;
  trackArtist: string;
  durationSec: number;
  fps: number;
  width: number;
  height: number;
  totalFrames: number;
  bpm: number;
  audioAsset: string;
  beats: number[];
  downbeats: number[];
  kicks: number[];
  snares: number[];
  sections: Array<{
    label: string;
    start: number;
    end: number;
    energy: number;
    bass: number;
    intensity: string;
  }>;
  frameEnvelope: {
    rms: number[];
    bass: number[];
    mid: number[];
    high: number[];
  };
  photos: PhotoMeta[];
}

export function jobAsset(jobId: string, filename: string): string {
  return staticFile(`${jobId}/${filename}`);
}

/** Returns live 30 FPS real audio metrics (`rms`, `bass`, `mid`, `high`, `vocalFlow`) at current frame. */
export function useAudioSync(
  data: ProjectDataSchema,
  sceneStartFrame = 0,
  sceneDurationFrames?: number
) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const globalFrame = sceneStartFrame + frame;
  const sec = globalFrame / fps;
  const dur = sceneDurationFrames ?? data.totalFrames;

  const env = data.frameEnvelope;
  const idx = Math.max(0, Math.min(env.rms.length - 1, globalFrame));
  const rms = env.rms[idx] ?? 0.25;
  const bass = env.bass[idx] ?? 0.25;
  const mid = env.mid[idx] ?? 0.25;
  const high = env.high[idx] ?? 0.25;

  const { flow, vocalEnergy } = computeAudioFlow(env.rms, env.mid, sceneStartFrame, dur, frame);
  const kickHit = beatImpulse(sec, data.kicks, 9.0);
  const snareHit = beatImpulse(sec, data.snares, 10.5);
  const beatHit = beatImpulse(sec, data.beats, 7.5);

  return {
    frame,
    globalFrame,
    sec,
    localSec: frame / fps,
    rms,
    bass,
    mid,
    high,
    vocalFlow: flow,
    vocalEnergy,
    kickHit,
    snareHit,
    beatHit,
  };
}
