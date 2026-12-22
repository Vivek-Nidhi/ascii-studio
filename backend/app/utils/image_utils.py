from __future__ import annotations

import re
from typing import Tuple

from PIL import Image, ImageOps

HEX_COLOR_RE = re.compile(r"^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$")


def parse_hex_color(value: str | None, fallback: str = "#F5F5F5") -> Tuple[int, int, int]:
    """Parse a hex color string like '#A3FF6F' or 'fff' into an RGB tuple."""
    candidate = (value or fallback).strip()
    match = HEX_COLOR_RE.match(candidate)
    if not match:
        match = HEX_COLOR_RE.match(fallback.strip())
        if not match:
            return (245, 245, 245)
    raw = match.group(1)
    if len(raw) == 3:
        raw = "".join(ch * 2 for ch in raw)
    return (int(raw[0:2], 16), int(raw[2:4], 16), int(raw[4:6], 16))


def rgb_to_hex(rgb: Tuple[int, int, int]) -> str:
    r, g, b = (max(0, min(255, int(c))) for c in rgb)
    return f"#{r:02x}{g:02x}{b:02x}"


def normalize_hex_color(value: str | None, fallback: str) -> str:
    return rgb_to_hex(parse_hex_color(value, fallback))


def compute_ascii_dimensions(
    orig_width: int,
    orig_height: int,
    target_cols: int,
    char_aspect_ratio: float = 0.52,
    density: float = 1.0,
) -> Tuple[int, int]:
    """Calculate (cols, rows) preserving visual aspect ratio for monospace glyphs."""
    cols = max(1, int(round(target_cols)))
    scale = max(0.5, min(1.5, density))
    aspect = orig_height / max(1, orig_width)
    rows = max(1, int(round(cols * aspect * char_aspect_ratio * scale)))
    return cols, rows


def composite_on_background(image: Image.Image, bg_rgb: Tuple[int, int, int]) -> Image.Image:
    """Apply EXIF orientation and flatten RGBA/LA/P transparency onto bg_rgb."""
    image = ImageOps.exif_transpose(image)
    if image.mode in ("RGBA", "LA") or (image.mode == "P" and "transparency" in image.info):
        rgba = image.convert("RGBA")
        background = Image.new("RGBA", rgba.size, (*bg_rgb, 255))
        return Image.alpha_composite(background, rgba).convert("RGB")
    if image.mode != "RGB":
        return image.convert("RGB")
    return image


def frame_for_social_preset(
    image: Image.Image,
    preset: str,
    bg_rgb: Tuple[int, int, int],
) -> Image.Image:
    """Pad rendered ASCII artwork into a social-friendly aspect ratio canvas."""
    target_ratios = {
        "square": (1, 1),
        "portrait": (4, 5),
        "landscape": (16, 9),
    }
    if preset not in target_ratios:
        return image

    tw, th = target_ratios[preset]
    target_ratio = tw / th
    w, h = image.size
    current_ratio = w / max(1, h)
    padding = max(24, int(min(w, h) * 0.05))

    inner_w = w + padding * 2
    inner_h = h + padding * 2
    if current_ratio > target_ratio:
        canvas_w = inner_w
        canvas_h = max(inner_h, int(round(canvas_w / target_ratio)))
    else:
        canvas_h = inner_h
        canvas_w = max(inner_w, int(round(canvas_h * target_ratio)))

    # Ensure even dimensions
    canvas_w += canvas_w % 2
    canvas_h += canvas_h % 2

    canvas = Image.new("RGB", (canvas_w, canvas_h), bg_rgb)
    offset_x = (canvas_w - w) // 2
    offset_y = (canvas_h - h) // 2
    canvas.paste(image, (offset_x, offset_y))
    return canvas
