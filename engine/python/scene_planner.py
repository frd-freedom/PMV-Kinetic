"""Module 04: Autonomous Lyric-Synced Creative Director & Bespoke Scene Planner (v2.0).

Key upgrades over static templates:
- Syncs scenes & kinetic words directly to REAL timestamped lyrics (`lyrics_payload`) when available.
- Synthesizes a fresh custom color palette from the user's actual photos & track mood so every
  video looks uniquely designed (never repeating the sample preview!).
- Accepts full `director_plan` overrides from an AI Creative Director (custom palette, custom
  per-scene look/mood/archetype/lyricStyle/movecam/transition/photoId/canvasOverride).
- Rotates 8 word-level kinetic lyric engines + 5 multi-target 3D movecam blueprints + 9 match-velocity
  3D camera transitions with zero unwanted jedag-jedug (`beat_pump_mode="off"` default).
"""

from __future__ import annotations

import copy
import hashlib
import json
import random
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from lyric_transcriber import load_or_transcribe_lyrics
from photo_processor import synthesize_dynamic_palette


SKILL_ROOT = Path(__file__).resolve().parents[2]
STYLE_PRESETS_PATH = SKILL_ROOT / "config" / "style_presets.json"


REFERENCE_UI_WORLDS = [
    "os-ig-notes-to-profile",
    "os-ios-lockscreen-music",
    "os-chat-bubble-story",
    "os-spotify-lyrics-stage",
    "canvas-figma-studio",
]

UI_WORLDS = [
    "editorial-stage",
    "pure-kinetic-stage",
    "ig-notes-to-profile",
    "ios-lockscreen-stack",
    "whatsapp-chat-pop",
    "ios-notes-island",
    "spotify-lyrics-player",
    "figma-live-studio",
]

KINETIC_PATTERNS = [
    "staircase-3d-cascade",
    "poster-grid-slam",
    "orbital-word-tunnel",
    "axis-flip-kinetic",
]

PHOTO_ARCHETYPES = [
    "cutout-sticker-3d",
    "sliced-mosaic-3d",
    "vinyl-cd-spin",
    "figma-frames-dual",
    "social-ui-carousel",
    "polaroid-tilt-depth",
    "split-screen-contrast",
    "fullbleed-kinetic-punch",
]

# 8 Word-Level Kinetic Lyric Engines (each animates real sung words on exact vocal timestamps!)
LYRIC_STYLES = [
    "kinetic-word-cascade",
    "live-typewriter-ui",
    "spotify-dof-lyrics",
    "sticker-cutout-occlusion",
    "editorial-collage-highlight",
    "figma-drag-build",
    "bold-bar-slam",
    "airy-tracked-echo",
]

TYPOGRAPHY_STYLES = [
    "typewriter-cursor",
    "figma-bbox",
    "outline-stack",
    "label-bars",
    "word-spring-pop",
    "tracking-expand",
    "highlight-wipe",
]

TRANSITIONS = [
    "obj-circle-portal-morph",
    "obj-vinyl-roll-wipe",
    "obj-ribbon-liquid-wave",
    "obj-shutter-blade-iris",
    "obj-card-zoom-portal",
    "cam-whip-orbit-left",
    "cam-whip-orbit-right",
    "cam-dolly-plunge",
    "cam-dolly-pull-spin",
    "cam-tilt-crane-down",
    "cam-tilt-crane-up",
    "iris-reveal-zoom",
    "blinds-mask-cut",
    "clean-beat-cut",
]

CONTINUOUS_OBJ_TRANSITIONS = [
    "obj-circle-portal-morph",
    "obj-vinyl-roll-wipe",
    "obj-ribbon-liquid-wave",
    "obj-shutter-blade-iris",
    "obj-card-zoom-portal",
]

