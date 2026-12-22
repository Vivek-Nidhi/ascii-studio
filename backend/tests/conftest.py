from __future__ import annotations

import io
import sys
from pathlib import Path

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

# Ensure backend/app is importable
BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.main import app


@pytest.fixture(scope="session")
def client() -> TestClient:
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def sample_png_bytes() -> bytes:
    img = Image.new("RGB", (160, 120), (10, 12, 20))
    draw = ImageDraw.Draw(img)
    for x in range(160):
        c = int((x / 159) * 255)
        draw.line([(x, 0), (x, 119)], fill=(c, c // 2, 255 - c))
    draw.ellipse((45, 25, 115, 95), fill=(250, 250, 250), outline=(40, 220, 140), width=4)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture
def sample_mp4_path(tmp_path: Path) -> Path:
    video_path = tmp_path / "sample.mp4"
    width, height = 160, 120
    fps = 10.0
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(video_path), fourcc, fps, (width, height))
    assert writer.isOpened(), "OpenCV VideoWriter failed to create test MP4."
    for i in range(12):
        frame = np.zeros((height, width, 3), dtype=np.uint8)
        cx = int(25 + (i / 11) * (width - 50))
        cv2.circle(frame, (cx, height // 2), 26, (255, 220, 120), -1)
        cv2.rectangle(frame, (10, 10), (width - 10, height - 10), (100, 255, 150), 2)
        writer.write(frame)
    writer.release()
    assert video_path.exists() and video_path.stat().st_size > 0
    return video_path
