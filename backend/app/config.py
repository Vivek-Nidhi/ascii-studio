from __future__ import annotations

import os
import tempfile
from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = False

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    max_image_size_mb: int = 15
    max_video_size_mb: int = 100
    max_video_duration_seconds: float = 60.0
    max_video_frames: int = 360
    max_image_dimension: int = 8000
    min_ascii_width: int = 20
    max_ascii_width: int = 300
    max_concurrent_video_jobs: int = 2
    max_total_stored_jobs: int = 20
    job_expiry_seconds: int = 1800
    temp_dir: str = ""

    @property
    def cors_origin_list(self) -> List[str]:
        origins = [o.strip() for o in self.cors_origins.split(",") if o.strip()]
        return origins or ["http://localhost:5173"]

    @property
    def max_image_size_bytes(self) -> int:
        return self.max_image_size_mb * 1024 * 1024

    @property
    def max_video_size_bytes(self) -> int:
        return self.max_video_size_mb * 1024 * 1024

    @property
    def resolved_temp_dir(self) -> Path:
        base = Path(self.temp_dir) if self.temp_dir else Path(tempfile.gettempdir()) / "ascii_studio"
        base.mkdir(parents=True, exist_ok=True)
        return base.resolve()


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