# 8 Distinct Song-Fingerprinted Art-Direction Worlds so EVERY song gets a genuinely unique look!
ART_DIRECTIONS = [
    {
        "id": "swiss-poster-editorial",
        "name": "Swiss Editorial Poster & Live Figma",
        "preferDark": False,
        "displayFont": "Syne",
        "sansFont": "Space Grotesk",
        "preferredWorlds": ["pure-kinetic-stage", "figma-live-studio", "editorial-stage", "ios-notes-island"],
        "preferredObjTrans": ["obj-shutter-blade-iris", "obj-circle-portal-morph", "obj-card-zoom-portal"],
        "sceneMoodShifts": [
            {"canvas": "#FFFFFF", "canvasAlt": "#F3F4F7", "ink": "#14151A", "accent": "#E63329", "highlight": "#FFE14D"},
            {"canvas": "#111218", "canvasAlt": "#1C1D28", "ink": "#FFFFFF", "accent": "#FF3B5C", "highlight": "#FDE047"},
            {"canvas": "#F8F4EC", "canvasAlt": "#ECE4D5", "ink": "#18181D", "accent": "#2563EB", "highlight": "#FFD166"},
        ],
    },
    {
        "id": "midnight-os-noir",
        "name": "Midnight OS Noir & Social 3D",
        "preferDark": True,
        "displayFont": "Space Grotesk",
        "sansFont": "Inter",
        "preferredWorlds": ["ig-notes-to-profile", "pure-kinetic-stage", "ios-lockscreen-stack", "spotify-lyrics-player"],
        "preferredObjTrans": ["obj-card-zoom-portal", "obj-circle-portal-morph", "obj-shutter-blade-iris"],
        "sceneMoodShifts": [
            {"canvas": "#0D0E16", "canvasAlt": "#191528", "ink": "#FFFFFF", "accent": "#6366F1", "highlight": "#38BDF8"},
            {"canvas": "#1A0D18", "canvasAlt": "#2B1325", "ink": "#FFFFFF", "accent": "#F43F5E", "highlight": "#FDE047"},
            {"canvas": "#F6F7FB", "canvasAlt": "#E8EAF4", "ink": "#151622", "accent": "#4F46E5", "highlight": "#F472B6"},
        ],
    },
    {
        "id": "botanical-sage-scrapbook",
        "name": "Botanical Sage & Vinyl Scrapbook",
        "preferDark": False,
        "displayFont": "Space Grotesk",
        "sansFont": "Inter",
        "preferredWorlds": ["editorial-stage", "pure-kinetic-stage", "whatsapp-chat-pop", "figma-live-studio"],
        "preferredObjTrans": ["obj-vinyl-roll-wipe", "obj-ribbon-liquid-wave", "obj-circle-portal-morph"],
        "sceneMoodShifts": [
            {"canvas": "#F1F5EE", "canvasAlt": "#E2EBDC", "ink": "#17221B", "accent": "#0F8A6B", "highlight": "#FFE169"},
            {"canvas": "#FAF4E8", "canvasAlt": "#EFE3CC", "ink": "#211C16", "accent": "#E76F51", "highlight": "#A7F3D0"},
            {"canvas": "#101C18", "canvasAlt": "#192D26", "ink": "#F4FAF6", "accent": "#34D399", "highlight": "#FDE68A"},
        ],
    },
    {
        "id": "prismatic-dream-cloud",
        "name": "Prismatic Dream Cloud & Airy Grid",
        "preferDark": False,
        "displayFont": "Inter",
        "sansFont": "Space Grotesk",
        "preferredWorlds": ["pure-kinetic-stage", "editorial-stage", "spotify-lyrics-player", "whatsapp-chat-pop"],
        "preferredObjTrans": ["obj-ribbon-liquid-wave", "obj-circle-portal-morph", "obj-card-zoom-portal"],
        "sceneMoodShifts": [
            {"canvas": "#F9F6FC", "canvasAlt": "#EFE6F7", "ink": "#25182E", "accent": "#D9467A", "highlight": "#FDE2EC"},
            {"canvas": "#161029", "canvasAlt": "#241942", "ink": "#FFFFFF", "accent": "#E879F9", "highlight": "#38BDF8"},
            {"canvas": "#FFF6F9", "canvasAlt": "#FCE7F0", "ink": "#2B1824", "accent": "#EC4899", "highlight": "#FDE68A"},
        ],
    },
    {
        "id": "cyber-contrast-kinetic",
        "name": "High-Contrast Kinetic Flip 3D",
        "preferDark": False,
        "displayFont": "Syne",
        "sansFont": "Space Grotesk",
        "preferredWorlds": ["pure-kinetic-stage", "figma-live-studio", "ios-notes-island", "editorial-stage"],
        "preferredObjTrans": ["obj-circle-portal-morph", "obj-shutter-blade-iris", "obj-vinyl-roll-wipe"],
        "sceneMoodShifts": [
            {"canvas": "#FFFFFF", "canvasAlt": "#F4F4F8", "ink": "#0F0F14", "accent": "#FF2E93", "highlight": "#00D4E5"},
            {"canvas": "#0B0B0F", "canvasAlt": "#171722", "ink": "#FFFFFF", "accent": "#00D4E5", "highlight": "#FFB800"},
            {"canvas": "#FFFBEB", "canvasAlt": "#FEF3C7", "ink": "#141418", "accent": "#FF2E93", "highlight": "#FFB800"},
        ],
    },
    {
        "id": "retro-amber-camcorder",
        "name": "Retro Golden-Hour Camcorder Archive",
        "preferDark": False,
        "displayFont": "Space Grotesk",
        "sansFont": "JetBrains Mono",
        "preferredWorlds": ["editorial-stage", "whatsapp-chat-pop", "pure-kinetic-stage", "ig-notes-to-profile"],
        "preferredObjTrans": ["obj-vinyl-roll-wipe", "obj-card-zoom-portal", "obj-ribbon-liquid-wave"],
        "sceneMoodShifts": [
            {"canvas": "#FBF5E9", "canvasAlt": "#F2E5CE", "ink": "#221A14", "accent": "#EA580C", "highlight": "#FACC15"},
            {"canvas": "#181412", "canvasAlt": "#261E19", "ink": "#FFF8EE", "accent": "#FB923C", "highlight": "#38BDF8"},
            {"canvas": "#EDF6F6", "canvasAlt": "#D7EBEB", "ink": "#142426", "accent": "#0D9488", "highlight": "#FDBA74"},
        ],
    },
    {
        "id": "cobalt-glass-music",
        "name": "Electric Cobalt Glass & Lyrics Player",
        "preferDark": True,
        "displayFont": "Syne",
        "sansFont": "Inter",
        "preferredWorlds": ["spotify-lyrics-player", "pure-kinetic-stage", "ios-lockscreen-stack", "editorial-stage"],
        "preferredObjTrans": ["obj-card-zoom-portal", "obj-ribbon-liquid-wave", "obj-shutter-blade-iris"],
        "sceneMoodShifts": [
            {"canvas": "#0B1437", "canvasAlt": "#152359", "ink": "#FFFFFF", "accent": "#38BDF8", "highlight": "#F472B6"},
            {"canvas": "#F2F6FF", "canvasAlt": "#E1EAFF", "ink": "#0F1B44", "accent": "#2563EB", "highlight": "#FBBF24"},
            {"canvas": "#0E1020", "canvasAlt": "#1C1F3B", "ink": "#FFFFFF", "accent": "#818CF8", "highlight": "#34D399"},
        ],
    },
    {
        "id": "pastel-pop-collage",
        "name": "Sky Pastel Pop & Sticker Collage",
        "preferDark": False,
        "displayFont": "Space Grotesk",
        "sansFont": "Inter",
        "preferredWorlds": ["pure-kinetic-stage", "editorial-stage", "figma-live-studio", "whatsapp-chat-pop"],
        "preferredObjTrans": ["obj-ribbon-liquid-wave", "obj-vinyl-roll-wipe", "obj-circle-portal-morph"],
        "sceneMoodShifts": [
            {"canvas": "#F0F8FF", "canvasAlt": "#DCEEFF", "ink": "#14213D", "accent": "#3B82F6", "highlight": "#FDE047"},
            {"canvas": "#FFF5F7", "canvasAlt": "#FFE4EC", "ink": "#291522", "accent": "#F43F5E", "highlight": "#93C5FD"},
            {"canvas": "#141B2D", "canvasAlt": "#1E2942", "ink": "#FFFFFF", "accent": "#38BDF8", "highlight": "#FDE047"},
        ],
    },
]

