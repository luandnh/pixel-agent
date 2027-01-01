#!/usr/bin/env python3
"""
Pixel-Agent Hybrid Sprite Normalization Pipeline
------------------------------------------------
Converts raw upscaled / white-background sprite sheets (e.g. from artists or AI generators)
into crisp, transparent, palette-normalized, baseline-aligned 1x pixel-art sprite sheets
plus extended animation frames and Phaser/Pixi/Web-compatible JSON metadata.

Usage:
    python3 pipeline/normalize_sprites.py sample/image_02.png \
        --cols 6 --rows 5 --out assets/sprites
"""

from __future__ import annotations

import argparse
import json
from collections import deque
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from PIL import Image


DEFAULT_CHARACTERS = [
    {
        "id": "dev-headphones",
        "name": "Alex (Dev)",
        "role": "Full-Stack Engineer",
        "accent": "#e0443e",
        "tags": ["code", "music", "headphones"],
    },
    {
        "id": "coder-green",
        "name": "Minh (Ops)",
        "role": "Systems Architect",
        "accent": "#3ba55d",
        "tags": ["infra", "terminal", "green"],
    },
    {
        "id": "scholar-glasses",
        "name": "Linh (Research)",
        "role": "Knowledge Analyst",
        "accent": "#7c52c9",
        "tags": ["docs", "glasses", "book"],
    },
    {
        "id": "explorer-hat",
        "name": "Kai (Scout)",
        "role": "Web Explorer",
        "accent": "#2b93a8",
        "tags": ["search", "hat", "teal"],
    },
    {
        "id": "lead-silver",
        "name": "Nova (Lead)",
        "role": "Orchestrator",
        "accent": "#e3ab33",
        "tags": ["lead", "badge", "silver"],
    },
    {
        "id": "chill-pink",
        "name": "Mika (Design)",
        "role": "UI / UX Designer",
        "accent": "#d95b8c",
        "tags": ["design", "jacket", "zen"],
    },
]


