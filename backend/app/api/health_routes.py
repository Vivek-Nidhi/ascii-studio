from __future__ import annotations

import platform
from typing import Optional

import numpy as np
from fastapi import APIRouter
from PIL import __version__ as pillow_version

from app.config import get_settings
from app.schemas.common_schema import HealthResponse, StyleInfo
from app.services.styles import list_style_info
from app.services.video_encoder import (
    detect_supported_codecs,
    get_supported_export_formats,
    locate_ffmpeg,
)

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    settings = get_settings()
    cv_available = False
    cv_version: Optional[str] = None
    try:
        import cv2

        cv_available = True
        cv_version = cv2.__version__
    except ImportError:
        pass

    ffmpeg_exe, ffmpeg_source = locate_ffmpeg()
    codecs = detect_supported_codecs() if ffmpeg_exe else {}
    formats = get_supported_export_formats() if ffmpeg_exe else []

    return HealthResponse(
        status="ok",
        python_version=platform.python_version(),
        opencv_available=cv_available,
        opencv_version=cv_version,
        pillow_version=pillow_version,
        numpy_version=np.__version__,
        ffmpeg_available=ffmpeg_exe is not None,
        ffmpeg_source=ffmpeg_source,
        supported_video_formats=formats,
        supported_codecs=codecs,
        limits={
            "max_image_size_mb": settings.max_image_size_mb,
            "max_video_size_mb": settings.max_video_size_mb,
            "max_video_duration_seconds": settings.max_video_duration_seconds,
            "max_video_frames": settings.max_video_frames,
            "max_ascii_width": settings.max_ascii_width,
            "min_ascii_width": settings.min_ascii_width,
        },
    )


@router.get("/styles", response_model=list[StyleInfo])
async def get_styles() -> list[StyleInfo]:
    return list_style_info()
