from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Optional, Tuple

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from app.schemas.common_schema import AsciiStyle
from app.services.styles import StyleDefinition, get_style_definition
from app.utils.file_validator import validate_custom_ramp
from app.utils.image_utils import compute_ascii_dimensions, parse_hex_color, rgb_to_hex

# Candidate monospace fonts ordered by cross-platform Unicode & ASCII glyph coverage
FONT_CANDIDATES = (
    # Windows
    "C:/Windows/Fonts/consola.ttf",
    "C:/Windows/Fonts/DejaVuSansMono.ttf",
    "C:/Windows/Fonts/cour.ttf",
    "C:/Windows/Fonts/lucon.ttf",
    # Linux
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
    "/usr/share/fonts/truetype/freefont/FreeMono.ttf",
    # macOS
    "/System/Library/Fonts/Menlo.ttc",
    "/System/Library/Fonts/Supplemental/Courier New.ttf",
    "/Library/Fonts/DejaVuSansMono.ttf",
)


@lru_cache(maxsize=1)
def resolve_monospace_font_path() -> Optional[str]:
    for candidate in FONT_CANDIDATES:
        if Path(candidate).exists():
            return candidate
    return None


@lru_cache(maxsize=32)
def load_monospace_font(font_size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    font_path = resolve_monospace_font_path()
    if font_path:
        try:
            return ImageFont.truetype(font_path, font_size)
        except OSError:
            pass
    try:
        return ImageFont.load_default(size=font_size)
    except TypeError:
        return ImageFont.load_default()


@lru_cache(maxsize=64)
def _build_glyph_atlas(
    ramp: str,
    font_size: int,
    letter_spacing: int,
    line_spacing: int,
) -> Tuple[np.ndarray, int, int]:
    """Pre-render every glyph in `ramp` into a float32 alpha mask array (N, cell_h, cell_w)."""
    font = load_monospace_font(font_size)
    # Determine consistent cell dimensions from reference monospace character
    ref_bbox = font.getbbox("M")
    advance = int(round(font.getlength("M"))) if hasattr(font, "getlength") else (ref_bbox[2] - ref_bbox[0])
    cell_w = max(4, advance + letter_spacing)

    # Use font ascent/descent when available for clean vertical alignment
    if hasattr(font, "getmetrics"):
        ascent, descent = font.getmetrics()
        glyph_h = max(6, ascent + descent)
        y_offset = 0
    else:
        glyph_h = max(6, ref_bbox[3] - ref_bbox[1] + 2)
        y_offset = -ref_bbox[1] + 1
    cell_h = max(6, glyph_h + line_spacing)

    atlas = np.zeros((len(ramp), cell_h, cell_w), dtype=np.float32)
    for idx, ch in enumerate(ramp):
        if ch == " ":
            continue
        tile = Image.new("L", (cell_w, cell_h), 0)
        draw = ImageDraw.Draw(tile)
        # Center character horizontally inside cell
        ch_w = int(round(font.getlength(ch))) if hasattr(font, "getlength") else font.getbbox(ch)[2]
        x_offset = max(0, (cell_w - letter_spacing - ch_w) // 2)
        draw.text((x_offset, y_offset), ch, fill=255, font=font)
        atlas[idx] = np.asarray(tile, dtype=np.float32) / 255.0

    return atlas, cell_w, cell_h


@dataclass
class AsciiConfig:
    width: int = 110
    style: AsciiStyle = AsciiStyle.classic
    brightness: float = 0.0
    contrast: float = 1.0
    invert: bool = False
    grayscale: bool = False
    reverse_ramp: bool = False
    custom_ramp: Optional[str] = None
    preserve_color: Optional[bool] = None
    color_intensity: float = 1.0
    foreground_color: Optional[str] = None
    background_color: Optional[str] = None
    char_aspect_ratio: float = 0.52
    font_size: int = 12
    letter_spacing: int = 0
    line_spacing: int = 1
    density: float = 1.0


@dataclass
class AsciiResult:
    ascii_text: str
    char_indices: np.ndarray  # (rows, cols) int32
    luminance: np.ndarray     # (rows, cols) float32 in [0, 255]
    rgb_grid: np.ndarray      # (rows, cols, 3) uint8
    color_grid: np.ndarray    # (rows, cols, 3) uint8 (effective character color per cell)
    ramp: str
    cols: int
    rows: int
    foreground_hex: str
    background_hex: str
    bg_rgb: Tuple[int, int, int]
    uses_source_color: bool


def calculate_luminance(rgb_array: np.ndarray) -> np.ndarray:
    """Compute perceptual luminance using Rec.601 weights: 0.299R + 0.587G + 0.114B."""
    rgb_f = rgb_array.astype(np.float32)
    return 0.299 * rgb_f[..., 0] + 0.587 * rgb_f[..., 1] + 0.114 * rgb_f[..., 2]


def apply_tone_adjustments(
    luminance: np.ndarray,
    brightness: float = 0.0,
    contrast: float = 1.0,
    invert: bool = False,
) -> np.ndarray:
    """Apply contrast around midpoint 127.5, brightness shift, and optional inversion."""
    adjusted = (luminance - 127.5) * contrast + 127.5 + (brightness * 255.0)
    adjusted = np.clip(adjusted, 0.0, 255.0)
    if invert:
        adjusted = 255.0 - adjusted
    return adjusted


def adjust_rgb_tone(
    rgb_array: np.ndarray,
    brightness: float = 0.0,
    contrast: float = 1.0,
    invert: bool = False,
    intensity: float = 1.0,
) -> np.ndarray:
    """Apply brightness, contrast, invert, and color intensity scaling to an RGB array."""
    arr = rgb_array.astype(np.float32)
    arr = (arr - 127.5) * contrast + 127.5 + (brightness * 255.0)
    arr = np.clip(arr, 0.0, 255.0)
    if invert:
        arr = 255.0 - arr
    if abs(intensity - 1.0) > 1e-3:
        # Boost saturation/vibrance around luminance
        lum = calculate_luminance(arr)[..., None]
        arr = lum + (arr - lum) * intensity
        # Slight lift when intensity > 1 so dark colored ASCII stays readable on black
        if intensity > 1.0:
            arr = arr * min(1.35, 0.85 + 0.25 * intensity)
        arr = np.clip(arr, 0.0, 255.0)
    return arr.astype(np.uint8)


def map_brightness_to_indices(luminance: np.ndarray, ramp_length: int) -> np.ndarray:
    """Map brightness values [0, 255] onto character ramp indices [0, ramp_length - 1]."""
    if ramp_length <= 1:
        return np.zeros(luminance.shape, dtype=np.int32)
    normalized = np.clip(luminance, 0.0, 255.0) / 255.0
    indices = np.rint(normalized * (ramp_length - 1)).astype(np.int32)
    return np.clip(indices, 0, ramp_length - 1)


def resolve_effective_ramp(style_def: StyleDefinition, config: AsciiConfig) -> str:
    """Select and orient the character ramp.

    Default ramps are ordered dense -> sparse (dark -> bright for light-on-dark rendering
    Wait: on a dark background, bright pixels should use DENSE characters (like '@', '█')
    and dark pixels should use SPARSE characters (like ' ', '.'). So we flip dense-first
    default ramps internally for natural positive-image look unless reverse_ramp is toggled!
    """
    if config.style == AsciiStyle.custom:
        base = validate_custom_ramp(config.custom_ramp or style_def.ramp)
    elif config.custom_ramp:
        base = validate_custom_ramp(config.custom_ramp)
    else:
        base = style_def.ramp

    # Reversed so index 0 (luminance 0 / dark) -> sparse char (' '), last index (bright) -> dense char ('@')
    oriented = base[::-1]
    if config.reverse_ramp:
        oriented = oriented[::-1]
    return oriented


def compute_style_color_grid(
    style_def: StyleDefinition,
    rgb_adjusted: np.ndarray,
    luminance: np.ndarray,
    fg_rgb: Tuple[int, int, int],
    use_source_color: bool,
    grayscale: bool,
    color_intensity: float,
) -> np.ndarray:
    """Compute per-character RGB colors according to the active style."""
    rows, cols = luminance.shape
    norm_lum = np.clip(luminance / 255.0, 0.0, 1.0)

    if grayscale:
        lum_u8 = np.clip(norm_lum * 255.0, 0, 255).astype(np.uint8)
        gray = np.stack([lum_u8, lum_u8, lum_u8], axis=-1)
        # Keep minimum visibility for dark pixels if solid monochrome preferred
        return np.clip(gray.astype(np.float32) * 0.8 + 51.0, 0, 255).astype(np.uint8)

    if use_source_color:
        # Gently lift dark source colors so colored characters stay visible on dark backgrounds
        lifted = rgb_adjusted.astype(np.float32)
        min_lift = 0.28 + 0.72 * norm_lum[..., None]
        out = np.clip(lifted * np.maximum(1.0, color_intensity * 0.85) * min_lift, 0, 255)
        return out.astype(np.uint8)

    mode = style_def.color_mode

    if mode == "matrix":
        # Phosphor green intensity: dark green -> neon green -> pale mint highlight
        r = np.clip((norm_lum ** 2.4) * 195.0 * color_intensity, 0, 255)
        g = np.clip((0.18 + 0.82 * norm_lum) * 255.0 * min(1.3, color_intensity), 0, 255)
        b = np.clip((norm_lum ** 1.8) * 125.0 * color_intensity, 0, 255)
        return np.stack([r, g, b], axis=-1).astype(np.uint8)

    if mode == "cyberpunk":
        # Horizontal gradient: purple (168,85,247) -> magenta (236,72,153) -> cyan (0,217,255)
        xs = np.linspace(0.0, 1.0, max(cols, 2), dtype=np.float32)[:cols]
        ys = np.linspace(0.0, 1.0, max(rows, 2), dtype=np.float32)[:rows]
        t = np.clip(0.75 * xs[None, :] + 0.25 * ys[:, None], 0.0, 1.0)

        p1 = np.array([168.0, 85.0, 247.0], dtype=np.float32)
        p2 = np.array([236.0, 72.0, 153.0], dtype=np.float32)
        p3 = np.array([0.0, 217.0, 255.0], dtype=np.float32)

        left_mix = (t * 2.0)[..., None]
        right_mix = ((t - 0.5) * 2.0)[..., None]
        grad = np.where(
            t[..., None] < 0.5,
            p1 * (1.0 - left_mix) + p2 * left_mix,
            p2 * (1.0 - right_mix) + p3 * right_mix,
        )
        shade = (0.32 + 0.68 * norm_lum)[..., None] * min(1.35, color_intensity)
        return np.clip(grad * shade, 0, 255).astype(np.uint8)

    if mode == "retro":
        # Vintage CRT amber phosphor ramp
        r = np.clip((0.25 + 0.75 * norm_lum) * 255.0 * min(1.25, color_intensity), 0, 255)
        g = np.clip((0.14 + 0.62 * (norm_lum ** 1.15)) * 255.0 * min(1.2, color_intensity), 0, 255)
        b = np.clip((norm_lum ** 3.0) * 90.0 * color_intensity, 0, 255)
        return np.stack([r, g, b], axis=-1).astype(np.uint8)

    if mode == "gradient_cool":
        # Smooth silver -> ice-blue highlight ramp
        fg_arr = np.array(fg_rgb, dtype=np.float32)
        shade = (0.35 + 0.65 * norm_lum)[..., None]
        return np.clip(fg_arr * shade * min(1.2, color_intensity), 0, 255).astype(np.uint8)

    if mode == "binary":
        # Bright cyan '1' vs dimmer slate-teal '0' for immediate readability
        fg_arr = np.array(fg_rgb, dtype=np.float32)
        shade = (0.28 + 0.72 * norm_lum)[..., None]
        return np.clip(fg_arr * shade * min(1.2, color_intensity), 0, 255).astype(np.uint8)

    # Classic / minimal / blocks / custom monochrome
    fg_arr = np.array(fg_rgb, dtype=np.float32)
    return np.broadcast_to(np.clip(fg_arr, 0, 255).astype(np.uint8), (rows, cols, 3)).copy()


def indices_to_ascii_text(char_indices: np.ndarray, ramp: str) -> str:
    """Convert a 2D array of ramp indices to a newline-delimited ASCII string."""
    ramp_chars = np.array(list(ramp))
    char_matrix = ramp_chars[char_indices]
    return "\n".join("".join(row) for row in char_matrix)


def generate_ascii_from_rgb(rgb_image: Image.Image, config: AsciiConfig) -> AsciiResult:
    """Core reusable pipeline: RGB PIL Image -> ASCII matrix + per-cell colors."""
    style_def = get_style_definition(config.style)
    ramp = resolve_effective_ramp(style_def, config)

    fg_rgb = parse_hex_color(config.foreground_color, style_def.foreground)
    bg_rgb = parse_hex_color(config.background_color, style_def.background)
    use_source_color = (
        bool(config.preserve_color)
        if config.preserve_color is not None
        else style_def.uses_source_color
    )
    if config.grayscale:
        use_source_color = False

    orig_w, orig_h = rgb_image.size
    cols, rows = compute_ascii_dimensions(
        orig_w,
        orig_h,
        target_cols=config.width,
        char_aspect_ratio=config.char_aspect_ratio,
        density=config.density,
    )

    resized = rgb_image.resize((cols, rows), resample=Image.Resampling.LANCZOS)
    rgb_arr = np.asarray(resized, dtype=np.uint8)

    luminance_raw = calculate_luminance(rgb_arr)
    luminance = apply_tone_adjustments(
        luminance_raw,
        brightness=config.brightness,
        contrast=config.contrast,
        invert=config.invert,
    )
    rgb_adjusted = adjust_rgb_tone(
        rgb_arr,
        brightness=config.brightness,
        contrast=config.contrast,
        invert=config.invert,
        intensity=config.color_intensity,
    )

    char_indices = map_brightness_to_indices(luminance, len(ramp))
    ascii_text = indices_to_ascii_text(char_indices, ramp)

    color_grid = compute_style_color_grid(
        style_def=style_def,
        rgb_adjusted=rgb_adjusted,
        luminance=luminance,
        fg_rgb=fg_rgb,
        use_source_color=use_source_color,
        grayscale=config.grayscale,
        color_intensity=config.color_intensity,
    )

    return AsciiResult(
        ascii_text=ascii_text,
        char_indices=char_indices,
        luminance=luminance,
        rgb_grid=rgb_adjusted,
        color_grid=color_grid,
        ramp=ramp,
        cols=cols,
        rows=rows,
        foreground_hex=rgb_to_hex(fg_rgb),
        background_hex=rgb_to_hex(bg_rgb),
        bg_rgb=bg_rgb,
        uses_source_color=use_source_color or style_def.color_mode in ("matrix", "cyberpunk", "retro", "gradient_cool", "binary"),
    )


def render_ascii_to_image(
    result: AsciiResult,
    font_size: int = 12,
    letter_spacing: int = 0,
    line_spacing: int = 1,
    padding: int = 12,
) -> Image.Image:
    """Fast vectorized glyph-atlas renderer turning AsciiResult into a crisp RGB PIL Image."""
    atlas, cell_w, cell_h = _build_glyph_atlas(result.ramp, font_size, letter_spacing, line_spacing)
    rows, cols = result.char_indices.shape

    # Gather alpha masks for every cell -> (rows, cols, cell_h, cell_w, 1)
    alpha = atlas[result.char_indices][..., None]
    bg = np.array(result.bg_rgb, dtype=np.float32).reshape(1, 1, 1, 1, 3)
    fg = result.color_grid.astype(np.float32)[:, :, None, None, :]

    blended = bg + (fg - bg) * alpha
    canvas_arr = (
        np.clip(blended, 0.0, 255.0)
        .astype(np.uint8)
        .transpose(0, 2, 1, 3, 4)
        .reshape(rows * cell_h, cols * cell_w, 3)
    )

    inner = Image.fromarray(canvas_arr, mode="RGB")
    if padding <= 0:
        return inner

    out_w = inner.width + padding * 2
    out_h = inner.height + padding * 2
    # Keep even dimensions for video codecs compatibility
    out_w += out_w % 2
    out_h += out_h % 2
    framed = Image.new("RGB", (out_w, out_h), result.bg_rgb)
    framed.paste(inner, (padding, padding))
    return framed


def build_hex_color_matrix(result: AsciiResult, max_cells: int = 24000) -> Optional[list[list[str]]]:
    """Return a compact 2D hex color matrix when frame size is reasonable for browser rendering."""
    if result.rows * result.cols > max_cells:
        return None
    colors = result.color_grid
    return [
        [f"#{int(r):02x}{int(g):02x}{int(b):02x}" for r, g, b in row]
        for row in colors
    ]