def detect_upscale_factor(arr: np.ndarray, cols: int, rows: int) -> int:
    """Detect exact integer upscale factor by measuring intra-block color variance."""
    h, w = arr.shape[:2]
    for k in range(8, 1, -1):
        if w % (cols * k) != 0 or h % (rows * k) != 0:
            continue
        blocks = arr.reshape(h // k, k, w // k, k, 3)
        max_diff = int(np.abs(blocks.astype(np.int16) - blocks[:, :1, :, :1, :].astype(np.int16)).max())
        mean_diff = float(np.abs(blocks.astype(np.int16) - blocks[:, :1, :, :1, :].astype(np.int16)).mean())
        if max_diff == 0 or mean_diff < 0.8:
            return k
    return 1


def downsample_nearest_mode(arr: np.ndarray, k: int) -> np.ndarray:
    """Downsample by integer factor k using center pixel of each k×k block."""
    if k <= 1:
        return arr.copy()
    offset = k // 2
    return arr[offset::k, offset::k].copy()


def is_empty_cell(cell_rgb: np.ndarray, white_thresh: int = 242) -> bool:
    """Return True if the cell contains almost exclusively white background pixels."""
    non_white = np.any(cell_rgb < white_thresh, axis=2)
    return int(non_white.sum()) < 20


def remove_background_and_defringe(cell_rgb: np.ndarray) -> np.ndarray:
    """
    Remove white background via border flood-fill (preserving interior whites like
    eye highlights, glasses lenses, white shirts, and ID badges) and clean up
    anti-aliased white halos along the outer silhouette.
    """
    h, w = cell_rgb.shape[:2]
    rgb = cell_rgb.astype(np.int16)
    ch_min = rgb.min(axis=2)
    ch_max = rgb.max(axis=2)
    sat = ch_max - ch_min

    # Step 1: 4-connected flood-fill from cell edges for near-white background
    bg = np.zeros((h, w), dtype=bool)
    q: deque[Tuple[int, int]] = deque()

    def is_bg_candidate(y: int, x: int) -> bool:
        lum_px = (int(rgb[y, x, 0]) + int(rgb[y, x, 1]) + int(rgb[y, x, 2])) / 3.0
        # Catches pure white AND warm-tinted white AA background crevices (skin has min_ch <= 170)
        return bool((ch_min[y, x] >= 225 and sat[y, x] <= 30) or (ch_min[y, x] >= 205 and lum_px >= 226 and sat[y, x] <= 42))

    for y in range(h):
        for x in (0, w - 1):
            if is_bg_candidate(y, x) and not bg[y, x]:
                bg[y, x] = True
                q.append((y, x))
    for x in range(w):
        for y in (0, h - 1):
            if is_bg_candidate(y, x) and not bg[y, x]:
                bg[y, x] = True
                q.append((y, x))

    while q:
        y, x = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx]:
                if is_bg_candidate(ny, nx):
                    bg[ny, nx] = True
                    q.append((ny, nx))

    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[:, :, :3] = cell_rgb
    rgba[:, :, 3] = np.where(bg, 0, 255).astype(np.uint8)

    # Step 2: 2-pass outer anti-aliased fringe trim (removes warm/cool white halos sitting outside dark outlines)
    lum = rgb.mean(axis=2)
    for _pass in range(2):
        # Identify which opaque pixels are strictly interior (all 4 neighbors are opaque)
        is_opaque = rgba[:, :, 3] > 0
        is_interior = np.zeros((h, w), dtype=bool)
        is_interior[1:-1, 1:-1] = (
            is_opaque[1:-1, 1:-1]
            & is_opaque[:-2, 1:-1]
            & is_opaque[2:, 1:-1]
            & is_opaque[1:-1, :-2]
            & is_opaque[1:-1, 2:]
        )
        to_trim = np.zeros((h, w), dtype=bool)
        for y in range(h):
            for x in range(w):
                if not is_opaque[y, x]:
                    continue
                bg_neighbors = 0
                dark_neighbors = 0
                fg_neighbors = 0
                bright_interior_neighbors = 0
                for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    ny, nx = y + dy, x + dx
                    if not (0 <= ny < h and 0 <= nx < w) or not is_opaque[ny, nx]:
                        bg_neighbors += 1
                    else:
                        fg_neighbors += 1
                        if lum[ny, nx] < 125:
                            dark_neighbors += 1
                        elif is_interior[ny, nx] and lum[ny, nx] >= 185 and sat[ny, nx] <= 30:
                            # Truly interior bright neutral pixel (e.g. white hair / silver headphone core)
                            bright_interior_neighbors += 1
                if bg_neighbors == 0:
                    continue
                # Pale halo outside dark outline (never touches solid white-hair interior)
                if lum[y, x] >= 188 and ch_min[y, x] >= 158 and bright_interior_neighbors == 0 and (dark_neighbors >= 1 or bg_neighbors >= 2):
                    to_trim[y, x] = True
                # Very bright neutral halo touching background
                elif lum[y, x] >= 222 and sat[y, x] <= 24 and (bg_neighbors >= 2 or dark_neighbors >= 1):
                    to_trim[y, x] = True
                # Isolated 1px speckle sticking out into background
                elif fg_neighbors <= 1 and lum[y, x] >= 165:
                    to_trim[y, x] = True
        if not to_trim.any():
            break
        rgba[to_trim, 3] = 0

    # Step 3: Soft halo decontamination on remaining boundary pixels (175..225 gray fringe next to dark outline)
    for y in range(h):
        for x in range(w):
            if rgba[y, x, 3] == 0:
                continue
            touches_bg = False
            dark_cols = []
            light_fg = 0
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                ny, nx = y + dy, x + dx
                if not (0 <= ny < h and 0 <= nx < w) or rgba[ny, nx, 3] == 0:
                    touches_bg = True
                else:
                    nlum = float(rgba[ny, nx, :3].mean())
                    if nlum < 115:
                        dark_cols.append(rgba[ny, nx, :3])
                    elif nlum > 185:
                        light_fg += 1
            if touches_bg and dark_cols and light_fg == 0:
                cur_lum = float(rgba[y, x, :3].mean())
                cur_sat = int(rgba[y, x, :3].max()) - int(rgba[y, x, :3].min())
                if 155 <= cur_lum <= 228 and cur_sat <= 28:
                    # Snap washed-out AA outline pixel to its dark outline neighbor
                    rgba[y, x, :3] = np.median(dark_cols, axis=0).astype(np.uint8)

    return rgba


