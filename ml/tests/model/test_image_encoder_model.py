"""The exported CLIP image encoder on real photos (needs artifacts/; skipped when absent)."""

import time
from pathlib import Path

import numpy as np
import pytest

from avtoline_ml.infrastructure.imaging.decode import decode_image
from avtoline_ml.infrastructure.runtime.image_encoder import (
    EncoderCard,
    InputMode,
    OnnxImageEncoder,
)

pytestmark = pytest.mark.model

ML_ROOT = Path(__file__).resolve().parents[2]
NAME = "encoder.clip_vit_b32_laion2b"
MODEL = ML_ROOT / "artifacts" / "models" / f"{NAME}.onnx"
CARD = ML_ROOT / "models" / "cards" / f"{NAME}.json"
PHOTOS = ML_ROOT.parent / "apps" / "mobile" / "assets" / "qa"

if not MODEL.exists():
    pytest.skip(
        "encoder not exported (run training.pipelines.export_image_encoder)",
        allow_module_level=True,
    )


@pytest.fixture(scope="module")
def encoder() -> OnnxImageEncoder:
    return OnnxImageEncoder(MODEL, EncoderCard.load(CARD), threads=4)


def _embed(encoder: OnnxImageEncoder, *names: str) -> np.ndarray:
    missing = [n for n in names if not (PHOTOS / n).exists()]
    if missing:
        pytest.skip(f"QA photos missing: {missing}")
    return encoder.embed([decode_image((PHOTOS / n).read_bytes()) for n in names])


def test_same_car_front_and_rear__closer_than_car_and_unrelated_image(
    encoder: OnnxImageEncoder,
) -> None:
    front, rear, icon = _embed(
        encoder,
        "toyota-corolla-2022-front.jpg",
        "toyota-corolla-2022-rear.jpg",
        "unrelated-app-icon.png",
    )
    assert float(front @ rear) > float(front @ icon) + 0.3


def test_interiors_of_two_cars__closer_than_interior_and_exterior(
    encoder: OnnxImageEncoder,
) -> None:
    bmw_in, merc_in, merc_front = _embed(
        encoder,
        "bmw-320d-2019-interior.jpg",
        "mercedes-c200-w206-interior.jpg",
        "mercedes-c200-w206-front.jpg",
    )
    assert float(bmw_in @ merc_in) > float(merc_in @ merc_front)


def test_deterministic_and_batch_independent(encoder: OnnxImageEncoder) -> None:
    names = ("bmw-320d-2019-front.jpg", "bmw-320d-2019-rear.jpg")
    batch = _embed(encoder, *names)
    singles = np.concatenate([_embed(encoder, n) for n in names])
    assert np.allclose(batch, singles, atol=1e-4)


def test_pad_mode__same_car_stays_closer_than_unrelated_image(
    encoder: OnnxImageEncoder,
) -> None:
    names = (
        "toyota-corolla-2022-front.jpg",
        "toyota-corolla-2022-rear.jpg",
        "unrelated-app-icon.png",
    )
    if any(not (PHOTOS / n).exists() for n in names):
        pytest.skip("QA photos missing")
    images = [decode_image((PHOTOS / n).read_bytes()) for n in names]
    front, rear, icon = encoder.embed(images, InputMode.PAD)
    assert float(front @ rear) > float(front @ icon) + 0.3


def test_modes_are_not_interchangeable(encoder: OnnxImageEncoder) -> None:
    """Heads must use the mode they were trained with (documented in the encoder module)."""
    image = decode_image((PHOTOS / "bmw-320d-2019-front.jpg").read_bytes())
    crop, pad = encoder.embed([image]), encoder.embed([image], InputMode.PAD)
    assert float(crop[0] @ pad[0]) < 0.95


def test_latency__single_image(encoder: OnnxImageEncoder) -> None:
    image = decode_image((PHOTOS / "bmw-320d-2019-front.jpg").read_bytes())
    encoder.embed([image])
    timings = []
    for _ in range(5):
        start = time.perf_counter()
        encoder.embed([image])
        timings.append(time.perf_counter() - start)
    assert sorted(timings)[2] < 0.3
