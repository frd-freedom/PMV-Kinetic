export interface PhotoMeta {
  id: string;
  index: number;
  sourceName: string;
  assetFile: string;
  cutoutFile: string | null;
  hasCutout: boolean;
  width: number;
  height: number;
  aspectRatio: number;
  orientation: 'portrait' | 'landscape' | 'square';
  focusX: number;
  focusY: number;
  brightness: number;
  saturation: number;
  dominantColors: string[];
  qualityScore: number;
}

export interface StylePalette {
  canvas: string;
  canvasAlt: string;
  ink: string;
  inkSecondary: string;
  accent: string;
  accentSecondary: string;
  highlight: string;
  surface: string;
  surfaceBorder: string;
  gridColor: string;
}

export interface StylePreset {
  id: string;
  name: string;
  inspiredBy: string[];
  palette: StylePalette;
  typography: {
    displayFont: string;
    sansFont: string;
    serifFont: string;
    monoFont: string;
    allowOutlineStack: boolean;
    allowBoundingBox: boolean;
  };
  vfx: {
    filmGrain: number;
    prismLeak: number;
    chromaticAberration: number;
    halftoneDots: boolean;
    roundedViewportFrame: boolean;
    persistentWaveform: boolean;
  };
  preferredArchetypes: string[];
  preferredThreeObject:
    | 'color-cube'
    | 'torus-ring'
    | 'floating-rings'
    | 'prism-spheres'
    | 'wire-grid-and-stars';
}

export type ReferenceUIWorld =
  | 'editorial-stage'
  | 'pure-kinetic-stage'
  | 'ig-notes-to-profile'
  | 'ios-lockscreen-stack'
  | 'whatsapp-chat-pop'
  | 'ios-notes-island'
  | 'spotify-lyrics-player'
  | 'figma-live-studio';

export type PhotoArchetype =
  | 'cutout-sticker-3d'
  | 'sliced-mosaic-3d'
  | 'vinyl-cd-spin'
  | 'figma-frames-dual'
  | 'social-ui-carousel'
  | 'polaroid-tilt-depth'
  | 'split-screen-contrast'
  | 'fullbleed-kinetic-punch';

export type LyricStyle =
  | 'kinetic-word-cascade'
  | 'live-typewriter-ui'
  | 'spotify-dof-lyrics'
  | 'sticker-cutout-occlusion'
  | 'editorial-collage-highlight'
  | 'figma-drag-build'
  | 'bold-bar-slam'
  | 'airy-tracked-echo';

export interface LyricWord {
  text: string;
  startSec: number;
  endSec: number;
  emphasis: boolean;
}

export interface LyricLine {
  text: string;
  startSec: number;
  endSec: number;
  words: LyricWord[];
}

export type TypographyStyle =
  | 'typewriter-cursor'
  | 'figma-bbox'
  | 'outline-stack'
  | 'label-bars'
  | 'word-spring-pop'
  | 'tracking-expand'
  | 'highlight-wipe';

export type TransitionType =
  | 'cam-whip-orbit-left'
  | 'cam-whip-orbit-right'
  | 'cam-dolly-plunge'
  | 'cam-dolly-pull-spin'
  | 'cam-tilt-crane-down'
  | 'cam-tilt-crane-up'
  | 'iris-reveal-zoom'
  | 'blinds-mask-cut'
  | 'clean-beat-cut'
  | 'obj-circle-portal-morph'
  | 'obj-vinyl-roll-wipe'
  | 'obj-ribbon-liquid-wave'
  | 'obj-shutter-blade-iris'
  | 'obj-card-zoom-portal';

export type MovecamBlueprint =
  | 'text-to-photo-swoop'
  | 'photo-to-text-pullout'
  | 'dual-photo-track'
  | 'ui-scroll-dive'
  | 'orbital-showcase-arc';

export type CameraRigType = MovecamBlueprint;

export type BeatPumpMode = 'off' | 'auto' | 'on';

export type EasingPresetName =
  | 'aeSnappyOut'
  | 'aeExpoOut'
  | 'aeWhipCurve'
  | 'aeSmoothDrift'
  | 'aeAnticipateOut'
  | 'aeSpringOvershoot';

export type UIOverlayType =
  | 'ios-lockscreen-music'
  | 'notes-dynamic-island'
  | 'figma-guides'
  | 'camcorder-rec'
  | 'notification-banner'
  | 'minimal-hud';

export interface SpatialTransform {
  x: number;
  y: number;
  z: number;
  rotateY?: number;
  rotateZ?: number;
  scale?: number;
}

export interface CameraWaypoint {
  t: number; // normalized 0..1 inside scene
  targetX: number; // world X camera focuses on
  targetY: number; // world Y camera focuses on
  zoomZ: number; // positive = zoom/dolly IN closer, negative = pull OUT wider
  rotateX: number; // degrees pitch
  rotateY: number; // degrees yaw/orbit
  rotateZ: number; // degrees Dutch roll
  dofBlur: number; // background depth-of-field blur
  easing: EasingPresetName;
}

export interface ScenePlan {
  id: string;
  index: number;
  section: string;
  intensity: 'low' | 'medium' | 'high';
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
  durationFrames: number;
  photo: PhotoMeta;
  secondaryPhoto: PhotoMeta | null;
  crop: {
    zoom: number;
    shiftX: number;
    shiftY: number;
  };
  photoArchetype: PhotoArchetype;
  uiWorld?: ReferenceUIWorld | null;
  kineticPattern?:
    | 'staircase-3d-cascade'
    | 'poster-grid-slam'
    | 'orbital-word-tunnel'
    | 'axis-flip-kinetic';
  typographyStyle: TypographyStyle;
  lyricStyle?: LyricStyle;
  lyricLines?: LyricLine[];
  hasLyrics?: boolean;
  textZone: 'top' | 'bottom';
  copy: {
    eyebrow: string;
    headline: string;
    subline: string;
    badge: string;
  };
  cameraRig: MovecamBlueprint;
  customWaypoints?: CameraWaypoint[] | null;
  easing: EasingPresetName;
  transitionIn: TransitionType;
  transitionOut: TransitionType;
  transitionFrames: number;
  uiOverlay: UIOverlayType;
  invertCanvas: boolean;
  paletteOverride?: Partial<StylePalette> | null;
  rackFocus: boolean;
  threeObject: StylePreset['preferredThreeObject'];
  showSpeedLines: boolean;
  beatPumpIntensity: number; // 0 = smooth cinematic (default), 0.35 = subtle drop, 1.0 = explicit jedag-jedug
  beatHits: {
    kicks: number[];
    snares: number[];
    beats: number[];
  };
}

export interface StoryboardData {
  version: string;
  assetPrefix: string;
  meta: {
    trackTitle: string;
    trackArtist: string;
    durationSec: number;
    fps: number;
    width: number;
    height: number;
    totalFrames: number;
    bpm: number;
    photoCount: number;
    sceneCount: number;
    audioAsset: string;
    beatPumpMode: BeatPumpMode;
    lyricsSource?: string;
    lyricLineCount?: number;
  };
  style: StylePreset;
  audio: {
    bpm: number;
    summary: {
      avgEnergy: number;
      dynamicRange: number;
      bassRatio: number;
      tempoClass: 'slow' | 'medium' | 'fast';
      beatCount: number;
      kickCount: number;
      snareCount: number;
    };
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
  };
  scenes: ScenePlan[];
}
