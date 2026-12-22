from __future__ import annotations

import numpy as np
import pytest
from PIL import Image

from app.schemas.common_schema import AsciiStyle
from app.services.ascii_engine import (
    AsciiConfig,
    apply_tone_adjustments,
    calculate_luminance,
    generate_ascii_from_rgb,
    map_brightness_to_indices,
    render_ascii_to_image,
)
from app.utils.file_validator import validate_custom_ramp
from app.utils.image_utils import compute_ascii_dimensions


def test_luminance_formula_rec601():
    rgb = np.array([[[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 255], [0, 0, 0]]], dtype=np.uint8)
    lum = calculate_luminance(rgb)
    assert lum[0, 0] == pytest.approx(0.299 * 255, abs=0.1)
    assert lum[0, 1] == pytest.approx(0.587 * 255, abs=0.1)
    assert lum[0, 2] == pytest.approx(0.114 * 255, abs=0.1)
    assert lum[0, 3] == pytest.approx(255.0, abs=0.1)
    assert lum[0, 4] == pytest.approx(0.0, abs=0.1)


def test_tone_adjustments_and_invert():
    lum = np.array([[0.0, 127.5, 255.0]], dtype=np.float32)
    inverted = apply_tone_adjustments(lum, invert=True)
    assert inverted[0, 0] == pytest.approx(255.0, abs=0.1)
    assert inverted[0, 2] == pytest.approx(0.0, abs=0.1)

    brighter = apply_tone_adjustments(np.array([[100.0]], dtype=np.float32), brightness=0.2)
    assert brighter[0, 0] > 140.0

    higher_contrast = apply_tone_adjustments(np.array([[60.0, 200.0]], dtype=np.float32), contrast=1.8)
    assert higher_contrast[0, 0] < 60.0
    assert higher_contrast[0, 1] > 200.0


def test_map_brightness_to_indices_bounds():
    lum = np.array([[0.0, 127.5, 255.0, -20.0, 300.0]], dtype=np.float32)
    idx = map_brightness_to_indices(lum, ramp_length=10)
    assert idx[0, 0] == 0
    assert idx[0, 2] == 9
    assert idx[0, 3] == 0
    assert idx[0, 4] == 9


def test_compute_ascii_dimensions_preserves_aspect():
    cols, rows = compute_ascii_dimensions(1600, 900, target_cols=100, char_aspect_ratio=0.52)
    assert cols == 100
    assert 25 <= rows <= 35


def test_all_styles_produce_distinct_valid_outputs():
    img = Image.new("RGB", (120, 80), (0, 0, 0))
    arr = np.zeros((80, 120, 3), dtype=np.uint8)
    arr[:, :, 0] = np.linspace(0, 255, 120, dtype=np.uint8)[None, :]
    arr[:, :, 1] = np.linspace(255, 0, 80, dtype=np.uint8)[:, None]
    arr[:, :, 2] = 180
    img = Image.fromarray(arr, mode="RGB")

    outputs = {}
    for style in AsciiStyle:
        cfg = AsciiConfig(
            width=48,
            style=style,
            custom_ramp="#*+-. " if style == AsciiStyle.custom else None,
        )
        res = generate_ascii_from_rgb(img, cfg)
        assert res.cols == 48
        assert res.rows > 5
        assert len(res.ascii_text.splitlines()) == res.rows
        outputs[style] = (res.ascii_text, res.color_grid.copy())

    # Binary should only contain 0, 1, newlines
    assert set(outputs[AsciiStyle.binary][0].replace("\n", "")) <= {"0", "1"}
    # Blocks should use block glyphs
    assert any(ch in outputs[AsciiStyle.blocks][0] for ch in "█▓▒░")
    # Classic vs Matrix vs Cyberpunk color grids must differ significantly
    assert not np.array_equal(outputs[AsciiStyle.classic][1], outputs[AsciiStyle.matrix][1])
    assert not np.array_equal(outputs[AsciiStyle.matrix][1], outputs[AsciiStyle.cyberpunk][1])
    assert not np.array_equal(outputs[AsciiStyle.classic][1], outputs[AsciiStyle.colored][1])


def test_reverse_ramp_flips_characters():
    img = Image.new("RGB", (60, 40), (255, 255, 255))
    normal = generate_ascii_from_rgb(img, AsciiConfig(width=20, style=AsciiStyle.classic, reverse_ramp=False))
    reversed_res = generate_ascii_from_rgb(img, AsciiConfig(width=20, style=AsciiStyle.classic, reverse_ramp=True))
    assert normal.ascii_text != reversed_res.ascii_text


def test_custom_ramp_validation():
    assert validate_custom_ramp("@#+=. ") == "@#+=. "
    with pytest.raises(ValueError):
        validate_custom_ramp("a")
    with pytest.raises(ValueError):
        validate_custom_ramp("")
    with pytest.raises(ValueError):
        validate_custom_ramp("\n\t\r")


def test_render_ascii_to_image_returns_valid_rgb_png():
    img = Image.new("RGB", (100, 60), (200, 100, 50))
    res = generate_ascii_from_rgb(img, AsciiConfig(width=30, style=AsciiStyle.cyberpunk))
    rendered = render_ascii_to_image(res, font_size=10, padding=8)
    assert rendered.mode == "RGB"
    assert rendered.width > 100
    assert rendered.height > 40
    assert rendered.width % 2 == 0
    assert rendered.height % 2 == 0
