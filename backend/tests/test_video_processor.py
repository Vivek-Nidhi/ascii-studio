from __future__ import annotations

import threading
from pathlib import Path

from app.schemas.common_schema import AsciiStyle, VideoExportFormat
from app.schemas.video_schema import VideoConversionParams
from app.services.frame_extractor import estimate_sampled_frame_count, inspect_video, iter_sampled_frames
from app.services.video_encoder import is_ffmpeg_available
from app.services.video_processor import run_video_conversion_pipeline


def test_inspect_and_extract_frames(sample_mp4_path: Path):
    info = inspect_video(sample_mp4_path)
    assert info.width == 160
    assert info.height == 120
    assert info.duration_seconds > 0.5

    est, eff_fps = estimate_sampled_frame_count(info, target_fps=5.0, max_frames=100)
    assert est >= 3
    assert eff_fps <= 5.0

    frames = list(iter_sampled_frames(sample_mp4_path, info.fps, target_fps=5.0, max_frames=10))
    assert len(frames) >= 3
    assert frames[0][1].mode == "RGB"


def test_full_video_pipeline_generates_real_video(sample_mp4_path: Path, tmp_path: Path):
    if not is_ffmpeg_available():
        return

    job_dir = tmp_path / "job_test"
    job_dir.mkdir()
    input_copy = job_dir / "input.mp4"
    input_copy.write_bytes(sample_mp4_path.read_bytes())

    info = inspect_video(input_copy)
    params = VideoConversionParams(
        fps=5.0,
        width=40,
        style=AsciiStyle.retro,
        font_size=9,
        export_format=VideoExportFormat.mp4,
    )
    cancel_event = threading.Event()
    updates = []

    out_path, meta, preview_count = run_video_conversion_pipeline(
        input_path=input_copy,
        job_dir=job_dir,
        video_info=info,
        params=params,
        cancel_event=cancel_event,
        on_progress=lambda st, pct, done, total, stage, pc: updates.append((st, pct)),
    )

    assert out_path.exists()
    assert out_path.stat().st_size > 1000
    assert meta.estimated_frames >= 3
    assert preview_count >= 1
    assert any(pct > 50 for _, pct in updates)
    # Input & intermediate frames must be cleaned up
    assert not input_copy.exists()
    assert not (job_dir / "frames").exists()