CAMERA_RIGS = [
    "text-to-photo-swoop",
    "photo-to-text-pullout",
    "dual-photo-track",
    "ui-scroll-dive",
    "orbital-showcase-arc",
]

THREE_OBJECTS = [
    "color-cube",
    "torus-ring",
    "floating-rings",
    "prism-spheres",
    "wire-grid-and-stars",
]


def _load_presets() -> Dict[str, Any]:
    with open(STYLE_PRESETS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)["presets"]


def _choose_base_preset(
    audio_data: Dict[str, Any],
    photos: List[Dict[str, Any]],
    presets: Dict[str, Any],
    requested_style: str,
    seed: int,
) -> Dict[str, Any]:
    if requested_style != "auto" and requested_style in presets:
        return copy.deepcopy(presets[requested_style])

    bpm = float(audio_data["bpm"])
    avg_energy = float(audio_data["summary"]["avgEnergy"])
    avg_bright = sum(p["brightness"] for p in photos) / max(1, len(photos))

    # Pick base structural DNA matching mood, THEN synthesize a custom palette from user's photos!
    candidates = list(presets.keys())
    if avg_bright < 0.44:
        preferred = ["ui-dark-social", "kinetic-contrast", "prism-airy"]
    elif bpm < 105:
        preferred = ["prism-airy", "collage-dreamy", "ui-dark-social"]
    elif bpm >= 126 and avg_energy >= 0.45:
        preferred = ["kinetic-contrast", "vector-editorial", "collage-dreamy"]
    else:
        preferred = ["collage-dreamy", "prism-airy", "ui-dark-social", "vector-editorial", "kinetic-contrast"]

    chosen_id = preferred[seed % len(preferred)]
    base = copy.deepcopy(presets[chosen_id])

    # Synthesize a bespoke color palette directly from the user's actual photos so no two projects look identical!
    prefer_dark = chosen_id == "ui-dark-social" or (avg_bright < 0.40 and seed % 2 == 0)
    custom_pal = synthesize_dynamic_palette(photos, prefer_dark=prefer_dark, seed_int=seed)
    base["palette"] = custom_pal
    base["name"] = f"Bespoke {base['name']} (Photo-Harmonized)"
    base["preferredThreeObject"] = THREE_OBJECTS[seed % len(THREE_OBJECTS)]
    return base


