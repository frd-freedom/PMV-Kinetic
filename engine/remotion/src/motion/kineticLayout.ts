import { LyricWord, ScenePlan } from '../types/storyboard';
import { SemanticIllustrationType } from '../components/LyricIllustrations';
import { aeLiquidWhip } from './easing';

export type KineticPatternType =
  | 'staircase-3d-cascade'
  | 'poster-grid-slam'
  | 'orbital-word-tunnel'
  | 'axis-flip-kinetic';

export interface PlacedKineticWord {
  word: LyricWord;
  index: number;
  x: number; // world X relative to center
  y: number; // world Y relative to center
  z: number; // world Z depth
  rotateZ: number; // degrees
  rotateY: number; // degrees
  fontSize: number;
  variant: 'solid' | 'accent' | 'outline' | 'pill' | 'italic';
  animator: 'mask-rise' | 'char-spring' | 'flip-3d' | 'tracking-squeeze';
  illustration?: SemanticIllustrationType;
  illusOffsetX?: number;
  illusOffsetY?: number;
}

/**
 * Automatic English + Indonesian Semantic Keyword -> Animated Vector Illustration Mapper
 * Detects rich visual nouns/verbs in the actual sung lyrics so illustrations appear
 * right beside the matching word at its exact vocal timestamp!
 */
