"""In-memory photo processing with the real detector and encoder (spec section 6)."""

from pathlib import Path

import numpy as np
import pytest

from avtoline_ml.application.bootstrap.ports import PhotoRejectedError
from avtoline_ml.domain.vision.detection import Box
from avtoline_ml.infrastructure.bootstrap.photo_processor import (
    BootstrapPhotoProcessor,
    MarkLocator,
)
from avtoline_ml.infrastructure.runtime.image_encoder import EncoderCard, OnnxImageEncoder
from avtoline_ml.infrastructure.runtime.onnx_detector import DetectorCard, OnnxDetector

pytestmark = pytest.mark.model

ML_ROOT = Path(__file__).resolve().parents[2]
MODELS = ML_ROOT / "artifacts" / "models"
CARDS = ML_ROOT / "models" / "cards"
PHOTOS = ML_ROOT.parent / "apps" / "mobile" / "assets" / "qa"
DET, ENC = "detector.rtdetr_v2_r18vd", "encoder.clip_vit_b32_laion2b"

if not (MODELS / f"{DET}.onnx").exists() or not (MODELS / f"{ENC}.onnx").exists():
    pytest.skip("models not exported", allow_module_level=True)


@pytest.fixture(scope="module")
def models() -> tuple[OnnxDetector, OnnxImageEncoder]:
    return (
        OnnxDetector(MODELS / f"{DET}.onnx", DetectorCard.load(CARDS / f"{DET}.json"), threads=4),
        OnnxImageEncoder(
            MODELS / f"{ENC}.onnx", EncoderCard.load(CARDS / f"{ENC}.json"), threads=4
        ),
    )


def read(name: str) -> bytes:
    path = PHOTOS / name
    if not path.exists():
        pytest.skip(f"QA photo missing: {name}")
    return path.read_bytes()


def test_exterior_photo__all_crop_variants_plus_full_frame(
    models: tuple[OnnxDetector, OnnxImageEncoder],
) -> None:
    processor = BootstrapPhotoProcessor(*models, MarkLocator(landscape=Box(0.8, 0.9, 1.0, 1.0)))
    out = processor.process(read("bmw-320d-2019-front.jpg"))
    assert set(out.embeddings) == {"base", "masked", "flip", "jitter", "erase", "full_frame"}
    assert out.vehicle_box is not None
    assert out.mark_box == Box(0.8, 0.9, 1.0, 1.0)
    for vector in out.embeddings.values():
        assert len(vector) == 512
        assert np.linalg.norm(vector) == pytest.approx(1.0, abs=1e-3)


def test_without_mark__no_masked_variant(models: tuple[OnnxDetector, OnnxImageEncoder]) -> None:
    out = BootstrapPhotoProcessor(*models).process(read("toyota-corolla-2022-rear.jpg"))
    assert "masked" not in out.embeddings
    assert "base" in out.embeddings


def test_no_vehicle__full_frame_only(models: tuple[OnnxDetector, OnnxImageEncoder]) -> None:
    out = BootstrapPhotoProcessor(*models).process(read("unrelated-app-icon.png"))
    assert set(out.embeddings) == {"full_frame"}
    assert out.vehicle_box is None


def test_deterministic(models: tuple[OnnxDetector, OnnxImageEncoder]) -> None:
    processor = BootstrapPhotoProcessor(*models)
    data = read("mercedes-c200-w206-front.jpg")
    a, b = processor.process(data), processor.process(data)
    assert a.sha256 == b.sha256
    for name in a.embeddings:
        assert np.allclose(a.embeddings[name], b.embeddings[name], atol=1e-5)


def test_not_an_image__rejected(models: tuple[OnnxDetector, OnnxImageEncoder]) -> None:
    with pytest.raises(PhotoRejectedError):
        BootstrapPhotoProcessor(*models).process(b"<html>")