def align_sprite(rgba: np.ndarray, target_bottom: int = 54, target_cx: float = 23.5) -> np.ndarray:
    """Align opaque sprite horizontally around torso center and vertically to foot baseline."""
    h, w = rgba.shape[:2]
    alpha = rgba[:, :, 3] > 0
    if not alpha.any():
        return rgba

    ys, xs = np.where(alpha)
    y_max = int(ys.max())
    # Measure horizontal center using head+torso (rows 6..44) so asymmetric outstretched props don't skew center
    torso_mask = alpha.copy()
    torso_mask[:6, :] = False
    torso_mask[45:, :] = False
    tys, txs = np.where(torso_mask)
    cx = float(txs.mean()) if len(txs) > 0 else float(xs.mean())

    dy = target_bottom - y_max
    # Clamp dy so head doesn't get clipped at y=0
    y_min = int(ys.min())
    if y_min + dy < 0:
        dy = -y_min

    dx = int(round(target_cx - cx))
    # Clamp dx so sprite doesn't clip left/right
    x_min, x_max = int(xs.min()), int(xs.max())
    if x_min + dx < 0:
        dx = -x_min
    if x_max + dx >= w:
        dx = (w - 1) - x_max

    if dx == 0 and dy == 0:
        return rgba

    out = np.zeros_like(rgba)
    src_y0 = max(0, -dy)
    src_y1 = min(h, h - dy)
    src_x0 = max(0, -dx)
    src_x1 = min(w, w - dx)

    out[src_y0 + dy : src_y1 + dy, src_x0 + dx : src_x1 + dx] = rgba[src_y0:src_y1, src_x0:src_x1]
    return out


