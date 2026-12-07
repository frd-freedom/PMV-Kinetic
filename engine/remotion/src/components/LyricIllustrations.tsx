import React from 'react';
import { aeLiquidOut, aeLiquidWhip, dampedSpring } from '../motion/easing';

export type SemanticIllustrationType =
  | 'eyes'
  | 'heart'
  | 'moon-night'
  | 'clouds'
  | 'stars'
  | 'music-vinyl'
  | 'clock'
  | 'mind-spiral'
  | 'fire-spark'
  | 'rain-tears'
  | 'world-globe'
  | 'arrows-motion';

interface LyricIllustrationProps {
  type: SemanticIllustrationType;
  ageSec: number; // seconds since the trigger word started singing
  vocalEnergy: number; // 0..1 live audio energy
  accent: string;
  accent2: string;
  highlight: string;
  ink: string;
  size?: number;
}

/**
 * 12 High-Craft Animated Editorial Vector Illustrations
 * Triggered directly on matching lyric keywords (e.g. "eyes", "heart", "night", "clouds",
 * "head", "dancing", "sorry", "world", "time") with fluid AE Bezier & damped spring motion!
 */
export const LyricIllustration: React.FC<LyricIllustrationProps> = ({
  type,
  ageSec,
  vocalEnergy,
  accent,
  accent2,
  highlight,
  ink,
  size = 180,
}) => {
  if (ageSec < -0.05) return null;
  const t = Math.max(0, ageSec);
  const pop = dampedSpring(Math.min(1, t / 0.55), 180, 12.5, 0.9);
  const floatY = Math.sin(t * 2.8) * 6;
  const breathe = 1 + vocalEnergy * 0.08;

  const wrapStyle: React.CSSProperties = {
    width: size,
    height: size,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    transform: `translateY(${floatY.toFixed(1)}px) scale(${(Math.max(0.01, pop) * breathe).toFixed(3)})`,
    transformOrigin: 'center center',
    filter: `drop-shadow(0 12px 24px rgba(0,0,0,0.18))`,
  };

  switch (type) {
    /**
     * 1. EYES — Blinking stylized editorial eye with smooth eyelid opening, glancing iris & sparkle!
     */
    case 'eyes': {
      const openP = aeLiquidOut(Math.min(1, t / 0.45));
      // Natural blink around t=1.15s..1.42s
      const blinkWave =
        t > 1.05 && t < 1.38
          ? Math.sin(((t - 1.05) / 0.33) * Math.PI)
          : 0;
      const lidOpen = Math.max(0.06, openP * (1 - blinkWave * 0.92));
      const glanceX = Math.sin(t * 2.4) * 14;
      const glanceY = Math.cos(t * 1.9) * 5;
      const pupilR = 13 + vocalEnergy * 5;
      const lidH = 44 * lidOpen;

      return (
        <div style={wrapStyle}>
          <svg width={size} height={size} viewBox="0 0 200 160">
            <defs>
              <clipPath id={`eyeClip_${Math.round(size)}`}>
                <path
                  d={`M 16 80 Q 100 ${80 - lidH * 1.85} 184 80 Q 100 ${80 + lidH * 1.85} 16 80 Z`}
                />
              </clipPath>
            </defs>
            {/* Outer subtle halo rings */}
            <ellipse cx="100" cy="80" rx="88" ry={Math.max(8, lidH * 1.15)} fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="8 8" opacity={0.55} />
            {/* Sclera */}
            <path
              d={`M 16 80 Q 100 ${80 - lidH * 1.85} 184 80 Q 100 ${80 + lidH * 1.85} 16 80 Z`}
              fill="#FFFFFF"
              stroke={ink}
              strokeWidth="5"
              strokeLinejoin="round"
            />
            {/* Clipped Iris + Pupil + Specular Sparkles */}
            <g clipPath={`url(#eyeClip_${Math.round(size)})`}>
              <circle cx={100 + glanceX} cy={80 + glanceY} r="32" fill={accent} />
              <circle cx={100 + glanceX} cy={80 + glanceY} r="25" fill="none" stroke={highlight} strokeWidth="3" strokeDasharray="6 4" />
              <circle cx={100 + glanceX} cy={80 + glanceY} r={pupilR} fill={ink} />
              <circle cx={110 + glanceX} cy={70 + glanceY} r="7" fill="#FFFFFF" />
              <circle cx={90 + glanceX} cy={88 + glanceY} r="3.5" fill="#FFFFFF" opacity={0.85} />
            </g>
            {/* Stylized Editorial Eyelashes */}
            {[-46, -24, 0, 24, 46].map((dx, i) => (
              <line
                key={i}
                x1={100 + dx}
                y1={80 - lidH * (0.95 - Math.abs(dx) * 0.008)}
                x2={100 + dx * 1.24}
                y2={80 - lidH * (1.28 - Math.abs(dx) * 0.008) - 10}
                stroke={ink}
                strokeWidth="4.5"
                strokeLinecap="round"
                opacity={lidOpen}
              />
            ))}
          </svg>
        </div>
      );
    }

    /**
     * 2. HEART — Elastic double-lub-dub beating editorial heart with orbiting sparkle ring!
     */
    case 'heart': {
      const beatCycle = (t * 1.8) % 1;
      const lub = Math.exp(-Math.pow((beatCycle - 0.12) / 0.07, 2)) * 0.14;
      const dub = Math.exp(-Math.pow((beatCycle - 0.30) / 0.08, 2)) * 0.09;
      const hScale = 1 + lub + dub + vocalEnergy * 0.06;
      const ringDash = 300 * (1 - aeLiquidOut(Math.min(1, t / 0.6)));
      return (
        <div style={wrapStyle}>
          <svg width={size} height={size} viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="82" fill="none" stroke={highlight} strokeWidth="3.5" strokeDasharray="16 12" transform={`rotate(${t * 36} 100 100)`} opacity={0.85} />
            <circle cx="100" cy="100" r="68" fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="300" strokeDashoffset={ringDash} opacity={0.6} />
            <g transform={`translate(100 104) scale(${hScale.toFixed(3)}) translate(-100 -104)`}>
              <path
                d="M100 156 C94 150 38 116 38 74 C38 52 55 38 74 38 C87 38 96 45 100 54 C104 45 113 38 126 38 C145 38 162 52 162 74 C162 116 106 150 100 156 Z"
                fill={accent}
                stroke={ink}
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <path d="M62 66 Q72 52 86 58" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" opacity={0.85} />
            </g>
          </svg>
        </div>
      );
    }

    /**
     * 3. MOON-NIGHT — Crescent moon swaying softly with twinkling 4-point editorial sparkles
     */
    case 'moon-night': {
      const sway = Math.sin(t * 2.0) * 10;
      const starA = 0.7 + Math.sin(t * 5.2) * 0.3;
      const starB = 0.7 + Math.cos(t * 4.4) * 0.3;
      return (
        <div style={wrapStyle}>
          <svg width={size} height={size} viewBox="0 0 200 200">
            <g transform={`rotate(${sway} 100 100)`}>
              <path
                d="M126 38 A64 64 0 1 0 162 138 A50 50 0 1 1 126 38 Z"
                fill={highlight}
                stroke={ink}
                strokeWidth="5"
                strokeLinejoin="round"
              />
            </g>
            <g transform={`translate(148 56) scale(${starA.toFixed(2)})`}>
              <path d="M0 -22 Q3 -3 22 0 Q3 3 0 22 Q-3 3 -22 0 Q-3 -3 0 -22 Z" fill={accent} stroke={ink} strokeWidth="2.5" />
            </g>
            <g transform={`translate(158 104) scale(${(starB * 0.65).toFixed(2)})`}>
              <path d="M0 -20 Q3 -3 20 0 Q3 3 0 20 Q-3 3 -20 0 Q-3 -3 0 -20 Z" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
            </g>
          </svg>
        </div>
      );
    }

    /**
     * 4. CLOUDS — Layered floating editorial clouds drifting across depth
     */
    case 'clouds': {
      const dx1 = Math.sin(t * 1.8) * 12;
      const dx2 = Math.cos(t * 1.5) * -10;
      return (
        <div style={wrapStyle}>
          <svg width={size} height={size} viewBox="0 0 220 160">
            <g transform={`translate(${dx2} -6)`} opacity={0.65}>
              <path d="M52 108 H172 A24 24 0 0 0 172 60 A36 36 0 0 0 104 48 A28 28 0 0 0 52 108 Z" fill={accent2} />
            </g>
            <g transform={`translate(${dx1} 10)`}>
              <path d="M36 122 H166 A26 26 0 0 0 166 70 A38 38 0 0 0 92 56 A30 30 0 0 0 36 122 Z" fill="#FFFFFF" stroke={ink} strokeWidth="5" strokeLinejoin="round" />
            </g>
          </svg>
        </div>
      );
    }

    /**
     * 5. MIND-SPIRAL — Hypnotic rotating editorial swirl + orbiting accent dot (great for "head/mind/messing")
     */
    case 'mind-spiral': {
      const spin = t * 95;
      return (
        <div style={wrapStyle}>
          <svg width={size} height={size} viewBox="0 0 200 200">
            <g transform={`rotate(${spin} 100 100)`}>
              <path
                d="M100 100 m0 -12 a12 12 0 1 1 -12 12 a24 24 0 1 1 24 24 a38 38 0 1 1 -38 -38 a54 54 0 1 1 54 54 a70 70 0 1 1 -70 -70"
                fill="none"
                stroke={accent}
                strokeWidth="7"
                strokeLinecap="round"
              />
            </g>
            <circle cx={100 + Math.cos(t * 4) * 76} cy={100 + Math.sin(t * 4) * 76} r="10" fill={highlight} stroke={ink} strokeWidth="3" />
          </svg>
        </div>
      );
    }

    /**
     * 6. MUSIC-VINYL — Spinning stylized vinyl record + floating music note
     */
    case 'music-vinyl': {
      const spin = t * 110;
      return (
        <div style={wrapStyle}>
          <svg width={size} height={size} viewBox="0 0 200 200">
            <g transform={`rotate(${spin} 100 100)`}>
              <circle cx="100" cy="100" r="76" fill={ink} stroke={accent} strokeWidth="4" />
              <circle cx="100" cy="100" r="56" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" strokeDasharray="36 18" />
              <circle cx="100" cy="100" r="38" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2.5" strokeDasharray="24 14" />
              <circle cx="100" cy="100" r="24" fill={accent} />
              <circle cx="100" cy="100" r="7" fill="#FFFFFF" />
            </g>
          </svg>
        </div>
      );
    }

    /**
     * 7. CLOCK — Sweeping minimalist editorial timepiece
     */
    case 'clock': {
      const minDeg = t * 120;
      const hrDeg = t * 24;
      return (
        <div style={wrapStyle}>
          <svg width={size} height={size} viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="74" fill="#FFFFFF" stroke={ink} strokeWidth="6" />
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
              <line key={a} x1="100" y1="36" x2="100" y2="46" stroke={ink} strokeWidth={a % 90 === 0 ? 5 : 2.5} transform={`rotate(${a} 100 100)`} />
            ))}
            <line x1="100" y1="100" x2="100" y2="54" stroke={accent} strokeWidth="6" strokeLinecap="round" transform={`rotate(${minDeg} 100 100)`} />
            <line x1="100" y1="100" x2="100" y2="68" stroke={ink} strokeWidth="7" strokeLinecap="round" transform={`rotate(${hrDeg} 100 100)`} />
            <circle cx="100" cy="100" r="7" fill={accent} />
          </svg>
        </div>
      );
    }

    /**
     * 8. FIRE-SPARK — Kinetic burst / stylized flame & velocity sparks
     */
    case 'fire-spark': {
      const flicker = 1 + Math.sin(t * 9) * 0.08;
      return (
        <div style={wrapStyle}>
          <svg width={size} height={size} viewBox="0 0 200 200">
            <g transform={`translate(100 112) scale(${flicker.toFixed(2)}) translate(-100 -112)`}>
              <path
                d="M100 24 C122 58 156 80 156 122 C156 156 131 176 100 176 C69 176 44 156 44 122 C44 92 66 74 74 52 C82 70 92 48 100 24 Z"
                fill={accent}
                stroke={ink}
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <path
                d="M100 78 C114 98 128 112 128 134 C128 152 115 162 100 162 C85 162 72 152 72 134 C72 114 88 98 100 78 Z"
                fill={highlight}
              />
            </g>
          </svg>
        </div>
      );
    }

    /**
     * 9. RAIN-TEARS — Stylized falling editorial teardrops / rain streaks
     */
    case 'rain-tears': {
      return (
        <div style={wrapStyle}>
          <svg width={size} height={size} viewBox="0 0 200 200">
            {[
              { x: 56, phase: 0.0, s: 0.85 },
              { x: 100, phase: 0.35, s: 1.05 },
              { x: 144, phase: 0.7, s: 0.8 },
            ].map((d, idx) => {
              const fall = ((t * 1.1 + d.phase) % 1) * 65 - 20;
              return (
                <g key={idx} transform={`translate(${d.x} ${95 + fall}) scale(${d.s})`}>
                  <path d="M0 -34 C16 -8 24 6 24 18 A24 24 0 1 1 -24 18 C-24 6 -16 -8 0 -34 Z" fill={idx === 1 ? accent : highlight} stroke={ink} strokeWidth="4.5" />
                </g>
              );
            })}
          </svg>
        </div>
      );
    }

    /**
     * 10. WORLD-GLOBE — Rotating wireframe editorial globe
     */
    case 'world-globe': {
      const rx = Math.max(8, Math.abs(Math.cos(t * 1.4)) * 66);
      const rx2 = Math.max(8, Math.abs(Math.sin(t * 1.4)) * 66);
      return (
        <div style={wrapStyle}>
          <svg width={size} height={size} viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="68" fill={`${accent}22`} stroke={ink} strokeWidth="5" />
            <ellipse cx="100" cy="100" rx={rx} ry="68" fill="none" stroke={accent} strokeWidth="4" />
            <ellipse cx="100" cy="100" rx={rx2} ry="68" fill="none" stroke={ink} strokeWidth="3" opacity={0.6} />
            <line x1="32" y1="100" x2="168" y2="100" stroke={ink} strokeWidth="3.5" />
            <ellipse cx="100" cy="100" rx="68" ry="28" fill="none" stroke={accent} strokeWidth="3" opacity={0.75} />
          </svg>
        </div>
      );
    }

    /**
     * 11. ARROWS-MOTION — Kinetic forward chevron arrows pulsing smoothly
     */
    case 'arrows-motion': {
      const sweep = aeLiquidWhip((t * 1.3) % 1);
      return (
        <div style={wrapStyle}>
          <svg width={size} height={size} viewBox="0 0 220 140">
            {[0, 1, 2].map((i) => (
              <path
                key={i}
                d={`M ${34 + i * 48 + sweep * 14} 24 L ${82 + i * 48 + sweep * 14} 70 L ${34 + i * 48 + sweep * 14} 116`}
                fill="none"
                stroke={i === 2 ? accent : ink}
                strokeWidth="12"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.45 + i * 0.27}
              />
            ))}
          </svg>
        </div>
      );
    }

    /**
     * 12. STARS — Multi-layer editorial starbursts & rotating sparkles
     */
    case 'stars':
    default: {
      const spin = t * 50;
      return (
        <div style={wrapStyle}>
          <svg width={size} height={size} viewBox="0 0 200 200">
            <g transform={`translate(100 100) rotate(${spin})`}>
              <path
                d="M0 -76 Q10 -14 76 0 Q10 14 0 76 Q-10 14 -76 0 Q-10 -14 0 -76 Z"
                fill={highlight}
                stroke={ink}
                strokeWidth="5"
                strokeLinejoin="round"
              />
            </g>
            <g transform={`translate(100 100) rotate(${-spin * 1.4}) scale(0.45)`}>
              <path d="M0 -70 Q12 -12 70 0 Q12 12 0 70 Q-12 12 -70 0 Q-12 -12 0 -70 Z" fill={accent} />
            </g>
          </svg>
        </div>
      );
    }
  }
};
