from __future__ import annotations

from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class AsciiStyle(str, Enum):
    classic = "classic"
    colored = "colored"
    matrix = "matrix"
    cyberpunk = "cyberpunk"
    gradient = "gradient"
    minimal = "minimal"
    blocks = "blocks"
    binary = "binary"
    retro = "retro"
    custom = "custom"


class SocialAspectPreset(str, Enum):
    original = "original"
    square = "square"
    portrait = "portrait"
    landscape = "landscape"


class VideoExportFormat(str, Enum):
    mp4 = "mp4"
    webm = "webm"
    gif = "gif"


class ImageExportFormat(str, Enum):
    png = "png"
    txt = "txt"


class ErrorResponse(BaseModel):
    detail: str
    code: Optional[str] = None


class StyleInfo(BaseModel):
    id: AsciiStyle
    name: str
    description: str
    default_ramp: str
    default_fg: str
    default_bg: str
    uses_source_color: bool
    accent_color: str


class HealthResponse(BaseModel):
    status: str
    python_version: str
    opencv_available: bool
    opencv_version: Optional[str] = None
    pillow_version: Optional[str] = None
    numpy_version: Optional[str] = None
    ffmpeg_available: bool
    ffmpeg_source: Optional[str] = None
    supported_video_formats: list[str] = Field(default_factory=list)
    supported_codecs: dict[str, bool] = Field(default_factory=dict)
    limits: dict[str, int | float] = Field(default_factory=dict)
