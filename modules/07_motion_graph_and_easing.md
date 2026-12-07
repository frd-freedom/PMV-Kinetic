# Module 07 — Motion Graph & After Effects Easing Physics

**Implementation**: `engine/remotion/src/motion/easing.ts`

## Exact Cubic Bezier & Physics Solvers
No animation uses linear interpolation (`t`). All curves use Newton-Raphson cubic Bezier inversion or analytical damped harmonic spring integration:

| Preset Name | Control Points / Parameters | AE Graph Behavior | Primary Use |
| :--- | :--- | :--- | :--- |
| `aeSnappyOut` | `cubic-bezier(0.16, 1.0, 0.30, 1.0)` | Explosive start, velvety deceleration | UI cards, photo entries, label bars |
| `aeExpoOut` | `cubic-bezier(0.10, 0.96, 0.22, 1.0)` | Ultra-punchy impulse decay | Beat impacts, Z-camera punches |
| `aeWhipCurve` | `cubic-bezier(0.85, 0.0, 0.15, 1.0)` | Extreme midpoint velocity spike | Whip-pans, 3D flips, zoom transitions |
| `aeSmoothDrift` | `cubic-bezier(0.42, 0.0, 0.58, 1.0)` | Balanced gentle S-curve | Dreamy camera drift, rack-focus pulls |
| `aeAnticipateOut` | Dip `-0.08` over first 18% -> fast launch | Anticipation pull-back before strike | Scene exits, hero drop reveals |
| `aeSpringOvershoot` | `stiffness=220, damping=14, mass=0.9` | Overshoots `+7–10%` then settles | Word pops, bounding box snaps, badges |
| `aeBeatDecay` | Exponential decay `exp(-7.5 * dt)` | Instantaneous attack, smooth release | Kick/snare reactive scale, glow, RGB split |

## Stagger & Follow-Through
Secondary layers (`UI metadata`, `arrows`, `sliced mosaic strips`, `secondary labels`) offset their start frame by `2–4 frames` (`67–133ms`) behind the hero layer so motion carries believable weight.
