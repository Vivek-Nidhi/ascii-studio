from __future__ import annotations

import logging
import threading
from pathlib import Path
from typing import Callable, Optional

from app.config import get_settings
from app.schemas.video_schema import JobStatus, VideoConversionParams, VideoMetadata
from app.services.ascii_engine import (
    AsciiConfig,
    generate_ascii_from_rgb,
    render_ascii_to_image,
)
from app.services.frame_extractor import (
    VideoInfo,
    estimate_sampled_frame_count,
    iter_sampled_frames,
)
from app.services.video_encoder import encode_frames_to_video
from app.utils.cleanup import safe_remove_path

logger = logging.getLogger(__name__)

MAX_PREVIEW_FRAMES = 48

ProgressCallback = Callable[[JobStatus, float, int, int, str, Optional[int]], None]


class JobCancelledError(Exception):
    """Raised internally when a running video job is cancelled."""


def _params_to_ascii_config(params: VideoConversionParams) -> AsciiConfig:
    return AsciiConfig(
        width=params.width,
        style=params.style,
        brightness=params.brightness,
        contrast=params.contrast,
        invert=params.invert,
        grayscale=params.grayscale,
        reverse_ramp=params.reverse_ramp,
        custom_ramp=params.custom_ramp,
        preserve_color=params.preserve_color,
        color_intensity=params.color_intensity,
        foreground_color=params.foreground_color,
        background_color=params.background_color,
        font_size=params.font_size,
        letter_spacing=0,
        line_spacing=1,
        density=1.0,
    )


def run_video_conversion_pipeline(
    input_path: Path,
    job_dir: Path,
    video_info: VideoInfo,
    params: VideoConversionParams,
    cancel_event: threading.Event,
    on_progress: ProgressCallback,
) -> tuple[Path, VideoMetadata, int]:
    """Process a video frame-by-frame into genuine ASCII frames and encode with FFmpeg.

    Returns (output_video_path, updated_metadata, preview_frame_count).
    """
    settings = get_settings()
    frames_dir = job_dir / "frames"
    preview_dir = job_dir / "previews"
    frames_dir.mkdir(parents=True, exist_ok=True)
    preview_dir.mkdir(parents=True, exist_ok=True)

    target_frames, effective_fps = estimate_sampled_frame_count(
        video_info,
        target_fps=params.fps,
        max_frames=settings.max_video_frames,
    )
    ascii_config = _params_to_ascii_config(params)

    preview_stride = max(1, target_frames // MAX_PREVIEW_FRAMES)
    preview_count = 0
    processed_count = 0
    output_w: Optional[int] = None
    output_h: Optional[int] = None

    on_progress(
        JobStatus.processing,
        2.0,
        0,
        target_frames,
        "Extracting and converting frames to ASCII...",
        0,
    )

    try:
        for frame_idx, rgb_frame in iter_sampled_frames(
            input_path,
            source_fps=video_info.fps,
            target_fps=effective_fps,
            max_frames=settings.max_video_frames,
        ):
            if cancel_event.is_set():
                raise JobCancelledError("Video conversion cancelled by user.")

            ascii_result = generate_ascii_from_rgb(rgb_frame, ascii_config)
            rendered = render_ascii_to_image(
                ascii_result,
                font_size=params.font_size,
                letter_spacing=0,
                line_spacing=1,
                padding=10,
            )

            if output_w is None or output_h is None:
                output_w, output_h = rendered.size
            elif rendered.size != (output_w, output_h):
                rendered = rendered.resize((output_w, output_h))

            frame_path = frames_dir / f"frame_{frame_idx:05d}.png"
            rendered.save(frame_path, format="PNG", compress_level=1)

            # Save bounded preview thumbnails for live scrubbing while processing
            if frame_idx % preview_stride == 0 and preview_count < MAX_PREVIEW_FRAMES:
                preview_img = rendered.copy()
                preview_img.thumbnail((640, 480))
                preview_img.save(preview_dir / f"preview_{preview_count:04d}.jpg", format="JPEG", quality=72)
                preview_count += 1

            processed_count += 1
            pct = min(82.0, 2.0 + (processed_count / max(1, target_frames)) * 80.0)
            on_progress(
                JobStatus.processing,
                round(pct, 1),
                processed_count,
                max(processed_count, target_frames),
                f"Converting frame {processed_count}/{max(processed_count, target_frames)}...",
                preview_count,
            )

        if processed_count == 0:
            raise RuntimeError("No frames could be extracted from the uploaded video.")

        if cancel_event.is_set():
            raise JobCancelledError("Video conversion cancelled by user.")

        # Recompute exact FPS matching actual extracted count & source duration so pacing stays faithful
        if video_info.duration_seconds > 0.1 and processed_count > 1:
            encode_fps = max(1.0, min(30.0, processed_count / video_info.duration_seconds))
        else:
            encode_fps = effective_fps

        output_ext = params.export_format.value
        output_path = job_dir / f"ascii_output.{output_ext}"

        on_progress(
            JobStatus.encoding,
            86.0,
            processed_count,
            processed_count,
            f"Encoding {output_ext.upper()} video with FFmpeg...",
            preview_count,
        )

        encode_frames_to_video(
            frames_dir=frames_dir,
            output_path=output_path,
            fps=encode_fps,
            export_format=params.export_format,
            cancel_event=cancel_event,
        )

        updated_meta = VideoMetadata(
            duration_seconds=video_info.duration_seconds,
            original_width=video_info.width,
            original_height=video_info.height,
            original_fps=video_info.fps,
            output_fps=round(encode_fps, 2),
            estimated_frames=processed_count,
            output_width=output_w,
            output_height=output_h,
            export_format=params.export_format,
        )

        return output_path, updated_meta, preview_count
    finally:
        # Always remove raw frame PNGs immediately to minimize disk footprint
        safe_remove_path(frames_dir)
        # Keep input deleted after completion/failure/cancellation too
        safe_remove_path(input_path)