export function detectWordIllustration(rawWord: string): SemanticIllustrationType | undefined {
  const w = rawWord.toLowerCase().replace(/[^a-z']/g, '');
  if (!w) return undefined;

  if (/^(eyes?|staring|look|looking|see|seeing|mata|tatap|lihat)$/.test(w)) return 'eyes';
  if (/^(hearts?|love|loving|loved|cinta|hati|sayang|rindu)$/.test(w)) return 'heart';
  if (/^(night|dark|darkness|moon|midnight|sleep|bed|malam|gelap|bulan|tidur)$/.test(w)) return 'moon-night';
  if (/^(clouds?|smoke|sky|dream|dreaming|awan|langit|mimpi)$/.test(w)) return 'clouds';
  if (/^(head|mind|messing|mess|think|thinking|crazy|kepala|pikiran|pusing)$/.test(w)) return 'mind-spiral';
  if (/^(stars?|shine|shining|light|spark|bright|bintang|cahaya|sinar)$/.test(w)) return 'stars';
  if (/^(music|sound|song|dance|dancing|vibe|rhythm|goyang|lagu|nada|irama)$/.test(w)) return 'music-vinyl';
  if (/^(time|clock|wait|waiting|forever|moment|waktu|jam|detik)$/.test(w)) return 'clock';
  if (/^(fire|hot|burn|burning|edge|far|flame|api|panas)$/.test(w)) return 'fire-spark';
  if (/^(sorry|cry|crying|tears?|rain|sad|down|maaf|hujan|tangis|sedih)$/.test(w)) return 'rain-tears';
  if (/^(world|earth|around|universe|dunia|bumi|semesta)$/.test(w)) return 'world-globe';
  if (/^(leave|run|running|go|drive|ride|steering|move|moves|pergi|lari)$/.test(w)) return 'arrows-motion';
  return undefined;
}

/**
 * Computes exact 3D spatial placements for EVERY sung word in a `pure-kinetic-stage` scene.
 * Shared by BOTH `PureKineticStage.tsx` (rendering) and `camera3d.ts` (per-word 3D camera lock-on!)
 * so the camera ALWAYS aims dead-center at the exact word being sung!
 */
export function layoutKineticWords(scene: ScenePlan): {
  pattern: KineticPatternType;
  placed: PlacedKineticWord[];
} {
  const words: LyricWord[] = (scene.lyricLines ?? []).flatMap((l) => l.words);
  const safeWords: LyricWord[] =
    words.length > 0
      ? words
      : scene.copy.headline.split(/\s+/).map((t, i, arr) => ({
          text: t,
          startSec: (i / Math.max(1, arr.length)) * 1.4,
          endSec: ((i + 1) / Math.max(1, arr.length)) * 1.4,
          emphasis: i === arr.length - 1,
        }));

  const patterns: KineticPatternType[] = [
    'staircase-3d-cascade',
    'poster-grid-slam',
    'orbital-word-tunnel',
    'axis-flip-kinetic',
  ];
  const pattern: KineticPatternType =
    (scene.kineticPattern as KineticPatternType) || patterns[scene.index % patterns.length];

  const dir = scene.index % 2 === 0 ? 1 : -1;
  const usedIllus = new Set<SemanticIllustrationType>();
  const animators: PlacedKineticWord['animator'][] = [
    'mask-rise',
    'char-spring',
    'flip-3d',
    'tracking-squeeze',
  ];

  const placed: PlacedKineticWord[] = safeWords.map((word, idx) => {
    // Allow at most 2 distinct semantic illustrations per scene so composition stays crisp & high-craft
    let illus = detectWordIllustration(word.text);
    if (illus && (usedIllus.has(illus) || usedIllus.size >= 2)) {
      illus = undefined;
    } else if (illus) {
      usedIllus.add(illus);
    }

    const baseSize = word.emphasis
      ? word.text.length > 8
        ? 98
        : 128
      : word.text.length > 8
      ? 72
      : 92;

    const variant: PlacedKineticWord['variant'] = word.emphasis
      ? idx % 2 === 0
        ? 'accent'
        : 'pill'
      : idx % 4 === 1
      ? 'italic'
      : idx % 4 === 3
      ? 'outline'
      : 'solid';

    const animator = animators[(idx + scene.index) % animators.length];

    switch (pattern) {
      /**
       * 1. STAIRCASE 3D CASCADE — Sweeping diagonal editorial path across 3D space!
       */
      case 'staircase-3d-cascade': {
        const stepX = dir * ((idx % 3) - 1) * 260;
        const stepY = (idx - (safeWords.length - 1) / 2) * 190;
        const stepZ = (idx % 3) * 75 - 40;
        return {
          word,
          index: idx,
          x: stepX,
          y: stepY,
          z: stepZ,
          rotateZ: dir * ((idx % 2 === 0 ? -3.5 : 3.2)),
          rotateY: dir * ((idx % 3 - 1) * -9),
          fontSize: baseSize,
          variant,
          animator,
          illustration: illus,
          illusOffsetX: idx % 2 === 0 ? 250 : -250,
          illusOffsetY: -65,
        };
      }

      /**
       * 2. POSTER GRID SLAM (yvrtify / dapieee DNA) — Tight interlocking graphic poster blocks
       */
      case 'poster-grid-slam': {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const totalRows = Math.ceil(safeWords.length / 2);
        const x = (col === 0 ? -155 : 165) * dir;
        const y = (row - (totalRows - 1) / 2) * 205;
        const z = word.emphasis ? 75 : 15;
        return {
          word,
          index: idx,
          x,
          y,
          z,
          rotateZ: col === 0 ? -2.2 : 2.2,
          rotateY: col === 0 ? 6 : -6,
          fontSize: baseSize,
          variant,
          animator,
          illustration: illus,
          illusOffsetX: col === 0 ? -235 : 235,
          illusOffsetY: -70,
        };
      }

      /**
       * 3. ORBITAL WORD TUNNEL (zeemo / Lia DNA) — Words receding in true Z-depth so camera flies THROUGH them!
       */
      case 'orbital-word-tunnel': {
        const angle = idx * 1.15;
        const x = Math.sin(angle) * 240 * dir;
        const y = (idx - (safeWords.length - 1) / 2) * 165;
        const z = -idx * 165 + 220;
        return {
          word,
          index: idx,
          x,
          y,
          z,
          rotateZ: Math.cos(angle) * 4.5,
          rotateY: -Math.sin(angle) * 14,
          fontSize: baseSize,
          variant,
          animator,
          illustration: illus,
          illusOffsetX: x >= 0 ? -245 : 245,
          illusOffsetY: -50,
        };
      }

      /**
       * 4. AXIS-FLIP KINETIC — Iconic After Effects 90° camera roll midway through the phrase!
       */
      case 'axis-flip-kinetic':
      default: {
        const half = Math.max(1, Math.floor(safeWords.length / 2));
        const flipped = idx >= half;
        if (!flipped) {
          return {
            word,
            index: idx,
            x: (idx - (half - 1) / 2) * 130,
            y: (idx - (half - 1) / 2) * 155 - 120,
            z: 20 + idx * 35,
            rotateZ: 0,
            rotateY: 0,
            fontSize: baseSize,
            variant,
            animator,
            illustration: illus,
            illusOffsetX: 240,
            illusOffsetY: -70,
          };
        }
        const subIdx = idx - half;
        // Keep flipped words near origin along perpendicular axis so rotating camera -90deg frames them dead-center!
        return {
          word,
          index: idx,
          x: (subIdx - (safeWords.length - half - 1) / 2) * 165,
          y: 120 + (subIdx % 2 === 0 ? -70 : 70),
          z: 90 + subIdx * 35,
          rotateZ: 90,
          rotateY: 0,
          fontSize: baseSize,
          variant,
          animator,
          illustration: illus,
          illusOffsetX: 0,
          illusOffsetY: -200,
        };
      }
    }
  });

  return { pattern, placed };
}

/**
 * Evaluates exact Per-Word 3D Camera Target for `pure-kinetic-stage`:
 * Smoothly flies via AE 92%-influence liquid whip (`aeLiquidWhip`) from Word i -> Word i+1
 * right on each word's vocal attack (`word.startSec`) — NEVER robotic, NEVER stiff!
 */
export function evaluateWordFocusedCamera(
  placed: PlacedKineticWord[],
  localSec: number
): {
  targetX: number;
  targetY: number;
  zoomZ: number;
  rotateX: number;
  rotateY: number;
  rotateZ: number;
  activeWordIdx: number;
} {
  if (placed.length === 0) {
    return { targetX: 0, targetY: 0, zoomZ: 120, rotateX: 0, rotateY: 0, rotateZ: 0, activeWordIdx: 0 };
  }

  let activeIdx = 0;
  for (let i = 0; i < placed.length; i++) {
    if (localSec >= placed[i].word.startSec - 0.06) {
      activeIdx = i;
    }
  }

  const curr = placed[activeIdx];
  const prev = placed[Math.max(0, activeIdx - 1)];

  // Smooth liquid whip from previous word to current word over ~0.34s right on vocal attack!
  const dt = Math.max(0, localSec - (curr.word.startSec - 0.06));
  const moveP = activeIdx === 0 ? 1 : aeLiquidWhip(Math.min(1, dt / 0.36));
  const lerp = (a: number, b: number) => a + (b - a) * moveP;

  // Slightly bias camera toward illustration when this word triggers an animated illustration!
  const currTargetX = curr.x + (curr.illustration ? (curr.illusOffsetX ?? 0) * 0.32 : 0);
  const currTargetY = curr.y + (curr.illustration ? (curr.illusOffsetY ?? 0) * 0.25 : 0);
  const prevTargetX = prev.x + (prev.illustration ? (prev.illusOffsetX ?? 0) * 0.32 : 0);
  const prevTargetY = prev.y + (prev.illustration ? (prev.illusOffsetY ?? 0) * 0.25 : 0);

  // Pull camera zoom dynamically to keep curr word & its illustration comfortably framed,
  // zooming closer on emphasis words & drifting forward subtly while the word is held!
  const currZoom = -curr.z + (curr.word.emphasis ? 235 : 165) - (curr.illustration ? 45 : 0);
  const prevZoom = -prev.z + (prev.word.emphasis ? 235 : 165) - (prev.illustration ? 45 : 0);
  const holdCoastZ = Math.min(48, dt * 32);

  // For axis-flip-kinetic (`rotateZ === 90`), camera smoothly rolls `-90°` to align upright!
  const currCamRoll = -curr.rotateZ + (curr.rotateZ === 0 ? (activeIdx % 2 === 0 ? -3.5 : 3.5) : 0);
  const prevCamRoll = -prev.rotateZ + (prev.rotateZ === 0 ? ((activeIdx - 1) % 2 === 0 ? -3.5 : 3.5) : 0);

  const currCamYaw = -curr.rotateY * 0.65 + (activeIdx % 2 === 0 ? 6 : -6);
  const prevCamYaw = -prev.rotateY * 0.65 + ((activeIdx - 1) % 2 === 0 ? 6 : -6);

  return {
    targetX: lerp(prevTargetX, currTargetX),
    targetY: lerp(prevTargetY, currTargetY),
    zoomZ: lerp(prevZoom, currZoom) + holdCoastZ,
    rotateX: Math.sin(activeIdx * 1.1) * 4.5,
    rotateY: lerp(prevCamYaw, currCamYaw),
    rotateZ: lerp(prevCamRoll, currCamRoll),
    activeWordIdx: activeIdx,
  };
}
