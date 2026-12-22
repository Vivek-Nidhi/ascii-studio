from __future__ import annotations

import io
from pathlib import Path
from typing import Tuple

from fastapi import HTTPException, UploadFile, status
from PIL import Image, UnidentifiedImageError

from app.config import get_settings

ALLOWED_IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
ALLOWED_IMAGE_MIME_TYPES = {
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
}

ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".mov", ".avi", ".webm"}
ALLOWED_VIDEO_MIME_TYPES = {
    "video/mp4",
    "video/quicktime",
    "video/x-msvideo",
    "video/avi",
    "video/msvideo",
    "video/webm",
    "application/octet-stream",  # Some browsers send generic type; verified by magic bytes + OpenCV
}


def _has_image_magic_bytes(data: bytes) -> str | None:
    if len(data) < 12:
        return None
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "PNG"
    if data[:3] == b"\xff\xd8\xff":
        return "JPEG"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "WEBP"
    return None


def _has_video_magic_bytes(data: bytes) -> bool:
    if len(data) < 12:
        return False
    # MP4 / MOV: 'ftyp' box at offset 4
    if data[4:8] in (b"ftyp", b"moov", b"wide", b"mdat", b"free"):
        return True
    # AVI: 'RIFF....AVI '
    if data[:4] == b"RIFF" and data[8:12] == b"AVI ":
        return True
    # WebM / Matroska: EBML header
    if data[:4] == b"\x1a\x45\xdf\xa3":
        return True
    return False


async def read_and_validate_image(upload: UploadFile) -> Tuple[bytes, str, int, int]:
    """Validate uploaded image size, extension, MIME, magic bytes, and Pillow integrity."""
    settings = get_settings()
    filename = Path(upload.filename or "upload").name
    ext = Path(filename).suffix.lower()

    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image extension '{ext or 'none'}'. Supported formats: PNG, JPG, JPEG, WEBP.",
        )

    content_type = (upload.content_type or "").split(";")[0].strip().lower()
    if content_type and content_type not in ALLOWED_IMAGE_MIME_TYPES and content_type != "application/octet-stream":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image MIME type '{content_type}'. Supported formats: PNG, JPG, JPEG, WEBP.",
        )

    # Read bounded bytes (+1 to detect overflow)
    data = await upload.read(settings.max_image_size_bytes + 1)
    if not data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )
    if len(data) > settings.max_image_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image exceeds maximum size limit of {settings.max_image_size_mb} MB.",
        )

    magic_fmt = _has_image_magic_bytes(data)
    if magic_fmt is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match a valid PNG, JPEG, or WEBP image.",
        )

    try:
        with Image.open(io.BytesIO(data)) as img:
            img.verify()
        with Image.open(io.BytesIO(data)) as img:
            width, height = img.size
            detected_fmt = (img.format or magic_fmt).upper()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid or corrupted image file: {exc}",
        ) from exc

    if width <= 0 or height <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image has invalid zero dimensions.",
        )
    if width > settings.max_image_dimension or height > settings.max_image_dimension:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Image dimensions ({width}x{height}) exceed maximum allowed ({settings.max_image_dimension}px).",
        )

    return data, detected_fmt, width, height


async def save_and_validate_video_upload(upload: UploadFile, destination: Path) -> Tuple[Path, str]:
    """Stream video upload to destination while enforcing extension, MIME, size, and signature checks."""
    settings = get_settings()
    filename = Path(upload.filename or "video.mp4").name
    ext = Path(filename).suffix.lower()

    if ext not in ALLOWED_VIDEO_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported video extension '{ext or 'none'}'. Supported formats: MP4, MOV, AVI, WEBM.",
        )

    content_type = (upload.content_type or "").split(";")[0].strip().lower()
    if content_type and content_type not in ALLOWED_VIDEO_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported video MIME type '{content_type}'. Supported formats: MP4, MOV, AVI, WEBM.",
        )

    safe_target = destination / f"input{ext}"
    total_bytes = 0
    header_bytes = b""
    chunk_size = 1024 * 1024  # 1 MB

    try:
        with safe_target.open("wb") as out:
            while True:
                chunk = await upload.read(chunk_size)
                if not chunk:
                    break
                if len(header_bytes) < 64:
                    header_bytes += chunk[: 64 - len(header_bytes)]
                total_bytes += len(chunk)
                if total_bytes > settings.max_video_size_bytes:
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f"Video exceeds maximum size limit of {settings.max_video_size_mb} MB.",
                    )
                out.write(chunk)
    except HTTPException:
        safe_target.unlink(missing_ok=True)
        raise
    except OSError as exc:
        safe_target.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to store uploaded video: {exc}",
        ) from exc

    if total_bytes == 0:
        safe_target.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded video file is empty.",
        )

    if not _has_video_magic_bytes(header_bytes):
        safe_target.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match a valid MP4, MOV, AVI, or WEBM container.",
        )

    return safe_target, ext


def validate_custom_ramp(ramp: str | None) -> str:
    """Validate and sanitize a user-provided character ramp."""
    if ramp is None:
        raise ValueError("Custom character ramp is required for custom style.")
    # Reject control characters (allow printable ASCII + Unicode symbols + space)
    cleaned = "".join(ch for ch in ramp if ch >= " " and ch != "\x7f")
    if len(cleaned) < 2:
        raise ValueError("Custom character ramp must contain at least 2 printable characters.")
    if len(cleaned) > 128:
        raise ValueError("Custom character ramp must be 128 characters or fewer.")
    return cleaned
