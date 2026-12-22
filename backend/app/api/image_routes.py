from __future__ import annotations

from pathlib import Path
from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import Response
from pydantic import ValidationError

from app.schemas.common_schema import AsciiStyle, ImageExportFormat, SocialAspectPreset
from app.schemas.image_schema import ImageConversionOptions, ImageConvertResponse
from app.services.export_service import export_image_artifact
from app.services.image_processor import convert_image_to_response
from app.utils.file_validator import read_and_validate_image, validate_custom_ramp

router = APIRouter(prefix="/api/image", tags=["image"])


def _build_image_options(
    width: int,
    style: AsciiStyle,
    brightness: float,
    contrast: float,
    invert: bool,
    grayscale: bool,
    reverse_ramp: bool,
    custom_ramp: Optional[str],
    preserve_color: Optional[bool],
    color_intensity: float,
    foreground_color: Optional[str],
    background_color: Optional[str],
    char_aspect_ratio: float,
    font_size: int,
    letter_spacing: int,
    line_spacing: int,
    density: float,
    social_preset: SocialAspectPreset,
    include_rendered_image: bool,
    include_color_html: bool,
) -> ImageConversionOptions:
    if custom_ramp is not None and custom_ramp != "":
        try:
            custom_ramp = validate_custom_ramp(custom_ramp)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(exc),
            ) from exc
    elif style == AsciiStyle.custom:
        custom_ramp = None
    else:
        custom_ramp = None

    try:
        return ImageConversionOptions(
            width=width,
            style=style,
            brightness=brightness,
            contrast=contrast,
            invert=invert,
            grayscale=grayscale,
            reverse_ramp=reverse_ramp,
            custom_ramp=custom_ramp,
            preserve_color=preserve_color,
            color_intensity=color_intensity,
            foreground_color=foreground_color or None,
            background_color=background_color or None,
            char_aspect_ratio=char_aspect_ratio,
            font_size=font_size,
            letter_spacing=letter_spacing,
            line_spacing=line_spacing,
            density=density,
            social_preset=social_preset,
            include_rendered_image=include_rendered_image,
            include_color_html=include_color_html,
        )
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=exc.errors(),
        ) from exc


@router.post("/convert", response_model=ImageConvertResponse)
async def convert_image(
    file: UploadFile = File(...),
    width: int = Form(110),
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
    char_aspect_ratio: float = Form(0.52),
    font_size: int = Form(12),
    letter_spacing: int = Form(0),
    line_spacing: int = Form(1),
    density: float = Form(1.0),
    social_preset: SocialAspectPreset = Form(SocialAspectPreset.original),
    include_rendered_image: bool = Form(True),
    include_color_html: bool = Form(False),
) -> ImageConvertResponse:
    options = _build_image_options(
        width=width,
        style=style,
        brightness=brightness,
        contrast=contrast,
        invert=invert,
        grayscale=grayscale,
        reverse_ramp=reverse_ramp,
        custom_ramp=custom_ramp,
        preserve_color=preserve_color,
        color_intensity=color_intensity,
        foreground_color=foreground_color,
        background_color=background_color,
        char_aspect_ratio=char_aspect_ratio,
        font_size=font_size,
        letter_spacing=letter_spacing,
        line_spacing=line_spacing,
        density=density,
        social_preset=social_preset,
        include_rendered_image=include_rendered_image,
        include_color_html=include_color_html,
    )

    image_bytes, detected_fmt, orig_w, orig_h = await read_and_validate_image(file)

    try:
        return await run_in_threadpool(
            convert_image_to_response,
            image_bytes,
            detected_fmt,
            orig_w,
            orig_h,
            options,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/export")
async def export_image(
    file: UploadFile = File(...),
    export_format: ImageExportFormat = Form(ImageExportFormat.png),
    width: int = Form(110),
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
    char_aspect_ratio: float = Form(0.52),
    font_size: int = Form(12),
    letter_spacing: int = Form(0),
    line_spacing: int = Form(1),
    density: float = Form(1.0),
    social_preset: SocialAspectPreset = Form(SocialAspectPreset.original),
) -> Response:
    options = _build_image_options(
        width=width,
        style=style,
        brightness=brightness,
        contrast=contrast,
        invert=invert,
        grayscale=grayscale,
        reverse_ramp=reverse_ramp,
        custom_ramp=custom_ramp,
        preserve_color=preserve_color,
        color_intensity=color_intensity,
        foreground_color=foreground_color,
        background_color=background_color,
        char_aspect_ratio=char_aspect_ratio,
        font_size=font_size,
        letter_spacing=letter_spacing,
        line_spacing=line_spacing,
        density=density,
        social_preset=social_preset,
        include_rendered_image=True,
        include_color_html=False,
    )

    image_bytes, detected_fmt, _, _ = await read_and_validate_image(file)
    base_name = Path(file.filename or "ascii-studio").stem or "ascii-studio"

    try:
        payload, media_type, out_filename = await run_in_threadpool(
            export_image_artifact,
            image_bytes,
            detected_fmt,
            options,
            export_format,
            base_name,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    return Response(
        content=payload,
        media_type=media_type,
        headers={
            "Content-Disposition": f'attachment; filename="{out_filename}"',
            "X-Content-Type-Options": "nosniff",
        },
    )
