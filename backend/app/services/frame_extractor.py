from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Iterator, Tuple

import cv2
import numpy as np
from PIL import Image

from app.config import get_settings

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class VideoInfo:
    width: int
    height: int
    fps: float
    frame_count: int
    duration_seconds: float


class VideoValidationError(ValueError):
    """Raised when a video cannot be decoded or violates resource limits."""


def inspect_video(video_path: Path) -> VideoInfo:
    """Open video with OpenCV VideoCapture and verify readability and limits."""
    settings = get_settings()
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise VideoValidationError("Unable to open video file. The format or codec may be unsupported.")

    try:
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)
        fps = float(cap.get(cv2.CAP_PROP_FPS) or 0.0)
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)

        # Read first frame to verify actual decoding support
        ok, frame = cap.read()
        if not ok or frame is None or frame.size == 0:
            raise VideoValidationError("Video file contains no readable frames or uses an unsupported codec.")

        if width <= 0 or height <= 0:
            height, width = frame.shape[:2]

        if not np.isfinite(fps) or fps <= 0.1 or fps > 240.0:
            fps = 24.0

        # Some WebM containers report frame_count <= 0; scan quickly to estimate up to limit
        if frame_count <= 0:
            count = 1
            max_scan = int(settings.max_video_duration_seconds * fps) + 60
            while count < max_scan:
                grabbed = cap.grab()
                if not grabbed:
                    break
                count += 1
            frame_count = count

        duration_seconds = frame_count / fps if fps > 0 else 0.0
    finally:
        cap.release()

    if duration_seconds <= 0.0:
        raise VideoValidationError("Could not determine a valid video duration.")
    if duration_seconds > settings.max_video_duration_seconds:
        raise VideoValidationError(
            f"Video duration ({duration_seconds:.1f}s) exceeds maximum allowed "
            f"({settings.max_video_duration_seconds:.0f}s). Please trim the clip and try again."
        )

    return VideoInfo(
        width=width,
        height=height,
        fps=round(fps, 3),
        frame_count=frame_count,
        duration_seconds=round(duration_seconds, 3),
    )


def estimate_sampled_frame_count(info: VideoInfo, target_fps: float, max_frames: int) -> Tuple[int, float]:
    """Compute bounded frame count and effective output FPS matching original duration."""
    effective_fps = max(1.0, min(float(target_fps), info.fps if info.fps > 1.0 else 30.0))
    estimated = max(1, int(round(info.duration_seconds * effective_fps)))
    if estimated > max_frames:
        effective_fps = max(1.0, max_frames / max(info.duration_seconds, 0.1))
        estimated = max_frames
    return estimated, round(effective_fps, 2)


def iter_sampled_frames(
    video_path: Path,
    source_fps: float,
    target_fps: float,
    max_frames: int,
) -> Iterator[Tuple[int, Image.Image]]:
    """Yield RGB PIL frames sampled sequentially at target_fps without loading the whole video."""
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise VideoValidationError("Failed to reopen video for frame extraction.")

    try:
        step = max(1.0, source_fps / max(0.5, target_fps))
        next_target = 0.0
        src_index = 0
        yielded = 0

        while yielded < max_frames:
            if src_index < int(round(next_target)):
                if not cap.grab():
                    break
                src_index += 1
                continue

            ok, bgr_frame = cap.read()
            if not ok or bgr_frame is None:
                break

            rgb_frame = cv2.cvtColor(bgr_frame, cv2.COLOR_BGR2RGB)
            yield yielded, Image.fromarray(rgb_frame, mode="RGB")
            yielded += 1
            next_target += step
            src_index += 1
    finally:
        cap.release()
