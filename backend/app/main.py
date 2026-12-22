from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api import health_routes, image_routes, video_routes
from app.config import get_settings
from app.jobs.job_manager import get_job_manager
from app.services.video_encoder import get_supported_export_formats, locate_ffmpeg
from app.utils.cleanup import cleanup_expired_dirs

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
)
logger = logging.getLogger("ascii_studio")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    cleanup_expired_dirs(settings.resolved_temp_dir, settings.job_expiry_seconds)
    ffmpeg_exe, ffmpeg_src = locate_ffmpeg()
    if ffmpeg_exe:
        logger.info("FFmpeg available (%s): %s | formats=%s", ffmpeg_src, ffmpeg_exe, get_supported_export_formats())
    else:
        logger.warning("FFmpeg not found! Video conversion endpoints will return 503 until FFmpeg is installed.")
    yield
    get_job_manager().shutdown()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="ASCII Studio API",
        description="Turn Pixels Into Characters — Image & Video to ASCII processing engine.",
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
        expose_headers=["Content-Disposition"],
    )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled error on %s %s: %s", request.method, request.url.path, exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "An internal server error occurred while processing your request."},
        )

    app.include_router(health_routes.router)
    app.include_router(image_routes.router)
    app.include_router(video_routes.router)

    @app.get("/", tags=["root"])
    async def root():
        return {
            "name": "ASCII Studio API",
            "tagline": "Turn Pixels Into Characters.",
            "docs": "/docs",
            "health": "/api/health",
        }

    return app


app = create_app()
