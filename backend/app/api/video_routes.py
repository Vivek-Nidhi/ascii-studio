from __future__ import annotations

import base64
from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse
from pydantic import ValidationError

from app.config import get_settings
from app.jobs.job_manager import get_job_manager
from app.schemas.common_schema import AsciiStyle, VideoExportFormat
from app.schemas.video_schema import (
    JobStatus,
    VideoCancelResponse,
    VideoConversionParams,
    VideoConvertResponse,
    VideoMetadata,
    VideoPreviewResponse,
    VideoStatusResponse,
)
from app.services.frame_extractor import (
    VideoValidationError,
    estimate_sampled_frame_count,
    inspect_video,
)
from app.services.video_encoder import (
    get_supported_export_formats,
    is_ffmpeg_available,
)
from app.utils.cleanup import create_job_dir, generate_safe_id, safe_remove_path
from app.utils.file_validator import save_and_validate_video_upload, validate_custom_ramp

router = APIRouter(prefix="/api/video", tags=["video"])

MEDIA_TYPE_MAP = {
    VideoExportFormat.mp4: "video/mp4",
    VideoExportFormat.webm: "video/webm",
    VideoExportFormat.gif: "image/gif",
}


def _validate_job_id(job_id: str) -> str:
    if not job_id or not job_id.isalnum() or len(job_id) > 64:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid job identifier.",
        )
    return job_id


@router.post("/convert", response_model=VideoConvertResponse)
async def convert_video(
    file: UploadFile = File(...),
    fps: float = Form(10.0),
    width: int = Form(80),
    style: AsciiStyle = Form(AsciiStyle.classic),
    brightness: float = Form(0.0),
    contrast: float = Form(1.0),
    invert: bool = Form(False),
    grayscale: bool = Form(False),
    reverse_ramp: bool = Form(False),
    custom_ramp: Optional[str] = Form(None),
    preserve_color: Optional[bool] = Form(None),
    color_intensity: float = Form(1.0),
    foreground_color: Optional[str] = Form(None),
    background_color: Optional[str] = Form(None),
    font_size: int = Form(11),
    export_format: VideoExportFormat = Form(VideoExportFormat.mp4),
) -> VideoConvertResponse:
    if not is_ffmpeg_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="FFmpeg is not available on this server. Install FFmpeg to enable video conversion.",
        )

    supported_formats = get_supported_export_formats()
    if export_format.value not in supported_formats:
        alt = ", ".join(f.upper() for f in supported_formats) or "none"
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Export format '{export_format.value.upper()}' is not supported by the installed FFmpeg codecs. Supported alternatives: {alt}.",
        )

    cleaned_ramp: Optional[str] = None
    if custom_ramp is not None and custom_ramp != "":
        try:
            cleaned_ramp = validate_custom_ramp(custom_ramp)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    try:
        params = VideoConversionParams(
            fps=fps,
            width=width,
            style=style,
            brightness=brightness,
            contrast=contrast,
            invert=invert,
            grayscale=grayscale,
            reverse_ramp=reverse_ramp,
            custom_ramp=cleaned_ramp,
            preserve_color=preserve_color,
            color_intensity=color_intensity,
            foreground_color=foreground_color or None,
            background_color=background_color or None,
            font_size=font_size,
            export_format=export_format,
        )
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=exc.errors(),
        ) from exc

    settings = get_settings()
    job_id = generate_safe_id()
    job_dir = create_job_dir(job_id)

    try:
        input_path, _ = await save_and_validate_video_upload(file, job_dir)
        video_info = await run_in_threadpool(inspect_video, input_path)
    except HTTPException:
        safe_remove_path(job_dir)
        raise
    except VideoValidationError as exc:
        safe_remove_path(job_dir)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except Exception as exc:
        safe_remove_path(job_dir)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to validate video: {exc}",
        ) from exc

    estimated_frames, effective_fps = estimate_sampled_frame_count(
        video_info,
        target_fps=params.fps,
        max_frames=settings.max_video_frames,
    )

    metadata = VideoMetadata(
        duration_seconds=video_info.duration_seconds,
        original_width=video_info.width,
        original_height=video_info.height,
        original_fps=video_info.fps,
        output_fps=effective_fps,
        estimated_frames=estimated_frames,
        export_format=export_format,
    )

    manager = get_job_manager()
    try:
        manager.submit_job(
            job_id=job_id,
            job_dir=job_dir,
            input_path=input_path,
            video_info=video_info,
            params=params,
            metadata=metadata,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc)) from exc

    return VideoConvertResponse(
        job_id=job_id,
        status=JobStatus.queued,
        metadata=metadata,
    )


@router.get("/status/{job_id}", response_model=VideoStatusResponse)
async def get_video_status(job_id: str) -> VideoStatusResponse:
    safe_id = _validate_job_id(job_id)
    status_data = get_job_manager().get_status(safe_id)
    if not status_data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Video job not found or expired.")
    return status_data


@router.get("/preview/{job_id}", response_model=VideoPreviewResponse)
async def get_video_preview(
    job_id: str,
    frame: int = Query(default=-1, description="Preview frame index (-1 for latest available frame)."),
) -> VideoPreviewResponse:
    safe_id = _validate_job_id(job_id)
    preview = get_job_manager().get_preview_frame_path(safe_id, frame)
    if not preview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No preview frame is available yet for this job.",
        )
    frame_path, resolved_idx, total = preview
    data = frame_path.read_bytes()
    b64 = base64.b64encode(data).decode("ascii")
    return VideoPreviewResponse(
        job_id=safe_id,
        frame_index=resolved_idx,
        total_preview_frames=total,
        image_base64=b64,
    )


@router.get("/download/{job_id}")
async def download_video(
    job_id: str,
    inline: bool = Query(default=False, description="Serve inline for browser <video> playback."),
) -> FileResponse:
    safe_id = _validate_job_id(job_id)
    job = get_job_manager().get_job(safe_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Video job not found or expired.")
    if job.status != JobStatus.completed or not job.output_path or not job.output_path.exists():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Video output is not ready (current status: {job.status.value}).",
        )

    fmt = job.params.export_format
    media_type = MEDIA_TYPE_MAP.get(fmt, "application/octet-stream")
    filename = f"ascii-studio-{job.params.style.value}-{safe_id[:8]}.{fmt.value}"
    disposition = "inline" if inline else "attachment"

    return FileResponse(
        path=str(job.output_path),
        media_type=media_type,
        filename=filename,
        headers={
            "Content-Disposition": f'{disposition}; filename="{filename}"',
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.post("/cancel/{job_id}", response_model=VideoCancelResponse)
async def cancel_video_job(job_id: str) -> VideoCancelResponse:
    safe_id = _validate_job_id(job_id)
    job = get_job_manager().cancel_job(safe_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Video job not found or expired.")
    return VideoCancelResponse(
        job_id=safe_id,
        status=job.status,
        message="Cancellation requested." if job.status == JobStatus.cancelled else f"Job is already {job.status.value}.",
    )
