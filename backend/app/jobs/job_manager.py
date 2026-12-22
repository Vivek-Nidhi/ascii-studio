from __future__ import annotations

import logging
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, Optional

from app.config import get_settings
from app.schemas.common_schema import VideoExportFormat
from app.schemas.video_schema import (
    JobStatus,
    VideoConversionParams,
    VideoMetadata,
    VideoStatusResponse,
)
from app.services.frame_extractor import VideoInfo
from app.services.video_processor import JobCancelledError, run_video_conversion_pipeline
from app.utils.cleanup import cleanup_expired_dirs, safe_remove_path

logger = logging.getLogger(__name__)


@dataclass
class VideoJob:
    job_id: str
    job_dir: Path
    input_path: Path
    params: VideoConversionParams
    metadata: VideoMetadata
    status: JobStatus = JobStatus.queued
    progress: float = 0.0
    frames_processed: int = 0
    total_frames: int = 0
    stage: str = "Queued for processing..."
    error: Optional[str] = None
    output_path: Optional[Path] = None
    preview_frame_count: int = 0
    created_at: float = field(default_factory=time.time)
    updated_at: float = field(default_factory=time.time)
    completed_at: Optional[float] = None
    cancel_event: threading.Event = field(default_factory=threading.Event)


class JobManager:
    """Bounded in-process background job manager with concurrency limits, cancellation, and cleanup."""

    def __init__(self) -> None:
        settings = get_settings()
        self._lock = threading.Lock()
        self._jobs: Dict[str, VideoJob] = {}
        self._executor = ThreadPoolExecutor(
            max_workers=max(1, settings.max_concurrent_video_jobs),
            thread_name_prefix="ascii-video",
        )
        self._expiry_seconds = settings.job_expiry_seconds
        self._max_stored_jobs = settings.max_total_stored_jobs

    def _prune_locked(self) -> None:
        now = time.time()
        expired_ids = [
            jid
            for jid, job in self._jobs.items()
            if (now - job.updated_at) > self._expiry_seconds
            and job.status in (JobStatus.completed, JobStatus.failed, JobStatus.cancelled)
        ]
        for jid in expired_ids:
            job = self._jobs.pop(jid)
            safe_remove_path(job.job_dir)

        # Enforce upper cap on stored finished jobs
        if len(self._jobs) > self._max_stored_jobs:
            finished = sorted(
                (j for j in self._jobs.values() if j.status in (JobStatus.completed, JobStatus.failed, JobStatus.cancelled)),
                key=lambda j: j.updated_at,
            )
            while len(self._jobs) > self._max_stored_jobs and finished:
                oldest = finished.pop(0)
                self._jobs.pop(oldest.job_id, None)
                safe_remove_path(oldest.job_dir)

    def submit_job(
        self,
        job_id: str,
        job_dir: Path,
        input_path: Path,
        video_info: VideoInfo,
        params: VideoConversionParams,
        metadata: VideoMetadata,
    ) -> VideoJob:
        settings = get_settings()
        with self._lock:
            self._prune_locked()
            cleanup_expired_dirs(settings.resolved_temp_dir, self._expiry_seconds)

            active_count = sum(
                1 for j in self._jobs.values() if j.status in (JobStatus.queued, JobStatus.processing, JobStatus.encoding)
            )
            if active_count >= max(2, settings.max_concurrent_video_jobs * 2):
                safe_remove_path(job_dir)
                raise RuntimeError("Server is busy processing other video jobs. Please try again in a moment.")

            job = VideoJob(
                job_id=job_id,
                job_dir=job_dir,
                input_path=input_path,
                params=params,
                metadata=metadata,
                total_frames=metadata.estimated_frames,
            )
            self._jobs[job_id] = job

        self._executor.submit(self._run_job, job, video_info)
        return job

    def _run_job(self, job: VideoJob, video_info: VideoInfo) -> None:
        def on_progress(
            status: JobStatus,
            progress: float,
            frames_processed: int,
            total_frames: int,
            stage: str,
            preview_count: Optional[int],
        ) -> None:
            with self._lock:
                if job.cancel_event.is_set():
                    return
                job.status = status
                job.progress = progress
                job.frames_processed = frames_processed
                job.total_frames = total_frames
                job.stage = stage
                if preview_count is not None:
                    job.preview_frame_count = preview_count
                job.updated_at = time.time()

        try:
            output_path, updated_meta, preview_count = run_video_conversion_pipeline(
                input_path=job.input_path,
                job_dir=job.job_dir,
                video_info=video_info,
                params=job.params,
                cancel_event=job.cancel_event,
                on_progress=on_progress,
            )
            with self._lock:
                if job.cancel_event.is_set():
                    job.status = JobStatus.cancelled
                    job.stage = "Cancelled by user."
                    safe_remove_path(job.job_dir)
                else:
                    job.output_path = output_path
                    job.metadata = updated_meta
                    job.preview_frame_count = preview_count
                    job.frames_processed = updated_meta.estimated_frames
                    job.total_frames = updated_meta.estimated_frames
                    job.progress = 100.0
                    job.status = JobStatus.completed
                    job.stage = "Conversion complete."
                    job.completed_at = time.time()
                job.updated_at = time.time()
        except JobCancelledError:
            with self._lock:
                job.status = JobStatus.cancelled
                job.stage = "Conversion cancelled."
                job.updated_at = time.time()
            safe_remove_path(job.job_dir)
        except Exception as exc:
            logger.exception("Video job %s failed: %s", job.job_id, exc)
            with self._lock:
                if job.cancel_event.is_set():
                    job.status = JobStatus.cancelled
                    job.stage = "Conversion cancelled."
                else:
                    job.status = JobStatus.failed
                    job.error = str(exc)
                    job.stage = "Conversion failed."
                job.updated_at = time.time()
            safe_remove_path(job.job_dir)

    def get_job(self, job_id: str) -> Optional[VideoJob]:
        with self._lock:
            self._prune_locked()
            return self._jobs.get(job_id)

    def get_status(self, job_id: str) -> Optional[VideoStatusResponse]:
        with self._lock:
            self._prune_locked()
            job = self._jobs.get(job_id)
            if not job:
                return None

            elapsed = (job.completed_at or time.time()) - job.created_at
            file_size: Optional[int] = None
            download_ready = False
            if job.status == JobStatus.completed and job.output_path and job.output_path.exists():
                download_ready = True
                try:
                    file_size = job.output_path.stat().st_size
                except OSError:
                    file_size = None

            return VideoStatusResponse(
                job_id=job.job_id,
                status=job.status,
                progress=job.progress,
                frames_processed=job.frames_processed,
                total_frames=job.total_frames,
                stage=job.stage,
                error=job.error,
                metadata=job.metadata,
                preview_available=job.preview_frame_count > 0 and (job.job_dir / "previews").exists(),
                preview_frame_count=job.preview_frame_count,
                download_ready=download_ready,
                export_format=VideoExportFormat(job.params.export_format),
                elapsed_seconds=round(max(0.0, elapsed), 1),
                file_size_bytes=file_size,
            )

    def cancel_job(self, job_id: str) -> Optional[VideoJob]:
        with self._lock:
            job = self._jobs.get(job_id)
            if not job:
                return None
            if job.status in (JobStatus.queued, JobStatus.processing, JobStatus.encoding):
                job.cancel_event.set()
                job.status = JobStatus.cancelled
                job.stage = "Cancellation requested..."
                job.updated_at = time.time()
            return job

    def get_preview_frame_path(self, job_id: str, frame_index: int = -1) -> Optional[tuple[Path, int, int]]:
        with self._lock:
            job = self._jobs.get(job_id)
            if not job or job.preview_frame_count <= 0:
                return None
            total = job.preview_frame_count
            preview_dir = job.job_dir / "previews"
        if not preview_dir.exists():
            return None
        resolved_index = (total - 1) if frame_index < 0 else max(0, min(frame_index, total - 1))
        target = preview_dir / f"preview_{resolved_index:04d}.jpg"
        if not target.exists():
            return None
        return target, resolved_index, total

    def shutdown(self) -> None:
        with self._lock:
            for job in self._jobs.values():
                job.cancel_event.set()
        self._executor.shutdown(wait=False, cancel_futures=True)


_manager_instance: Optional[JobManager] = None


def get_job_manager() -> JobManager:
    global _manager_instance
    if _manager_instance is None:
        _manager_instance = JobManager()
    return _manager_instance