def quantize_character_frames(frames: List[np.ndarray], max_colors: int = 28) -> Tuple[List[np.ndarray], List[str]]:
    """
    Quantize all frames of a single character to a shared crisp 16-bit palette
    (without dithering) so colors are consistent across all animation poses.
    """
    fg_pixels = []
    for f in frames:
        mask = f[:, :, 3] > 0
        if mask.any():
            fg_pixels.append(f[mask][:, :3])
    if not fg_pixels:
        return frames, []

    all_rgb = np.concatenate(fg_pixels, axis=0)
    # Build a synthetic 2D strip of foreground pixels for PIL MedianCut quantization
    n = len(all_rgb)
    side_w = min(n, 256)
    side_h = (n + side_w - 1) // side_w
    padded = np.zeros((side_h * side_w, 3), dtype=np.uint8)
    padded[:n] = all_rgb
    padded[n:] = all_rgb[-1]
    strip_img = Image.fromarray(padded.reshape(side_h, side_w, 3), mode="RGB")

    # Reserve pure white if bright highlights exist
    has_pure_white = bool(np.any(np.all(all_rgb >= 242, axis=1)))
    pal_count = max_colors - (1 if has_pure_white else 0)
    q_img = strip_img.quantize(colors=pal_count, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    raw_pal = q_img.getpalette()[: pal_count * 3]
    palette = np.array(raw_pal, dtype=np.uint8).reshape(-1, 3)

    if has_pure_white:
        palette = np.vstack([palette, np.array([[255, 255, 255]], dtype=np.uint8)])

    # Deduplicate palette entries
    palette = np.unique(palette, axis=0)
    pal_float = palette.astype(np.float32)

    quantized_frames: List[np.ndarray] = []
    used_indices = set()
    for f in frames:
        out = f.copy()
        mask = out[:, :, 3] > 0
        if mask.any():
            pts = out[mask][:, :3].astype(np.float32)
            # Nearest color in Euclidean RGB space (perceptually weighted)
            weights = np.array([0.299, 0.587, 0.114], dtype=np.float32)
            diff = pts[:, None, :] - pal_float[None, :, :]
            dist = np.sum((diff * diff) * weights[None, None, :], axis=2)
            nearest = np.argmin(dist, axis=1)
            used_indices.update(int(i) for i in np.unique(nearest))
            out[mask, :3] = palette[nearest]
        quantized_frames.append(out)

    hex_palette = [
        f"#{palette[i, 0]:02x}{palette[i, 1]:02x}{palette[i, 2]:02x}"
        for i in sorted(used_indices)
    ]
    return quantized_frames, hex_palette


def synthesize_breath_frame(idle_rgba: np.ndarray, split_y: int = 43) -> np.ndarray:
    """
    Create a classic 16-bit RPG breathing frame: shift head & upper torso down 1px
    while keeping legs & shoes anchored firmly on the ground baseline.
    """
    h, w = idle_rgba.shape[:2]
    out = np.zeros_like(idle_rgba)
    # Keep lower body anchored
    out[split_y:, :] = idle_rgba[split_y:, :]
    # Shift upper body down by 1px (overlapping seamlessly at waist)
    out[1 : split_y + 1, :] = idle_rgba[0:split_y, :]
    return out


def synthesize_blink_frame(idle_rgba: np.ndarray) -> np.ndarray:
    """
    Synthesize a crisp closed-eye blink frame for front-facing idle characters
    by locating eye whites in the face band (y=16..24) and drawing clean skin + eyelid line.
    If the character already has closed eyes (no eye whites), returns a subtle head-tilt/nod.
    """
    out = idle_rgba.copy()
    face_band = out[17:23, 13:35]
    # Eye white highlights have high brightness and opaque alpha
    alpha_ok = face_band[:, :, 3] > 0
    rgb = face_band[:, :, :3].astype(np.int16)
    bright = alpha_ok & (rgb.min(axis=2) >= 225) & ((rgb.max(axis=2) - rgb.min(axis=2)) <= 25)
    if int(bright.sum()) < 3:
        # Character already has closed eyes (e.g., chill-pink): gently breathe/nod
        return synthesize_breath_frame(idle_rgba, split_y=29)

    # Sample skin tone from cheeks/forehead/nose bridge (y=22..25, x=19..28)
    cheek_region = out[22:26, 18:30]
    cheek_ok = cheek_region[:, :, 3] > 0
    cheek_rgb = cheek_region[cheek_ok][:, :3]
    # Filter out very dark outline pixels to pick warm skin median
    skin_candidates = cheek_rgb[cheek_rgb.mean(axis=1) > 105]
    if len(skin_candidates) == 0:
        return synthesize_breath_frame(idle_rgba, split_y=43)
    skin_color = np.median(skin_candidates, axis=0).astype(np.uint8)
    # Dark eyelid line color (darkest warm brown/charcoal from face)
    dark_candidates = cheek_rgb[cheek_rgb.mean(axis=1) < 95]
    lid_color = (
        np.median(dark_candidates, axis=0).astype(np.uint8)
        if len(dark_candidates) > 0
        else np.array([58, 38, 30], dtype=np.uint8)
    )

    # Locate left and right eye horizontal spans from bright + adjacent dark pupils
    ys, xs = np.where(bright)
    eye_y_min = 17 + int(ys.min())
    eye_y_max = 17 + int(ys.max())
    lid_y = min(eye_y_max, eye_y_min + 2)

    # Split into left eye (x < 24) and right eye (x >= 24)
    for x_lo, x_hi in ((14, 23), (24, 34)):
        sub = out[eye_y_min : eye_y_max + 1, x_lo:x_hi]
        sub_lum = sub[:, :, :3].mean(axis=2)
        sub_sat = sub[:, :, :3].max(axis=2).astype(int) - sub[:, :, :3].min(axis=2).astype(int)
        # Eye pixels are either bright sclera or dark pupil inside the eye window
        is_eye = (sub[:, :, 3] > 0) & (((sub_lum >= 220) & (sub_sat <= 28)) | (sub_lum <= 85))
        ey, ex = np.where(is_eye)
        if len(ex) < 3:
            continue
        # Avoid overwriting glasses rims: narrow span if outer edges belong to glasses frame
        ex_min = x_lo + int(ex.min())
        ex_max = x_lo + int(ex.max())
        if ex_max - ex_min >= 5:
            ex_min += 1
            ex_max -= 1
        # Fill interior eye pixels with skin tone, then draw 1px closed eyelid line
        for yy in range(eye_y_min, eye_y_max + 1):
            for xx in range(ex_min, ex_max + 1):
                if out[yy, xx, 3] == 0:
                    continue
                pl = float(out[yy, xx, :3].mean())
                ps = int(out[yy, xx, :3].max()) - int(out[yy, xx, :3].min())
                if (pl >= 220 and ps <= 28) or pl <= 95:
                    out[yy, xx, :3] = skin_color
        # Draw crisp 1px closed eyelid line
        for xx in range(ex_min, ex_max + 1):
            if out[lid_y, xx, 3] > 0:
                out[lid_y, xx, :3] = lid_color

    return out


def synthesize_walk_passing(walk_rgba: np.ndarray, idle_rgba: np.ndarray) -> np.ndarray:
    """
    Create a crisp 16-bit passing frame for a directional walk cycle:
    Keep the directional head & torso from the walk pose lifted up 1px (natural walk bob),
    and narrow the leg stance slightly toward center so stride -> pass -> stride reads smoothly.
    """
    h, w = walk_rgba.shape[:2]
    out = np.zeros_like(walk_rgba)
    # Upper body (head + torso, y=1..44) shifted UP 1px for crisp walk bounce
    out[0:44, :] = walk_rgba[1:45, :]

    # For legs (y=44..54), compress horizontally slightly toward leg center to simulate feet passing
    leg_slice = walk_rgba[44:55, :]
    leg_alpha = leg_slice[:, :, 3] > 0
    if leg_alpha.any():
        _, lxs = np.where(leg_alpha)
        cx = float(lxs.mean())
        for y in range(44, 55):
            for x in range(w):
                # Map destination x to slightly wider source x (scale 1.28x -> narrower legs!)
                src_x = int(round(cx + (x - cx) * 1.28))
                if 0 <= src_x < w and walk_rgba[y, src_x, 3] > 0:
                    # Only place inside lower body if not overlapping upper body
                    if out[y, x, 3] == 0:
                        out[y, x] = walk_rgba[y, src_x]
    return out


def synthesize_walk_stride_b(walk_rgba: np.ndarray, direction: int = 1) -> np.ndarray:
    """
    Create the opposite-phase stride frame by subtly shifting arm swing & leg phase
    on the walk pose so a 4-step walk cycle [stride_a, pass, stride_b, pass] feels dynamic.
    """
    h, w = walk_rgba.shape[:2]
    out = walk_rgba.copy()
    # Shift legs 1px in the opposite phase and gently bob head/torso
    leg_region = walk_rgba[45:55, :].copy()
    out[45:55, :] = 0
    shift = -direction
    if shift > 0:
        out[45:55, shift:] = leg_region[:, :-shift]
    elif shift < 0:
        out[45:55, :shift] = leg_region[:, -shift:]
    # Slight 1px micro-bob on lower shoes to accentuate alternate foot strike
    return out


def synthesize_working_frames(idle_rgba: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
    """
    Create two seamless rhythmic 'working / typing' frames from the front-facing pose:
    - work_0: neutral focused posture (paired with pixel laptop / typing FX in runtime)
    - work_1: rhythmic 1px focused head/torso bob (zero arm seam artifacts)
    """
    w0 = idle_rgba.copy()
    w1 = synthesize_breath_frame(idle_rgba, split_y=43)
    return w0, w1


def synthesize_react_bounce(react_rgba: np.ndarray) -> np.ndarray:
    """Create the apex jump frame of the react/celebrate animation (shifted up 2px)."""
    h, w = react_rgba.shape[:2]
    out = np.zeros_like(react_rgba)
    out[0 : h - 2, :] = react_rgba[2:h, :]
    return out


def process_sheet(
    input_path: Path,
    out_dir: Path,
    cols: int = 6,
    rows: int = 5,
    scale: int | None = None,
    max_colors: int = 28,
) -> Dict:
    img = Image.open(input_path).convert("RGB")
    arr = np.array(img)

    detected_scale = scale if scale is not None else detect_upscale_factor(arr, cols, rows)
    native = downsample_nearest_mode(arr, detected_scale)
    nh, nw = native.shape[:2]
    cell_w = nw // cols
    cell_h = nh // rows

    print(f"[pipeline] Input: {input_path} ({arr.shape[1]}x{arr.shape[0]})")
    print(f"[pipeline] Detected scale: {detected_scale}x -> Native: {nw}x{nh}, Cell: {cell_w}x{cell_h}")

    chars_dir = out_dir / "characters"
    chars_dir.mkdir(parents=True, exist_ok=True)

    # Frame layout per character (12 frames):
    frame_names = [
        "idle_0",
        "idle_1",
        "idle_blink",
        "walk_right_0",
        "walk_right_1",
        "walk_right_2",
        "walk_left_0",
        "walk_left_1",
        "walk_left_2",
        "work_0",
        "work_1",
        "react_0",
        "react_1",
    ]
    num_frames = len(frame_names)
    atlas = np.zeros((rows_used := cols, num_frames * cell_w, cell_h, 4), dtype=np.uint8)
    atlas_img_arr = np.zeros((cols * cell_h, num_frames * cell_w, 4), dtype=np.uint8)

    metadata: Dict = {
        "meta": {
            "app": "pixel-agent-pipeline",
            "version": "1.0.0",
            "image": "atlas.png",
            "format": "RGBA8888",
            "size": {"w": num_frames * cell_w, "h": cols * cell_h},
            "frameSize": {"w": cell_w, "h": cell_h},
            "source": str(input_path),
            "detectedScale": detected_scale,
            "paletteLimit": max_colors,
        },
        "frameOrder": frame_names,
        "animations": {
            "idle": {"frames": [0, 0, 0, 1, 1, 0, 2, 0], "fps": 5, "loop": True},
            "walk-right": {"frames": [3, 4, 5, 4], "fps": 8, "loop": True},
            "walk-left": {"frames": [6, 7, 8, 7], "fps": 8, "loop": True},
            "working": {"frames": [9, 10], "fps": 7, "loop": True},
            "thinking": {"frames": [0, 1], "fps": 3, "loop": True},
            "celebrate": {"frames": [11, 12, 11, 0], "fps": 7, "loop": True},
            "alert": {"frames": [11, 12], "fps": 9, "loop": True},
            "error": {"frames": [11, 11, 0], "fps": 8, "loop": True},
            "sleeping": {"frames": [2, 2, 1], "fps": 2, "loop": True},
        },
        "characters": [],
        "frames": {},  # Phaser / PixiJS compatible flat frame dictionary
    }

    # Also build a visual comparison grid (Raw vs Cleaned for row 0 + all synthesized frames)
    compare_rows: List[np.ndarray] = []

    for c in range(cols):
        char_info = (
            DEFAULT_CHARACTERS[c]
            if c < len(DEFAULT_CHARACTERS)
            else {
                "id": f"agent-{c + 1}",
                "name": f"Agent {c + 1}",
                "role": "AI Agent",
                "accent": "#6366f1",
                "tags": [],
            }
        )

        raw_poses: List[np.ndarray] = []
        raw_color_count = 0
        for r in range(min(rows, 4)):
            cell = native[r * cell_h : (r + 1) * cell_h, c * cell_w : (c + 1) * cell_w]
            if is_empty_cell(cell):
                continue
            if r == 0:
                raw_color_count = len(np.unique(cell.reshape(-1, 3), axis=0))
            cleaned = remove_background_and_defringe(cell)
            aligned = align_sprite(cleaned, target_bottom=cell_h - 2, target_cx=(cell_w - 1) / 2.0)
            raw_poses.append(aligned)

        # Quantize the 4 source poses together so palette is rock-solid across all poses
        q_poses, palette_hex = quantize_character_frames(raw_poses, max_colors=max_colors)

        idle_0 = q_poses[0]
        walk_r_0 = q_poses[1] if len(q_poses) > 1 else idle_0
        walk_l_0 = q_poses[2] if len(q_poses) > 2 else np.fliplr(walk_r_0)
        react_0 = q_poses[3] if len(q_poses) > 3 else idle_0

        idle_1 = synthesize_breath_frame(idle_0, split_y=43)
        idle_blink = synthesize_blink_frame(idle_0)
        walk_r_1 = synthesize_walk_passing(walk_r_0, idle_0)
        walk_r_2 = synthesize_walk_stride_b(walk_r_0, direction=1)
        walk_l_1 = synthesize_walk_passing(walk_l_0, idle_0)
        walk_l_2 = synthesize_walk_stride_b(walk_l_0, direction=-1)
        work_0, work_1 = synthesize_working_frames(idle_0)
        react_1 = synthesize_react_bounce(react_0)

        full_frames = [
            idle_0,
            idle_1,
            idle_blink,
            walk_r_0,
            walk_r_1,
            walk_r_2,
            walk_l_0,
            walk_l_1,
            walk_l_2,
            work_0,
            work_1,
            react_0,
            react_1,
        ]

        # Save individual character horizontal sprite strip
        strip = np.concatenate(full_frames, axis=1)
        char_png_path = chars_dir / f"{char_info['id']}.png"
        Image.fromarray(strip, mode="RGBA").save(char_png_path)

        # Place in combined atlas
        atlas_img_arr[c * cell_h : (c + 1) * cell_h, :, :] = strip

        # Register Phaser / PixiJS compatible frame rectangles
        for f_idx, fname in enumerate(frame_names):
            key = f"{char_info['id']}/{fname}"
            metadata["frames"][key] = {
                "frame": {"x": f_idx * cell_w, "y": c * cell_h, "w": cell_w, "h": cell_h},
                "sourceSize": {"w": cell_w, "h": cell_h},
                "spriteSourceSize": {"x": 0, "y": 0, "w": cell_w, "h": cell_h},
                "rotated": False,
                "trimmed": False,
            }

        metadata["characters"].append(
            {
                **char_info,
                "row": c,
                "sheet": f"characters/{char_info['id']}.png",
                "stats": {
                    "rawColors": raw_color_count,
                    "cleanColors": len(palette_hex),
                    "frameCount": num_frames,
                },
                "palette": palette_hex,
            }
        )

        # Build comparison row on checkerboard background for visual QA
        compare_rows.append(strip)
        print(
            f"  [{char_info['id']:16s}] raw_colors={raw_color_count:4d} -> clean_colors={len(palette_hex):2d} | saved {char_png_path.name}"
        )

    # Save combined transparent atlas
    atlas_path = out_dir / "atlas.png"
    Image.fromarray(atlas_img_arr, mode="RGBA").save(atlas_path)

    # Save JSON metadata
    json_path = out_dir / "atlas.json"
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2, ensure_ascii=False)

    # Save 3x zoomed visual QA sheet over dark slate checkerboard so any white fringe is immediately visible
    qa_h, qa_w = atlas_img_arr.shape[:2]
    scale_qa = 3
    zoomed = np.repeat(np.repeat(atlas_img_arr, scale_qa, axis=0), scale_qa, axis=1)
    zh, zw = zoomed.shape[:2]
    # Dark checkerboard (12px tiles) to expose any remaining white halo
    yy, xx = np.indices((zh, zw))
    checker = ((yy // 12 + xx // 12) % 2 == 0)
    bg_rgb = np.where(checker[:, :, None], np.array([30, 34, 46], dtype=np.uint8), np.array([40, 46, 62], dtype=np.uint8))
    alpha = (zoomed[:, :, 3:4].astype(np.float32) / 255.0)
    comp = (zoomed[:, :, :3].astype(np.float32) * alpha + bg_rgb.astype(np.float32) * (1.0 - alpha)).astype(np.uint8)
    qa_path = out_dir / "preview_compare.png"
    Image.fromarray(comp, mode="RGB").save(qa_path)

    print(f"[pipeline] Saved atlas: {atlas_path} ({atlas_img_arr.shape[1]}x{atlas_img_arr.shape[0]})")
    print(f"[pipeline] Saved metadata: {json_path}")
    print(f"[pipeline] Saved QA preview: {qa_path}")
    return metadata


def main() -> None:
    parser = argparse.ArgumentParser(description="Normalize pixel-art character sprite sheets for Pixel-Agent.")
    parser.add_argument("input", type=Path, help="Path to source sprite sheet image (e.g. sample/image_02.png)")
    parser.add_argument("--cols", type=int, default=6, help="Number of columns (characters)")
    parser.add_argument("--rows", type=int, default=5, help="Number of rows in source grid")
    parser.add_argument("--scale", type=int, default=None, help="Override detected upscale factor")
    parser.add_argument("--colors", type=int, default=28, help="Max palette colors per character")
    parser.add_argument("--out", type=Path, default=Path("assets/sprites"), help="Output directory")
    args = parser.parse_args()

    process_sheet(
        input_path=args.input,
        out_dir=args.out,
        cols=args.cols,
        rows=args.rows,
        scale=args.scale,
        max_colors=args.colors,
    )


if __name__ == "__main__":
    main()
