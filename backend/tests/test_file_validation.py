from __future__ import annotations

import io

from fastapi.testclient import TestClient


def test_reject_disguised_executable_as_png(client: TestClient):
    fake_bytes = b"MZ\x90\x00This is not really an image file at all"
    res = client.post(
        "/api/image/convert",
        files={"file": ("malware.png", fake_bytes, "image/png")},
    )
    assert res.status_code == 400
    assert "valid" in res.json()["detail"].lower()


def test_reject_unsupported_image_extension(client: TestClient):
    res = client.post(
        "/api/image/convert",
        files={"file": ("script.svg", b"<svg></svg>", "image/svg+xml")},
    )
    assert res.status_code == 400


def test_reject_empty_image(client: TestClient):
    res = client.post(
        "/api/image/convert",
        files={"file": ("empty.png", b"", "image/png")},
    )
    assert res.status_code == 400


def test_reject_invalid_custom_ramp(client: TestClient, sample_png_bytes: bytes):
    res = client.post(
        "/api/image/convert",
        files={"file": ("ok.png", sample_png_bytes, "image/png")},
        data={"style": "custom", "custom_ramp": "x"},
    )
    assert res.status_code == 400


def test_reject_fake_video_content(client: TestClient):
    res = client.post(
        "/api/video/convert",
        files={"file": ("fake.mp4", b"not a real video container payload 12345", "video/mp4")},
    )
    assert res.status_code in (400, 503)


def test_reject_unsupported_video_extension(client: TestClient):
    res = client.post(
        "/api/video/convert",
        files={"file": ("bad.mkv", b"\x1a\x45\xdf\xa3fake", "video/x-matroska")},
    )
    assert res.status_code in (400, 503)
