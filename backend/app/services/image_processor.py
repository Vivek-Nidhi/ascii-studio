from __future__ import annotations

import base64
import io
import time
from typing import Tuple

from PIL import Image

from app.schemas.image_schema import (
    ImageConversionOptions,
    ImageConvertResponse,
    ImageMetadata,
)
from app.services.ascii_engine import (
    AsciiConfig,
    AsciiResult,
    build_hex_color_matrix,
    generate_ascii_from_rgb,
    render_ascii_to_image,
)
from app.services.styles import get_style_definition
from app.utils.image_utils import (
    composite_on_background,
    frame_for_social_preset,
    parse_hex_color,
)


def _options_to_config(options: ImageConversionOptions) -> AsciiConfig:
    return AsciiConfig(
        width=options.width,
        style=options.style,
        brightness=options.brightness,
        contrast=options.contrast,
        invert=options.invert,
        grayscale=options.grayscale,
        reverse_ramp=options.reverse_ramp,
        custom_ramp=options.custom_ramp,
        preserve_color=options.preserve_color,
        color_intensity=options.color_intensity,
        foreground_color=options.foreground_color,
        background_color=options.background_color,
        char_aspect_ratio=options.char_aspect_ratio,
        font_size=options.font_size,
        letter_spacing=options.letter_spacing,
        line_spacing=options.line_spacing,
        density=options.density,
    )


def process_image_bytes(
    image_bytes: bytes,
    original_format: str,
    options: ImageConversionOptions,
) -> Tuple[AsciiResult, Image.Image | None, float]:
    """Run full image-to-ASCII conversion pipeline and optional PNG rendering."""
    start = time.perf_counter()
    style_def = get_style_definition(options.style)
    bg_rgb = parse_hex_color(options.background_color, style_def.background)

    with Image.open(io.BytesIO(image_bytes)) as raw_img:
        rgb_img = composite_on_background(raw_img, bg_rgb)

    config = _options_to_config(options)
    result = generate_ascii_from_rgb(rgb_img, config)

    rendered_img: Image.Image | None = None
    if options.include_rendered_image:
        rendered_img = render_ascii_to_image(
            result,
            font_size=options.font_size,
            letter_spacing=options.letter_spacing,
            line_spacing=options.line_spacing,
            padding=16,
        )
        if options.social_preset.value != "original":
            rendered_img = frame_for_social_preset(
                rendered_img,
                options.social_preset.value,
                result.bg_rgb,
            )

    elapsed_ms = (time.perf_counter() - start) * 1000.0
    return result, rendered_img, elapsed_ms


def convert_image_to_response(
    image_bytes: bytes,
    original_format: str,
    original_width: int,
    original_height: int,
    options: ImageConversionOptions,
) -> ImageConvertResponse:
    result, rendered_img, elapsed_ms = process_image_bytes(
        image_bytes, original_format, options
    )

    rendered_b64: str | None = None
    rendered_w: int | None = None
    rendered_h: int | None = None
    if rendered_img is not None:
        rendered_w, rendered_h = rendered_img.size
        buf = io.BytesIO()
        rendered_img.save(buf, format="PNG", optimize=False)
        rendered_b64 = base64.b64encode(buf.getvalue()).decode("ascii")

    color_matrix = build_hex_color_matrix(result) if options.include_color_html else None

    return ImageConvertResponse(
        ascii_text=result.ascii_text,
        rendered_image_base64=rendered_b64,
        color_matrix_sample=color_matrix,
        foreground_color=result.foreground_hex,
        background_color=result.background_hex,
        uses_source_color=result.uses_source_color,
        metadata=ImageMetadata(
            original_width=original_width,
            original_height=original_height,
            original_format=original_format,
            ascii_cols=result.cols,
            ascii_rows=result.rows,
            rendered_width=rendered_w,
            rendered_height=rendered_h,
            style=options.style.value,
            character_ramp=result.ramp,
            processing_ms=round(elapsed_ms, 2),
        ),
    )
