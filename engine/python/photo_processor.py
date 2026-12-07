"""Module 03: Photo Analysis, Subject-Aware Framing, Palette Extraction & 2.5D Cutout.

Cross-platform (Windows & macOS) using Pillow + NumPy + SciPy, with optional `rembg` upgrade.
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any, Dict, List, Sequence, Tuple

import numpy as np
from PIL import Image, ImageFilter, ImageOps
from scipy import ndimage


SUPPORTED_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}


def discover_photos(photo_inputs: Sequence[Path]) -> List[Path]:
    found: List[Path] = []
    for raw in photo_inputs:
        p = Path(raw).resolve()
        if p.is_dir():
            for child in sorted(p.rglob("*")):
                if child.is_file() and child.suffix.lower() in SUPPORTED_IMAGE_EXTS and not child.name.startswith("."):
                    found.append(child)
        elif p.is_file() and p.suffix.lower() in SUPPORTED_IMAGE_EXTS:
            found.append(p)
    # Deduplicate preserving order
    seen = set()
    unique: List[Path] = []
    for p in found:
        key = str(p)
        if key not in seen:
            seen.add(key)
            unique.append(p)
    return unique


def _rgb_to_hex(rgb: Tuple[int, int, int]) -> str:
    return "#{:02X}{:02X}{:02X}".format(
        max(0, min(255, int(rgb[0]))),
        max(0, min(255, int(rgb[1]))),
        max(0, min(255, int(rgb[2]))),
    )


def _extract_palette(img_rgb: Image.Image) -> Tuple[List[str], float, float]:
    small = img_rgb.resize((96, 96), Image.Resampling.BILINEAR)
    arr = np.asarray(small, dtype=np.float32) / 255.0
    luma = 0.2126 * arr[:, :, 0] + 0.7152 * arr[:, :, 1] + 0.0722 * arr[:, :, 2]
    avg_brightness = float(np.mean(luma))
    max_c = np.max(arr, axis=2)
    min_c = np.min(arr, axis=2)
    sat = np.where(max_c > 1e-5, (max_c - min_c) / np.maximum(max_c, 1e-5), 0.0)
    avg_sat = float(np.mean(sat))

    quant = small.quantize(colors=6, method=Image.Quantize.MEDIANCUT)
    pal = quant.getpalette() or []
    counts = sorted(quant.getcolors() or [], reverse=True)
    hex_colors: List[str] = []
    for _, idx in counts[:5]:
        base = idx * 3
        if base + 2 < len(pal):
            hex_colors.append(_rgb_to_hex((pal[base], pal[base + 1], pal[base + 2])))
    if not hex_colors:
        hex_colors = ["#18181D", "#E63329", "#F4F4F6"]
    return hex_colors[:3], round(avg_brightness, 3), round(avg_sat, 3)


def _compute_sharpness(gray: np.ndarray) -> float:
    lap = ndimage.laplace(gray)
    return float(np.var(lap))


def _detect_subject_focus(img_rgb: Image.Image) -> Tuple[float, float, float]:
    """Multi-cue visual saliency detector returning normalized (focusX, focusY, borderUniformity).

    Combines:
    1. Border-contrast color distance (foreground pops from border backdrop)
    2. Gradient/edge magnitude (faces, eyes, subjects have high local detail)
    3. Subtle warm skin-tone / central-upper portrait prior
    """
    w_s, h_s = 128, 128
    small = img_rgb.resize((w_s, h_s), Image.Resampling.BILINEAR)
    arr = np.asarray(small, dtype=np.float32)

    # Border mean & std (for both saliency & clean-backdrop detection)
    border = np.concatenate(
        [arr[0:6, :, :].reshape(-1, 3), arr[-6:, :, :].reshape(-1, 3), arr[:, 0:6, :].reshape(-1, 3), arr[:, -6:, :].reshape(-1, 3)],
        axis=0,
    )
    border_mean = np.mean(border, axis=0)
    border_std = float(np.mean(np.std(border, axis=0)))

    color_dist = np.linalg.norm(arr - border_mean, axis=2)
    color_dist /= float(np.max(color_dist)) + 1e-5

    gray = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    gx = ndimage.sobel(gray, axis=1)
    gy = ndimage.sobel(gray, axis=0)
    edges = np.hypot(gx, gy)
    edges /= float(np.max(edges)) + 1e-5

    # YCbCr warm skin-tone soft cue (helps keep portraits centered on face/upper torso)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    cb = 128.0 - 0.168736 * r - 0.331264 * g + 0.5 * b
    cr = 128.0 + 0.5 * r - 0.418688 * g - 0.081312 * b
    skin = ((cb >= 77) & (cb <= 127) & (cr >= 133) & (cr <= 173)).astype(np.float32)
    skin = ndimage.gaussian_filter(skin, sigma=3.0)

    # Spatial composition prior slightly favoring center-x and upper-mid-y (y=0.40)
    yy, xx = np.mgrid[0:h_s, 0:w_s].astype(np.float32)
    xx /= float(w_s - 1)
    yy /= float(h_s - 1)
    spatial_prior = np.exp(-(((xx - 0.5) / 0.42) ** 2 + ((yy - 0.42) / 0.42) ** 2))

    saliency = (0.42 * color_dist + 0.38 * edges + 0.20 * skin) * (0.45 + 0.55 * spatial_prior)
    saliency = ndimage.gaussian_filter(saliency, sigma=4.0)

    # Top-20% saliency centroid
    thresh = float(np.percentile(saliency, 80))
    mask = saliency >= thresh
    weights = np.where(mask, saliency, 0.0)
    total_w = float(np.sum(weights))
    if total_w > 1e-5:
        fx = float(np.sum(xx * weights) / total_w)
        fy = float(np.sum(yy * weights) / total_w)
    else:
        fx, fy = 0.5, 0.42

    # Clamp safely so focal framing never hits extreme corners
    fx = max(0.22, min(0.78, fx))
    fy = max(0.20, min(0.72, fy))
    return round(fx, 3), round(fy, 3), round(border_std, 2)


def _try_generate_cutout(
    img_rgb: Image.Image,
    border_std: float,
    out_png: Path,
) -> bool:
    """Attempt clean foreground cutout:
    Tier 1: Optional `rembg` neural segmentation if user installed it.
    Tier 2: Clean studio/uniform backdrop matting when border_std < 26.0.
    Tier 3: Returns False so Creative Director uses crisp framed 3D archetypes.
    """
    # Tier 1: Optional rembg
    try:
        import rembg  # type: ignore

        cutout = rembg.remove(img_rgb)
        if cutout.mode != "RGBA":
            cutout = cutout.convert("RGBA")
        alpha = np.asarray(cutout.split()[-1], dtype=np.float32)
        fg_ratio = float(np.mean(alpha > 128))
        if 0.08 <= fg_ratio <= 0.88:
            cutout.save(out_png, format="PNG", optimize=True)
            return True
    except Exception:
        pass

    # Tier 2: Clean uniform/studio background matting (zero extra dependencies)
    if border_std > 26.0:
        return False

    arr = np.asarray(img_rgb, dtype=np.float32)
    h, w, _ = arr.shape
    border_pixels = np.concatenate(
        [arr[0:8, :, :].reshape(-1, 3), arr[-8:, :, :].reshape(-1, 3), arr[:, 0:8, :].reshape(-1, 3), arr[:, -8:, :].reshape(-1, 3)],
        axis=0,
    )
    bg_color = np.median(border_pixels, axis=0)
    dist = np.linalg.norm(arr - bg_color, axis=2)

    # Flood-fill connected background from image borders
    bg_thresh = max(24.0, border_std * 2.2)
    bg_candidate = dist < bg_thresh
    seed = np.zeros_like(bg_candidate, dtype=bool)
    seed[0, :] = bg_candidate[0, :]
    seed[-1, :] = bg_candidate[-1, :]
    seed[:, 0] = bg_candidate[:, 0]
    seed[:, -1] = bg_candidate[:, -1]

    labeled, _ = ndimage.label(bg_candidate)
    border_labels = np.unique(labeled[seed])
    border_labels = border_labels[border_labels > 0]
    bg_mask = np.isin(labeled, border_labels)
    fg_mask = ~bg_mask

    # Fill interior holes & keep largest coherent subject region
    fg_mask = ndimage.binary_fill_holes(fg_mask)
    fg_ratio = float(np.mean(fg_mask))
    if not (0.10 <= fg_ratio <= 0.86):
        return False

    alpha = (fg_mask.astype(np.float32) * 255.0)
    alpha = ndimage.gaussian_filter(alpha, sigma=1.4)
    alpha_img = Image.fromarray(np.clip(alpha, 0, 255).astype(np.uint8), mode="L")
    rgba = img_rgb.copy().convert("RGBA")
    rgba.putalpha(alpha_img)
    rgba.save(out_png, format="PNG", optimize=True)
    return True


def process_photos(
    photo_inputs: Sequence[Path],
    staging_dir: Path,
    max_working_dim: int = 1600,
) -> List[Dict[str, Any]]:
    photo_paths = discover_photos(photo_inputs)
    if not photo_paths:
        raise FileNotFoundError(
            "No valid photos found. Supported formats: .jpg, .jpeg, .png, .webp, .bmp."
        )

    staging_dir = Path(staging_dir).resolve()
    staging_dir.mkdir(parents=True, exist_ok=True)

    processed: List[Dict[str, Any]] = []
    for idx, src_path in enumerate(photo_paths):
        try:
            with Image.open(src_path) as raw_img:
                img = ImageOps.exif_transpose(raw_img)
                has_alpha = img.mode in ("RGBA", "LA") or ("transparency" in img.info)
                orig_w, orig_h = img.size
                if orig_w < 64 or orig_h < 64:
                    continue

                # Resize working copy preserving aspect ratio for crisp fast rendering
                work_img = img.copy()
                if max(work_img.size) > max_working_dim:
                    work_img.thumbnail((max_working_dim, max_working_dim), Image.Resampling.LANCZOS)

                rgb_img = work_img.convert("RGB")
                w, h = rgb_img.size
                aspect = round(w / float(h), 4)
                orientation = "portrait" if aspect < 0.88 else ("landscape" if aspect > 1.15 else "square")

                # Save fast JPEG working asset
                asset_name = f"photo_{idx:03d}.jpg"
                asset_path = staging_dir / asset_name
                rgb_img.save(asset_path, format="JPEG", quality=92, optimize=True)

                # Analyze metrics
                gray = np.asarray(rgb_img.resize((256, 256), Image.Resampling.BILINEAR).convert("L"), dtype=np.float32)
                sharpness = _compute_sharpness(gray)
                palette, brightness, saturation = _extract_palette(rgb_img)
                focus_x, focus_y, border_std = _detect_subject_focus(rgb_img)

                # Cutout handling (preserve native transparent PNG or generate clean cutout)
                cutout_name: str | None = None
                cutout_path = staging_dir / f"cutout_{idx:03d}.png"
                if has_alpha:
                    rgba_work = work_img.convert("RGBA")
                    alpha_arr = np.asarray(rgba_work.split()[-1], dtype=np.float32)
                    if float(np.mean(alpha_arr < 245)) > 0.08:
                        rgba_work.save(cutout_path, format="PNG", optimize=True)
                        cutout_name = cutout_path.name
                if cutout_name is None:
                    if _try_generate_cutout(rgb_img, border_std, cutout_path):
                        cutout_name = cutout_path.name

                # Quality score favoring sharp, well-exposed, high-res photos
                res_score = min(1.0, (orig_w * orig_h) / float(1080 * 1080))
                sharp_score = min(1.0, math.log1p(sharpness) / 7.5)
                exp_score = 1.0 - min(1.0, abs(brightness - 0.52) * 1.8)
                quality_score = round(0.45 * sharp_score + 0.35 * res_score + 0.20 * exp_score, 4)

                processed.append(
                    {
                        "id": f"p{idx:03d}",
                        "index": idx,
                        "sourceName": src_path.name,
                        "assetFile": asset_name,
                        "cutoutFile": cutout_name,
                        "hasCutout": cutout_name is not None,
                        "width": w,
                        "height": h,
                        "aspectRatio": aspect,
                        "orientation": orientation,
                        "focusX": focus_x,
                        "focusY": focus_y,
                        "brightness": brightness,
                        "saturation": saturation,
                        "dominantColors": palette,
                        "qualityScore": quality_score,
                    }
                )
        except Exception as exc:
            print(f"[photo_processor] Skipping unreadable image '{src_path.name}': {exc}")

    if not processed:
        raise RuntimeError("None of the input photos could be decoded cleanly.")

    # Generate a clean visual contact sheet so the AI Creative Director can inspect all photos in 1 read
    try:
        build_contact_sheet(processed, staging_dir, staging_dir / "photos_contact_sheet.jpg")
    except Exception:
        pass

    return processed


def build_contact_sheet(
    photos: List[Dict[str, Any]],
    staging_dir: Path,
    out_path: Path,
    max_thumbs: int = 16,
) -> Optional[Path]:
    from PIL import ImageDraw

    subset = photos[:max_thumbs]
    if not subset:
        return None
    cols = min(4, len(subset))
    rows = math.ceil(len(subset) / float(cols))
    cell_w, cell_h = 260, 300
    sheet = Image.new("RGB", (cols * cell_w, rows * cell_h), (24, 24, 30))
    draw = ImageDraw.Draw(sheet)

    for i, meta in enumerate(subset):
        p = staging_dir / meta["assetFile"]
        if not p.is_file():
            continue
        with Image.open(p) as im:
            thumb = ImageOps.fit(im.convert("RGB"), (cell_w - 16, cell_h - 46), Image.Resampling.LANCZOS)
        c = i % cols
        r = i // cols
        x0 = c * cell_w + 8
        y0 = r * cell_h + 8
        sheet.paste(thumb, (x0, y0))
        label = f"{meta['id']} | {meta['orientation'][:4]} | cut={'Y' if meta['hasCutout'] else 'N'}"
        draw.text((x0 + 4, y0 + cell_h - 42), label, fill=(240, 240, 245))

    sheet.save(out_path, format="JPEG", quality=85)
    return out_path


def synthesize_dynamic_palette(
    photos: List[Dict[str, Any]],
    prefer_dark: bool,
    seed_int: int,
) -> Dict[str, str]:
    """Synthesize a unique editorial color palette directly from the user's actual photos
    so every project has its own fresh visual identity instead of repeating a fixed preview!
    """
    import colorsys

    # Collect vibrant candidate colors from user photos
    scored_colors: List[Tuple[float, Tuple[int, int, int]]] = []
    for p in photos:
        for hx in p.get("dominantColors", []):
            hx = hx.lstrip("#")
            if len(hx) != 6:
                continue
            r, g, b = int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16)
            h, s, v = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
            # Favor colorful, well-balanced accents (not muddy dark gray or washed-out white)
            vibrancy = s * (1.0 - abs(v - 0.65))
            scored_colors.append((vibrancy, (r, g, b)))

    scored_colors.sort(key=lambda x: x[0], reverse=True)
    if scored_colors and scored_colors[0][0] > 0.22:
        r, g, b = scored_colors[0][1]
        h, s, v = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
        # Boost saturation slightly so kinetic typography pops cleanly
        ar, ag, ab = colorsys.hsv_to_rgb(h, min(0.92, max(0.58, s * 1.25)), min(0.92, max(0.62, v)))
        sr, sg, sb = colorsys.hsv_to_rgb((h + 0.14) % 1.0, min(0.85, max(0.45, s)), 0.88)
        hr, hg, hb = colorsys.hsv_to_rgb((h + 0.52) % 1.0, 0.72, 0.96)
        accent = _rgb_to_hex((int(ar * 255), int(ag * 255), int(ab * 255)))
        accent2 = _rgb_to_hex((int(sr * 255), int(sg * 255), int(sb * 255)))
        highlight = _rgb_to_hex((int(hr * 255), int(hg * 255), int(hb * 255)))
    else:
        # Curated diverse fallback accents rotating by track seed
        fallbacks = [
            ("#E63946", "#1D3557", "#FFD166"),
            ("#2563EB", "#F59E0B", "#93C5FD"),
            ("#D9467A", "#6366F1", "#FDE68A"),
            ("#059669", "#0EA5E9", "#A7F3D0"),
            ("#EA580C", "#7C3AED", "#FED7AA"),
            ("#7C3AED", "#EC4899", "#DDD6FE"),
        ]
        accent, accent2, highlight = fallbacks[seed_int % len(fallbacks)]

    if prefer_dark:
        # Deep tinted editorial obsidian harmonized with photo hue
        return {
            "canvas": "#0D0E14",
            "canvasAlt": "#181420",
            "ink": "#F8F8FB",
            "inkSecondary": "#A8AAB8",
            "accent": accent,
            "accentSecondary": accent2,
            "highlight": highlight,
            "surface": "#181A24",
            "surfaceBorder": "rgba(255, 255, 255, 0.16)",
            "gridColor": "rgba(255, 255, 255, 0.08)",
        }

    # Bright editorial paper/cream/mist tones varying subtly per project
    light_canvases = [
        ("#FFFFFF", "#F4F5F8"),
        ("#FAF6EE", "#F1E9DA"),
        ("#F3F6F3", "#E6ECE6"),
        ("#F8F6FA", "#EEE8F2"),
    ]
    c_main, c_alt = light_canvases[seed_int % len(light_canvases)]
    return {
        "canvas": c_main,
        "canvasAlt": c_alt,
        "ink": "#16171D",
        "inkSecondary": "#565868",
        "accent": accent,
        "accentSecondary": accent2,
        "highlight": highlight,
        "surface": "#FFFFFF",
        "surfaceBorder": accent,
        "gridColor": "rgba(22, 23, 29, 0.085)",
    }


if __name__ == "__main__":
    import sys

    if len(sys.argv) < 3:
        print("Usage: python3 photo_processor.py <photos_dir> <staging_dir>")
        sys.exit(1)
    res = process_photos([Path(sys.argv[1])], Path(sys.argv[2]))
    print(json.dumps(res, indent=2))
