from __future__ import annotations

import logging
import shutil
import subprocess
import threading
from functools import lru_cache
from pathlib import Path
from typing import Dict, Optional, Tuple

from app.schemas.common_schema import VideoExportFormat

logger = logging.getLogger(__name__)


class VideoEncodingError(RuntimeError):
    """Raised when FFmpeg encoding fails or a codec is unavailable."""


@lru_cache(maxsize=1)
def locate_ffmpeg() -> Tuple[Optional[str], Optional[str]]:
    """Return (ffmpeg_executable_path, source_label). Checks system PATH then imageio-ffmpeg."""
    system_bin = shutil.which("ffmpeg")
    if system_bin:
        return system_bin, "system"

    try:
        import imageio_ffmpeg

        bundled_bin = imageio_ffmpeg.get_ffmpeg_exe()
        if bundled_bin and Path(bundled_bin).exists():
            return bundled_bin, "imageio-ffmpeg"
    except Exception as exc:  # pragma: no cover - optional fallback
        logger.debug("imageio-ffmpeg fallback unavailable: %s", exc)

    return None, None


def is_ffmpeg_available() -> bool:
    exe, _ = locate_ffmpeg()
    return exe is not None


@lru_cache(maxsize=1)
def detect_supported_codecs() -> Dict[str, bool]:
    """Inspect FFmpeg's available encoders for MP4 (libx264/mpeg4), WebM (libvpx-vp9/libvpx), and GIF."""
    exe, _ = locate_ffmpeg()
    if not exe:
        return {"libx264": False, "mpeg4": False, "libvpx-vp9": False, "libvpx": False, "gif": False}

    try:
        proc = subprocess.run(
            [exe, "-hide_banner", "-encoders"],
            capture_output=True,
            text=True,
            timeout=15,
            check=False,
        )
        output = proc.stdout or ""
    except (OSError, subprocess.SubprocessError) as exc:
        logger.warning("Failed to query FFmpeg encoders: %s", exc)
        return {"libx264": False, "mpeg4": False, "libvpx-vp9": False, "libvpx": False, "gif": False}

    return {
        "libx264": " libx264 " in output or "\n V....D libx264" in output,
        "mpeg4": " mpeg4 " in output or "\n V....D mpeg4" in output,
        "libvpx-vp9": "libvpx-vp9" in output,
        "libvpx": " libvpx " in output or "\n V....D libvpx " in output,
        "gif": " gif " in output or "\n V....D gif " in output,
    }


def get_supported_export_formats() -> list[str]:
    codecs = detect_supported_codecs()
    formats: list[str] = []
    if codecs.get("libx264") or codecs.get("mpeg4"):
        formats.append("mp4")
    if codecs.get("libvpx-vp9") or codecs.get("libvpx"):
        formats.append("webm")
    if codecs.get("gif"):
        formats.append("gif")
    return formats


def _build_ffmpeg_command(
    ffmpeg_exe: str,
    frames_pattern: Path,
    output_path: Path,
    fps: float,
    export_format: VideoExportFormat,
    codecs: Dict[str, bool],
) -> list[str]:
    base = [
        ffmpeg_exe,
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-framerate",
        f"{fps:.3f}",
        "-start_number",
        "0",
        "-i",
        str(frames_pattern),
    ]

    if export_format == VideoExportFormat.mp4:
        if codecs.get("libx264"):
            return base + [
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "22",
                "-pix_fmt",
                "yuv420p",
                "-movflags",
                "+faststart",
                "-vf",
                "scale=trunc(iw/2)*2:trunc(ih/2)*2",
                str(output_path),
            ]
        if codecs.get("mpeg4"):
            return base + [
                "-c:v",
                "mpeg4",
                "-q:v",
                "5",
                "-pix_fmt",
                "yuv420p",
                "-vf",
                "scale=trunc(iw/2)*2:trunc(ih/2)*2",
                str(output_path),
            ]
        raise VideoEncodingError(
            "MP4 encoding is unavailable (neither libx264 nor mpeg4 encoder found in FFmpeg). "
            "Try exporting as WebM or GIF instead."
        )

    if export_format == VideoExportFormat.webm:
        if codecs.get("libvpx-vp9"):
            return base + [
                "-c:v",
                "libvpx-vp9",
                "-crf",
                "32",
                "-b:v",
                "0",
                "-deadline",
                "realtime",
                "-cpu-used",
                "6",
                "-pix_fmt",
                "yuv420p",
                str(output_path),
            ]
        if codecs.get("libvpx"):
            return base + [
                "-c:v",
                "libvpx",
                "-crf",
                "20",
                "-b:v",
                "1M",
                "-pix_fmt",
                "yuv420p",
                str(output_path),
            ]
        raise VideoEncodingError(
            "WebM encoding is unavailable (libvpx/libvpx-vp9 encoder not found in FFmpeg). "
            "Try exporting as MP4 or GIF instead."
        )

    if export_format == VideoExportFormat.gif:
        if not codecs.get("gif"):
            raise VideoEncodingError("GIF encoding is unavailable in this FFmpeg build. Try MP4 or WebM.")
        return base + [
            "-vf",
            "split[s0][s1];[s0]palettegen=max_colors=64:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3",
            "-loop",
            "0",
            str(output_path),
        ]

    raise VideoEncodingError(f"Unsupported export format: {export_format}")


def encode_frames_to_video(
    frames_dir: Path,
    output_path: Path,
    fps: float,
    export_format: VideoExportFormat,
    cancel_event: Optional[threading.Event] = None,
    timeout_seconds: int = 180,
) -> Path:
    """Invoke FFmpeg via subprocess to assemble rendered ASCII frame PNGs into a video."""
    ffmpeg_exe, _ = locate_ffmpeg()
    if not ffmpeg_exe:
        raise VideoEncodingError(
            "FFmpeg is not available on this server. Install FFmpeg or imageio-ffmpeg to enable video export."
        )

    codecs = detect_supported_codecs()
    frames_pattern = frames_dir / "frame_%05d.png"
    cmd = _build_ffmpeg_command(ffmpeg_exe, frames_pattern, output_path, fps, export_format, codecs)

    proc = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )

    elapsed = 0.0
    poll_interval = 0.25
    while True:
        if cancel_event and cancel_event.is_set():
            proc.terminate()
            try:
                proc.wait(timeout=3)
            except subprocess.TimeoutExpired:
                proc.kill()
            raise VideoEncodingError("Job cancelled during video encoding.")

        ret = proc.poll()
        if ret is not None:
            break

        if elapsed >= timeout_seconds:
            proc.terminate()
            try:
                proc.wait(timeout=3)
            except subprocess.TimeoutExpired:
                proc.kill()
            raise VideoEncodingError(f"FFmpeg encoding timed out after {timeout_seconds} seconds.")

        import time

        time.sleep(poll_interval)
        elapsed += poll_interval

    _, stderr = proc.communicate()
    if proc.returncode != 0:
        raise VideoEncodingError(f"FFmpeg encoding failed (exit {proc.returncode}): {(stderr or '').strip()[:400]}")

    if not output_path.exists() or output_path.stat().st_size == 0:
        raise VideoEncodingError("FFmpeg completed without producing a valid output video file.")

    return output_path
