from __future__ import annotations

import logging
import shutil
import time
import uuid
from pathlib import Path
from typing import Optional

from app.config import get_settings

logger = logging.getLogger(__name__)


def generate_safe_id() -> str:
    return uuid.uuid4().hex


def ensure_within_directory(base_dir: Path, target_path: Path) -> Path:
    resolved_base = base_dir.resolve()
    resolved_target = target_path.resolve()
    try:
        resolved_target.relative_to(resolved_base)
    except ValueError as exc:
        raise ValueError("Path escapes allowed temporary directory.") from exc
    return resolved_target


def create_job_dir(job_id: str, base_dir: Optional[Path] = None) -> Path:
    if not job_id.isalnum():
        raise ValueError("Invalid job identifier.")
    root = base_dir.resolve() if base_dir else get_settings().resolved_temp_dir
    job_dir = ensure_within_directory(root, root / f"job_{job_id}")
    job_dir.mkdir(parents=True, exist_ok=True)
    return job_dir


def safe_remove_path(path: Path | None) -> None:
    if path is None:
        return
    try:
        if path.is_dir():
            shutil.rmtree(path, ignore_errors=True)
        elif path.exists():
            path.unlink(missing_ok=True)
    except OSError as exc:
        logger.warning("Failed to remove temporary path %s: %s", path, exc)


def cleanup_expired_dirs(base_dir: Path, max_age_seconds: int) -> int:
    removed = 0
    if not base_dir.exists():
        return removed
    now = time.time()
    for entry in base_dir.iterdir():
        if not entry.name.startswith("job_"):
            continue
        try:
            age = now - entry.stat().st_mtime
            if age > max_age_seconds:
                safe_remove_path(entry)
                removed += 1
        except OSError:
            continue
    return removed
