from __future__ import annotations

import io
import time

from fastapi.testclient import TestClient


def test_health_endpoint(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["opencv_available"] is True
    assert "python_version" in data
    assert "limits" in data


def test_styles_endpoint(client: TestClient):
    res = client.get("/api/styles")
    assert res.status_code == 200
    styles = res.json()
    ids = {s["id"] for s in styles}
    assert {"classic", "colored", "matrix", "cyberpunk", "gradient", "minimal", "blocks", "binary", "retro", "custom"} <= ids


def test_image_convert_endpoint(client: TestClient, sample_png_bytes: bytes):
    res = client.post(
        "/api/image/convert",
        files={"file": ("test.png", sample_png_bytes, "image/png")},
        data={"width": "60", "style": "matrix", "include_rendered_image": "true"},
    )
    assert res.status_code == 200
    payload = res.json()
    assert payload["ascii_text"]
    assert payload["rendered_image_base64"]
    assert payload["metadata"]["ascii_cols"] == 60
    assert payload["metadata"]["style"] == "matrix"


def test_image_export_txt_and_png(client: TestClient, sample_png_bytes: bytes):
    txt_res = client.post(
        "/api/image/export",
        files={"file": ("art.png", sample_png_bytes, "image/png")},
        data={"export_format": "txt", "width": "40", "style": "classic"},
    )
    assert txt_res.status_code == 200
    assert "text/plain" in txt_res.headers["content-type"]
    assert len(txt_res.content) > 10

    png_res = client.post(
        "/api/image/export",
        files={"file": ("art.png", sample_png_bytes, "image/png")},
        data={"export_format": "png", "width": "40", "style": "cyberpunk", "social_preset": "square"},
    )
    assert png_res.status_code == 200
    assert png_res.headers["content-type"] == "image/png"
    assert png_res.content[:8] == b"\x89PNG\r\n\x1a\n"


def test_video_api_lifecycle_and_cancel(client: TestClient, sample_mp4_path):
    health = client.get("/api/health").json()
    if not health["ffmpeg_available"]:
        return

    with sample_mp4_path.open("rb") as f:
        res = client.post(
            "/api/video/convert",
            files={"file": ("clip.mp4", f, "video/mp4")},
            data={"fps": "6", "width": "40", "style": "matrix", "export_format": "mp4"},
        )
    assert res.status_code == 200, res.text
    job_id = res.json()["job_id"]
    assert job_id

    status_data = None
    for _ in range(90):
        st_res = client.get(f"/api/video/status/{job_id}")
        assert st_res.status_code == 200
        status_data = st_res.json()
        if status_data["status"] in ("completed", "failed", "cancelled"):
            break
        time.sleep(0.2)

    assert status_data is not None
    assert status_data["status"] == "completed", f"Job failed: {status_data}"
    assert status_data["download_ready"] is True
    assert status_data["preview_available"] is True

    prev = client.get(f"/api/video/preview/{job_id}?frame=0")
    assert prev.status_code == 200
    assert prev.json()["image_base64"]

    dl = client.get(f"/api/video/download/{job_id}")
    assert dl.status_code == 200
    assert "video/mp4" in dl.headers["content-type"]
    assert len(dl.content) > 500


def test_invalid_job_id_rejected(client: TestClient):
    res = client.get("/api/video/status/../../etc/passwd")
    assert res.status_code in (400, 404)
    res2 = client.get("/api/video/status/bad-id!")
    assert res2.status_code == 400