def _format_timecode(sec: float) -> str:
    m = int(sec // 60)
    s = int(sec % 60)
    return f"{m:02d}:{s:02d}"


def _section_at_time(sections: List[Dict[str, Any]], t: float) -> Tuple[str, str]:
    for sec in sections:
        if float(sec["start"]) <= t < float(sec["end"]):
            return str(sec["label"]), str(sec["intensity"])
    if sections:
        return str(sections[-1]["label"]), str(sections[-1]["intensity"])
    return ("chorus", "medium")


def _build_lyric_driven_boundaries(
    lyric_lines: List[Dict[str, Any]],
    audio_data: Dict[str, Any],
) -> List[Tuple[float, float, str, str, List[Dict[str, Any]]]]:
    """Build scene boundaries directly from real lyric phrases + instrumental gaps,
    so every scene cut and word reveal is locked to the actual vocal performance!
    """
    duration = float(audio_data["durationSec"])
    sections = audio_data["sections"]
    beats = audio_data["beats"]

    def snap_beat(t: float) -> float:
        if not beats:
            return round(t, 3)
        closest = min(beats, key=lambda b: abs(b - t))
        return round(closest, 3) if abs(closest - t) <= 0.18 else round(t, 3)

    # Group short consecutive lyric lines (< 1.25s) so each scene breathes (1.4s..3.8s)
    groups: List[Dict[str, Any]] = []
    for ln in lyric_lines:
        if not groups:
            groups.append({"start": ln["startSec"], "end": ln["endSec"], "lines": [ln]})
            continue
        prev = groups[-1]
        gap = ln["startSec"] - prev["end"]
        combined_dur = ln["endSec"] - prev["start"]
        prev_dur = prev["end"] - prev["start"]
        if (prev_dur < 1.35 or (gap < 0.25 and combined_dur <= 3.1 and len(prev["lines"]) < 2)):
            prev["end"] = ln["endSec"]
            prev["lines"].append(ln)
        else:
            groups.append({"start": ln["startSec"], "end": ln["endSec"], "lines": [ln]})

    boundaries: List[Tuple[float, float, str, str, List[Dict[str, Any]]]] = []
    cursor = 0.0

    for idx, grp in enumerate(groups):
        g_start = float(grp["start"])
        g_end = float(grp["end"])

        # Instrumental intro / interlude gap before this lyric phrase
        if g_start - cursor >= 1.35:
            cut = snap_beat(g_start - 0.05) if g_start > 0.2 else g_start
            cut = max(cursor + 0.8, min(g_start, cut))
            sec_lbl, inten = _section_at_time(sections, 0.5 * (cursor + cut))
            boundaries.append((round(cursor, 3), round(cut, 3), "intro" if cursor < 0.2 else sec_lbl, inten, []))
            cursor = cut

        # Determine end of this lyric scene (extend cleanly to next lyric start if small gap)
        nxt_start = float(groups[idx + 1]["start"]) if idx + 1 < len(groups) else duration
        if nxt_start - g_end < 1.35:
            scene_end = nxt_start if idx + 1 < len(groups) else duration
        else:
            scene_end = min(duration, g_end + 0.25)

        if idx + 1 < len(groups) and scene_end < duration - 0.2:
            snapped = snap_beat(scene_end)
            if snapped >= g_end - 0.05 and snapped <= nxt_start + 0.05:
                scene_end = snapped

        scene_end = max(cursor + 0.7, min(duration, scene_end))
        sec_lbl, inten = _section_at_time(sections, 0.5 * (cursor + scene_end))
        boundaries.append((round(cursor, 3), round(scene_end, 3), sec_lbl, inten, grp["lines"]))
        cursor = scene_end

    # Trailing instrumental outro if any
    if duration - cursor >= 0.9:
        sec_lbl, inten = _section_at_time(sections, 0.5 * (cursor + duration))
        boundaries.append((round(cursor, 3), round(duration, 3), "outro", inten, []))
    elif boundaries:
        s, _, l, i, lns = boundaries[-1]
        boundaries[-1] = (s, round(duration, 3), l, i, lns)

    return boundaries


def _build_beat_boundaries(
    audio_data: Dict[str, Any],
    scene_cfg: Dict[str, Any],
) -> List[Tuple[float, float, str, str, List[Dict[str, Any]]]]:
    duration = float(audio_data["durationSec"])
    beats = audio_data["beats"]
    downbeats = audio_data["downbeats"]
    sections = audio_data["sections"]
    bpm = float(audio_data["bpm"])
    min_dur = float(scene_cfg.get("minSceneDurationSec", 1.2))
    max_dur = float(scene_cfg.get("maxSceneDurationSec", 3.8))

    def snap_to_beat(t: float, prefer_downbeat: bool = False) -> float:
        pool = downbeats if (prefer_downbeat and downbeats) else beats
        if not pool:
            return round(t, 3)
        closest = min(pool, key=lambda b: abs(b - t))
        if abs(closest - t) <= 0.30:
            return round(closest, 3)
        return round(t, 3)

    beat_sec = 60.0 / max(bpm, 60.0)
    boundaries: List[Tuple[float, float, str, str, List[Dict[str, Any]]]] = []
    for sec in sections:
        s_start, s_end = float(sec["start"]), float(sec["end"])
        label, intensity = str(sec["label"]), str(sec["intensity"])
        sec_len = s_end - s_start
        if sec_len <= 0.35:
            continue
        target_beats = 4 if label in ("drop", "chorus", "verse") else 6
        target_dur = max(min_dur, min(max_dur, target_beats * beat_sec))
        n_sub = max(1, int(round(sec_len / target_dur)))
        while n_sub > 1 and (sec_len / n_sub) < min_dur:
            n_sub -= 1
        cur = s_start
        for k in range(n_sub):
            nxt = s_end if k == n_sub - 1 else snap_to_beat(s_start + (k + 1) * (sec_len / n_sub), label != "drop")
            if nxt - cur < min_dur * 0.8 or s_end - nxt < min_dur * 0.8:
                nxt = round(s_start + (k + 1) * (sec_len / n_sub), 3) if k < n_sub - 1 else s_end
            if nxt > cur + 0.35:
                boundaries.append((round(cur, 3), round(nxt, 3), label, intensity, []))
                cur = nxt

    if not boundaries:
        return [(0.0, round(duration, 3), "chorus", "medium", [])]
    boundaries[0] = (0.0, boundaries[0][1], boundaries[0][2], boundaries[0][3], [])
    boundaries[-1] = (boundaries[-1][0], round(duration, 3), boundaries[-1][2], boundaries[-1][3], [])
    return boundaries


def _select_photo_sequence(
    photos: List[Dict[str, Any]],
    num_scenes: int,
    rng: random.Random,
) -> List[Tuple[Dict[str, Any], Optional[Dict[str, Any]], Dict[str, float]]]:
    ranked = sorted(photos, key=lambda p: p["qualityScore"], reverse=True)
    pool = ranked[: max(num_scenes + 4, min(len(ranked), num_scenes * 2))] if len(ranked) > num_scenes else ranked[:]
    rng.shuffle(pool)

    crop_variants = [
        {"zoom": 1.0, "shiftX": 0.0, "shiftY": 0.0},
        {"zoom": 1.18, "shiftX": -0.04, "shiftY": -0.03},
        {"zoom": 1.28, "shiftX": 0.04, "shiftY": -0.05},
        {"zoom": 1.12, "shiftX": 0.0, "shiftY": 0.04},
        {"zoom": 1.35, "shiftX": -0.03, "shiftY": -0.04},
    ]

    usage = {p["id"]: 0 for p in pool}
    assignments = []
    last_id: Optional[str] = None
    for i in range(num_scenes):
        cands = [p for p in pool if p["id"] != last_id] if len(pool) > 1 else pool
        cands.sort(key=lambda p: (usage[p["id"]], -p["qualityScore"], rng.random()))
        primary = cands[0]
        usage[primary["id"]] += 1
        last_id = primary["id"]

        secondary = None
        if len(pool) >= 2:
            sec_cands = [p for p in pool if p["id"] != primary["id"]]
            sec_cands.sort(key=lambda p: (usage[p["id"]], rng.random()))
            secondary = sec_cands[0]

        crop = dict(crop_variants[(usage[primary["id"]] - 1 + i) % len(crop_variants)])
        if usage[primary["id"]] == 1 and len(pool) >= num_scenes:
            crop = {"zoom": 1.0, "shiftX": 0.0, "shiftY": 0.0}
        assignments.append((primary, secondary, crop))
    return assignments


def plan_storyboard(
    audio_info: Dict[str, Any],
    audio_analysis: Dict[str, Any],
    photos: List[Dict[str, Any]],
    config: Dict[str, Any],
    requested_style: str = "auto",
    lyrics_path: Optional[Path] = None,
    lyrics_payload: Optional[Dict[str, Any]] = None,
    beat_pump_mode: str = "off",
    director_plan: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    presets = _load_presets()
    plan = director_plan or {}

    seed_str = (
        f"{audio_info['trackTitle']}:{audio_analysis['bpm']}:{audio_analysis['durationSec']}:"
        f"{len(photos)}:{photos[0]['dominantColors'][0] if photos else 'x'}"
    )
    seed = int(hashlib.sha256(seed_str.encode("utf-8")).hexdigest()[:8], 16)
    rng = random.Random(seed)

    # Resolve base style + dynamic photo-harmonized palette + AI director palette overrides
    style_req = str(plan.get("stylePreset") or requested_style or "auto")
    preset = _choose_base_preset(audio_analysis, photos, presets, requested_style=style_req, seed=seed)

    # Pick a unique Song-Fingerprinted Art-Direction World so EVERY song has its own distinct identity!
    art_dir = ART_DIRECTIONS[seed % len(ART_DIRECTIONS)]
    if requested_style == "auto" and not plan.get("palette"):
        base_mood = art_dir["sceneMoodShifts"][0]
        preset["palette"].update(base_mood)
        preset["name"] = art_dir["name"]
        preset["typography"]["displayFont"] = art_dir["displayFont"]
        preset["typography"]["sansFont"] = art_dir["sansFont"]
        preset["vfx"]["prismLeak"] = 0.72 if art_dir["id"] == "prismatic-dream-cloud" else (0.28 if not art_dir["preferDark"] else 0.15)
        preset["vfx"]["roundedViewportFrame"] = (seed % 2 == 0)

    if isinstance(plan.get("palette"), dict):
        preset["palette"].update(plan["palette"])
    if plan.get("conceptName"):
        preset["name"] = str(plan["conceptName"])
    if plan.get("threeObject") in THREE_OBJECTS:
        preset["preferredThreeObject"] = plan["threeObject"]
    if isinstance(plan.get("vfx"), dict):
        preset["vfx"].update(plan["vfx"])
    if isinstance(plan.get("typography"), dict):
        preset["typography"].update(plan["typography"])

    # Load or use provided real timestamped lyrics
    if lyrics_payload is None:
        lyrics_payload = load_or_transcribe_lyrics(
            Path(audio_info["audioM4a"]),
            float(audio_analysis["durationSec"]),
            lyrics_path=lyrics_path,
        )
    lyric_lines: List[Dict[str, Any]] = lyrics_payload.get("lines", [])

    fps = int(config["video"]["fps"])
    total_frames = int(audio_analysis["totalFrames"])
    photo_by_id = {p["id"]: p for p in photos}

    # Build boundaries: Custom director scenes -> Lyric-driven boundaries -> Beat-driven boundaries
    custom_scenes: List[Dict[str, Any]] = plan.get("scenes", []) if isinstance(plan.get("scenes"), list) else []
    if custom_scenes:
        boundaries: List[Tuple[float, float, str, str, List[Dict[str, Any]]]] = []
        for cs in custom_scenes:
            s = float(cs["startSec"])
            e = float(cs["endSec"])
            sec_lbl, inten = _section_at_time(audio_analysis["sections"], 0.5 * (s + e))
            matched_lyrics = [
                ln for ln in lyric_lines if (ln["startSec"] < e - 0.05 and ln["endSec"] > s + 0.05)
            ]
            # Also support inline lyric text directly inside custom_scenes
            if not matched_lyrics and cs.get("lyricText"):
                from lyric_transcriber import normalize_lyrics_payload

                matched_lyrics = normalize_lyrics_payload(
                    [{"text": cs["lyricText"], "startSec": s + 0.05, "endSec": e - 0.05, "words": cs.get("words")}],
                    float(audio_analysis["durationSec"]),
                )
            boundaries.append((s, e, str(cs.get("section") or sec_lbl), str(cs.get("intensity") or inten), matched_lyrics))
    elif lyric_lines:
        boundaries = _build_lyric_driven_boundaries(lyric_lines, audio_analysis)
    else:
        boundaries = _build_beat_boundaries(audio_analysis, config.get("scenePlanning", {}))

    photo_plan = _select_photo_sequence(photos, len(boundaries), rng)
    kicks: List[float] = audio_analysis["kicks"]
    snares: List[float] = audio_analysis["snares"]
    beats: List[float] = audio_analysis["beats"]

    scenes: List[Dict[str, Any]] = []
    prev_arch: Optional[str] = None
    prev_typo: Optional[str] = None
    prev_lyric_style: Optional[str] = None
    prev_trans: Optional[str] = None
    prev_cam: Optional[str] = None

    for idx, ((s_sec, e_sec, section, intensity, sc_lyrics), (default_primary, default_secondary, crop)) in enumerate(
        zip(boundaries, photo_plan)
    ):
        ov = custom_scenes[idx] if idx < len(custom_scenes) else {}
        primary = photo_by_id.get(str(ov.get("photoId", "")), default_primary)
        secondary = photo_by_id.get(str(ov.get("secondaryPhotoId", "")), default_secondary)

        start_frame = int(round(s_sec * fps))
        end_frame = total_frames if idx == len(boundaries) - 1 else int(round(e_sec * fps))
        if idx > 0:
            start_frame = scenes[-1]["endFrame"]
        end_frame = max(start_frame + 16, min(total_frames, end_frame))
        dur_frames = end_frame - start_frame
        real_s = start_frame / float(fps)
        real_e = end_frame / float(fps)

        # Photo archetype (custom override OR smart non-repetitive selection)
        if ov.get("photoArchetype") in PHOTO_ARCHETYPES:
            photo_arch = ov["photoArchetype"]
        else:
            cands = [a for a in PHOTO_ARCHETYPES if a != prev_arch]
            if not primary["hasCutout"]:
                cands = [a for a in cands if a != "cutout-sticker-3d"]
            if secondary is None:
                cands = [a for a in cands if a not in ("figma-frames-dual", "split-screen-contrast")]
            photo_arch = rng.choice(cands or ["polaroid-tilt-depth"])
        prev_arch = photo_arch

        # Word-Synced Lyric Style (when real lyrics exist) + fallback editorial typography style
        if ov.get("lyricStyle") in LYRIC_STYLES:
            lyric_style = ov["lyricStyle"]
        else:
            l_cands = [ls for ls in LYRIC_STYLES if ls != prev_lyric_style]
            if not primary["hasCutout"]:
                l_cands = [ls for ls in l_cands if ls != "sticker-cutout-occlusion"]
            lyric_style = rng.choice(l_cands or LYRIC_STYLES)
        prev_lyric_style = lyric_style

        typo_style = ov.get("typographyStyle") if ov.get("typographyStyle") in TYPOGRAPHY_STYLES else rng.choice(
            [t for t in TYPOGRAPHY_STYLES if t != prev_typo] or TYPOGRAPHY_STYLES
        )
        prev_typo = typo_style

        # Multi-target 3D Movecam Blueprint
        if ov.get("cameraRig") in CAMERA_RIGS:
            camera_rig = ov["cameraRig"]
        else:
            if photo_arch in ("figma-frames-dual", "split-screen-contrast"):
                cam_pool = ["dual-photo-track", "text-to-photo-swoop", "orbital-showcase-arc"]
            elif sc_lyrics:
                cam_pool = ["text-to-photo-swoop", "photo-to-text-pullout", "ui-scroll-dive", "orbital-showcase-arc"]
            else:
                cam_pool = CAMERA_RIGS
            camera_rig = rng.choice([c for c in cam_pool if c != prev_cam] or CAMERA_RIGS)
        prev_cam = camera_rig

        # Match-Velocity 3D Camera Transition + Continuous Smooth Object Transitions (~45% obj-*!)
        if ov.get("transitionIn") in TRANSITIONS:
            trans_in = ov["transitionIn"]
        else:
            if idx == 0:
                trans_in = art_dir["preferredObjTrans"][0]
            elif idx % 2 == 1:
                obj_cands = [t for t in art_dir["preferredObjTrans"] + CONTINUOUS_OBJ_TRANSITIONS if t != prev_trans]
                trans_in = rng.choice(obj_cands[:3] or CONTINUOUS_OBJ_TRANSITIONS)
            else:
                cam_t = [t for t in TRANSITIONS if not t.startswith("obj-") and t != prev_trans]
                trans_in = rng.choice(cam_t or TRANSITIONS)
        prev_trans = trans_in

        # Beat pump ("jedag-jedug") strictly OFF unless user requested or director explicitly sets per-scene intensity
        if "beatPumpIntensity" in ov:
            beat_pump_intensity = float(ov["beatPumpIntensity"])
        elif beat_pump_mode == "on":
            beat_pump_intensity = 0.85 if section in ("drop", "chorus") else (0.45 if section in ("buildup", "verse") else 0.0)
        elif beat_pump_mode == "auto":
            beat_pump_intensity = 0.35 if (section == "drop" and float(audio_analysis["bpm"]) >= 124 and float(audio_analysis["summary"]["avgEnergy"]) >= 0.55) else 0.0
        else:
            beat_pump_intensity = 0.0

        # Build local word-timed lyric lines for this scene!
        local_lyric_lines = []
        for ln in sc_lyrics:
            local_words = []
            for w in ln.get("words", []):
                ws_local = max(0.0, float(w["startSec"]) - real_s)
                we_local = max(ws_local + 0.08, float(w["endSec"]) - real_s)
                local_words.append(
                    {
                        "text": w["text"],
                        "startSec": round(ws_local, 3),
                        "endSec": round(we_local, 3),
                        "emphasis": bool(w.get("emphasis", False)),
                    }
                )
            local_lyric_lines.append(
                {
                    "text": ln["text"],
                    "startSec": round(max(0.0, float(ln["startSec"]) - real_s), 3),
                    "endSec": round(max(0.15, float(ln["endSec"]) - real_s), 3),
                    "words": local_words,
                }
            )

        # Headline & subline: REAL LYRICS FIRST! Only use clean track title/timecode on pure instrumental scenes
        if local_lyric_lines:
            headline = local_lyric_lines[0]["text"][:48]
            subline = (
                local_lyric_lines[1]["text"][:48]
                if len(local_lyric_lines) > 1
                else f"{audio_info['trackTitle']} · {_format_timecode(real_s)}"
            )
        else:
            headline = str(ov.get("headline") or (audio_info["trackTitle"] if idx == 0 else audio_info["trackArtist"]))[:40]
            subline = str(ov.get("subline") or f"{section.upper()} · {_format_timecode(real_s)}")[:44]

        # Per-scene palette variation derived from this song's unique Art-Direction World!
        if isinstance(ov.get("paletteOverride"), dict):
            scene_palette_override = ov["paletteOverride"]
        elif requested_style == "auto" and idx > 0 and not plan.get("palette"):
            mood_list = art_dir["sceneMoodShifts"]
            scene_palette_override = mood_list[(idx + seed) % len(mood_list)]
        else:
            scene_palette_override = None
        invert_canvas = bool(ov.get("invertCanvas", False))

        ui_overlay = ov.get("uiOverlay") or rng.choice(
            ["ios-lockscreen-music", "notes-dynamic-island", "notification-banner", "camcorder-rec", "minimal-hud"]
            if idx == 0
            else ["minimal-hud", "camcorder-rec", "notification-banner", "figma-guides", "notes-dynamic-island"]
        )

        scene_three = ov.get("threeObject") if ov.get("threeObject") in THREE_OBJECTS else THREE_OBJECTS[(seed + idx) % len(THREE_OBJECTS)]

        # Optional Reference-Style Living OS / Studio UI World (6zarr, itzy, yvrtify DNA)
        if ov.get("uiWorld") in REFERENCE_UI_WORLDS:
            ui_world: Optional[str] = ov["uiWorld"]
        elif ov.get("uiWorld") is False or ov.get("uiWorld") == "none":
            ui_world = None
        else:
            # Blend living OS UI worlds (~45% of scenes) with bespoke 3D collage/photo scenes so video stays rich & varied!
            if idx == 0 or (idx % 2 == 0 and rng.random() < 0.7):
                ui_world = REFERENCE_UI_WORLDS[(seed + idx) % len(REFERENCE_UI_WORLDS)]
            else:
                ui_world = None

        # Mix Pure Kinetic Typography + Animated Illustrations, Living OS UI, and Photo Collage uniquely per song!
        if ov.get("uiWorld") in UI_WORLDS:
            ui_world = ov["uiWorld"]
        else:
            pref_w = art_dir["preferredWorlds"]
            cand_w = pref_w[(idx + (seed % len(pref_w))) % len(pref_w)]
            if cand_w == "pure-kinetic-stage" and not sc_lyrics:
                cand_w = "editorial-stage"
            ui_world = cand_w

        kinetic_pattern = (
            ov["kineticPattern"]
            if ov.get("kineticPattern") in KINETIC_PATTERNS
            else KINETIC_PATTERNS[(seed + idx) % len(KINETIC_PATTERNS)]
        )

        scenes.append(
            {
                "id": f"scene_{idx:02d}",
                "index": idx,
                "section": section,
                "intensity": intensity,
                "startSec": round(real_s, 4),
                "endSec": round(real_e, 4),
                "startFrame": start_frame,
                "endFrame": end_frame,
                "durationFrames": dur_frames,
                "photo": primary,
                "secondaryPhoto": secondary,
                "crop": crop,
                "photoArchetype": photo_arch,
                "uiWorld": ui_world,
                "kineticPattern": kinetic_pattern,
                "uiWorld": ui_world,
                "typographyStyle": typo_style,
                "lyricStyle": lyric_style,
                "lyricLines": local_lyric_lines,
                "hasLyrics": len(local_lyric_lines) > 0,
                "textZone": "top" if primary["focusY"] > 0.52 else "bottom",
                "copy": {
                    "eyebrow": str(ov.get("eyebrow") or f"{audio_info['trackTitle'].upper()} · {idx + 1:02d}"),
                    "headline": headline,
                    "subline": subline,
                    "badge": f"{int(round(audio_analysis['bpm']))} BPM · {_format_timecode(real_s)}",
                },
                "cameraRig": camera_rig,
                "customWaypoints": ov.get("customWaypoints"),
                "easing": ov.get("easing") or ("aeExpoOut" if section in ("drop", "chorus") else "aeSnappyOut"),
                "transitionIn": trans_in,
                "transitionOut": "clean-beat-cut",
                "transitionFrames": 9 if section in ("drop", "chorus") else 11,
                "uiOverlay": ui_overlay,
                "invertCanvas": invert_canvas,
                "paletteOverride": scene_palette_override,
                "rackFocus": bool(ov.get("rackFocus", True)),
                "threeObject": scene_three,
                "showSpeedLines": section == "drop" and beat_pump_intensity > 0,
                "beatPumpIntensity": beat_pump_intensity,
                "beatHits": {
                    "kicks": [round(t - real_s, 4) for t in kicks if real_s <= t < real_e],
                    "snares": [round(t - real_s, 4) for t in snares if real_s <= t < real_e],
                    "beats": [round(t - real_s, 4) for t in beats if real_s <= t < real_e],
                },
            }
        )

    for i in range(len(scenes) - 1):
        scenes[i]["transitionOut"] = scenes[i + 1]["transitionIn"]

    return {
        "version": "2.0.0",
        "meta": {
            "trackTitle": str(plan.get("trackTitle") or audio_info["trackTitle"]),
            "trackArtist": str(plan.get("trackArtist") or audio_info["trackArtist"]),
            "durationSec": audio_analysis["durationSec"],
            "fps": fps,
            "width": int(config["video"]["width"]),
            "height": int(config["video"]["height"]),
            "totalFrames": total_frames,
            "bpm": audio_analysis["bpm"],
            "photoCount": len(photos),
            "sceneCount": len(scenes),
            "audioAsset": "original_audio.m4a",
            "beatPumpMode": beat_pump_mode,
            "lyricsSource": lyrics_payload.get("source", "none"),
            "lyricLineCount": len(lyric_lines),
        },
        "style": preset,
        "audio": {
            "bpm": audio_analysis["bpm"],
            "summary": audio_analysis["summary"],
            "beats": audio_analysis["beats"],
            "downbeats": audio_analysis["downbeats"],
            "kicks": audio_analysis["kicks"],
            "snares": audio_analysis["snares"],
            "sections": audio_analysis["sections"],
            "frameEnvelope": audio_analysis["frameEnvelope"],
        },
        "scenes": scenes,
    }
