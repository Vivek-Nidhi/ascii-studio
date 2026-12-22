from __future__ import annotations

import io
from typing import Tuple

from app.schemas.common_schema import ImageExportFormat
from app.schemas.image_schema import ImageConversionOptions
from app.services.image_processor import process_image_bytes


def export_image_artifact(
    image_bytes: bytes,
    original_format: str,
    options: ImageConversionOptions,
    export_format: ImageExportFormat,
    base_filename: str = "ascii-studio",
) -> Tuple[bytes, str, str]:
    """Generate downloadable PNG or TXT bytes along with MIME type and safe filename."""
    safe_base = "".join(ch for ch in base_filename if ch.isalnum() or ch in ("-", "_"))[:48] or "ascii-studio"

    if export_format == ImageExportFormat.txt:
        opts = options.model_copy(update={"include_rendered_image": False})
        result, _, _ = process_image_bytes(image_bytes, original_format, opts)
        payload = result.ascii_text.encode("utf-8")
        return payload, "text/plain; charset=utf-8", f"{safe_base}-{options.style.value}.txt"

    opts = options.model_copy(update={"include_rendered_image": True})
    _, rendered_img, _ = process_image_bytes(image_bytes, original_format, opts)
    if rendered_img is None:
        raise RuntimeError("Rendered PNG image could not be generated.")
    buf = io.BytesIO()
    rendered_img.save(buf, format="PNG", optimize=True)
    suffix = f"-{options.social_preset.value}" if options.social_preset.value != "original" else ""
    return buf.getvalue(), "image/png", f"{safe_base}-{options.style.value}{suffix}.png"
