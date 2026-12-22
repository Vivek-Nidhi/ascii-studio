from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field

from app.schemas.common_schema import AsciiStyle, SocialAspectPreset


class ImageConversionOptions(BaseModel):
    width: int = Field(default=110, ge=20, le=300)
    style: AsciiStyle = AsciiStyle.classic
    brightness: float = Field(default=0.0, ge=-1.0, le=1.0)
    contrast: float = Field(default=1.0, ge=0.2, le=3.0)
    invert: bool = False
    grayscale: bool = False
    reverse_ramp: bool = False
    custom_ramp: Optional[str] = Field(default=None, max_length=128)
    preserve_color: Optional[bool] = None
    color_intensity: float = Field(default=1.0, ge=0.1, le=2.5)
    foreground_color: Optional[str] = None
    background_color: Optional[str] = None
    char_aspect_ratio: float = Field(default=0.52, ge=0.3, le=0.9)
    font_size: int = Field(default=12, ge=6, le=32)
    letter_spacing: int = Field(default=0, ge=0, le=8)
    line_spacing: int = Field(default=1, ge=0, le=12)
    density: float = Field(default=1.0, ge=0.5, le=1.5)
    social_preset: SocialAspectPreset = SocialAspectPreset.original
    include_rendered_image: bool = True
    include_color_html: bool = False


class ImageMetadata(BaseModel):
    original_width: int
    original_height: int
    original_format: str
    ascii_cols: int
    ascii_rows: int
    rendered_width: Optional[int] = None
    rendered_height: Optional[int] = None
    style: str
    character_ramp: str
    processing_ms: float


class ImageConvertResponse(BaseModel):
    ascii_text: str
    rendered_image_base64: Optional[str] = None
    color_matrix_sample: Optional[list[list[str]]] = None
    foreground_color: str
    background_color: str
    uses_source_color: bool
    metadata: ImageMetadata
