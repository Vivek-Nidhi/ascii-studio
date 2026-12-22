from __future__ import annotations

from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field

from app.schemas.common_schema import AsciiStyle, VideoExportFormat


class JobStatus(str, Enum):
    queued = "queued"
    processing = "processing"
    encoding = "encoding"
    completed = "completed"
    failed = "failed"
    cancelled = "cancelled"


class VideoMetadata(BaseModel):
    duration_seconds: float
    original_width: int
    original_height: int
    original_fps: float
    output_fps: float
    estimated_frames: int
    output_width: Optional[int] = None
    output_height: Optional[int] = None
    export_format: VideoExportFormat = VideoExportFormat.mp4


class VideoConvertResponse(BaseModel):
    job_id: str
    status: JobStatus
    metadata: VideoMetadata


class VideoStatusResponse(BaseModel):
    job_id: str
    status: JobStatus
    progress: float = Field(ge=0.0, le=100.0)
    frames_processed: int
    total_frames: int
    stage: str
    error: Optional[str] = None
    metadata: Optional[VideoMetadata] = None
    preview_available: bool = False
    preview_frame_count: int = 0
    download_ready: bool = False
    export_format: VideoExportFormat = VideoExportFormat.mp4
    elapsed_seconds: float = 0.0
    file_size_bytes: Optional[int] = None


class VideoCancelResponse(BaseModel):
    job_id: str
    status: JobStatus
    message: str


class VideoPreviewResponse(BaseModel):
    job_id: str
    frame_index: int
    total_preview_frames: int
    image_base64: str
    ascii_text: Optional[str] = None


class VideoConversionParams(BaseModel):
    fps: float = Field(default=10.0, ge=1.0, le=30.0)
    width: int = Field(default=80, ge=20, le=200)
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
    font_size: int = Field(default=11, ge=6, le=24)
    export_format: VideoExportFormat = VideoExportFormat.mp4
