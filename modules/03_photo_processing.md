# Module 03 — Photo Analysis, Framing & 2.5D Segmentation

**Implementation**: `engine/python/photo_processor.py`

## Pipeline
1. **Discovery & Format Normalization**: Recursively or directly loads `.jpg`, `.jpeg`, `.png`, `.webp`, `.bmp` with automatic EXIF orientation correction (`ImageOps.exif_transpose`) so smartphone portrait shots never rotate sideways.
2. **Quality & Visual Feature Scoring**:
   - Resolution & aspect ratio (`portrait`, `landscape`, `square`).
   - Sharpness score (discrete Laplacian variance) and exposure/brightness balance.
   - Dominant palette extraction (top 3 vibrant/representative hex colors) to harmonize UI accents with user photos.
3. **Subject-Aware Focal Point Detection**:
   - Combines multi-cue saliency (edge magnitude + color contrast from border + portrait upper-third face-region prior + warm skin-chroma cue) to compute normalized subject center `(focusX, focusY)` and safe bounding box.
   - Exported into storyboard metadata so CSS `object-position` and kinetic text safe-zones **never clip faces or place hero text over the subject's eyes**.
4. **2.5D Foreground Subject Cutout (Graceful Tiered Fallback)**:
   - **Tier 1**: If optional `rembg` is installed, generates crisp neural foreground alpha PNGs (`cutout_*.png`) for Z-depth text occlusion and sticker outlines.
   - **Tier 2 (Built-in Zero-Dependency)**: Detects clean/studio/uniform-backdrop photos via border color variance and generates a smooth saliency-assisted alpha cutout PNG with anti-aliased edge feathering.
   - **Tier 3 (Automatic Protection)**: For complex busy backgrounds where clean matting isn't reliable without `rembg`, sets `hasCutout: false` so the Creative Director automatically routes that photo to framed 3D archetypes (`sliced-mosaic-3d`, `figma-frames-dual`, `vinyl-cd-spin`, `social-ui-carousel`, `polaroid-tilt-depth`) instead of producing rough cutouts.
5. **Smart Scaling for Few vs. Many Photos**:
   - **Many photos (15–100+)**: Ranks by sharpness + visual variety, avoids near-duplicate consecutive frames, and maximizes unique photo coverage across scenes.
   - **Few photos (1–5)**: Automatically assigns distinct crop zoom windows (`wide`, `medium`, `closeup-face`, `detail`), archetype switches, and 3D camera angles so every scene feels fresh and non-repetitive.
