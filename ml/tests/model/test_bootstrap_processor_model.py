"""In-memory photo processing with the real detector and encoder (spec section 6)."""

from io import BytesIO
from pathlib import Path

import numpy as np
import pytest
from PIL import Image, ImageDraw

from avtoline_ml.application.bootstrap.ports import PhotoRejectedError
from avtoline_ml.domain.bootstrap.model import plan_variants, source_marks
from avtoline_ml.infrastructure.bootstrap.photo_processor import BootstrapPhotoProcessor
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


def read(name: str, *, text: str | None = None) -> bytes:
    """QA photo in the source's format; ``text`` is drawn over both mark positions."""
    path = PHOTOS / name
    if not path.exists():
        pytest.skip(f"QA photo missing: {name}")
    image = Image.open(path).convert("RGB").resize((1024, 768))
    if text is not None:
        draw = ImageDraw.Draw(image)
        draw.text((512, 385), text, fill="white", anchor="mm", font_size=40)
        draw.text((972, 747), text, fill="white", anchor="mm", font_size=14)
    buffer = BytesIO()
    image.save(buffer, "PNG")
    return buffer.getvalue()


def test_exterior_photo__all_crop_variants_plus_full_frame(
    models: tuple[OnnxDetector, OnnxImageEncoder],
) -> None:
    out = BootstrapPhotoProcessor(*models).process(read("bmw-320d-2019-front.jpg"))
    assert set(out.embeddings) == {"base", "masked", "flip", "jitter", "erase", "full_frame"}
    assert out.vehicle_box is not None
    assert out.mark_boxes == source_marks(1024, 768)
    for vector in out.embeddings.values():
        assert len(vector) == 512
        assert np.linalg.norm(vector) == pytest.approx(1.0, abs=1e-3)


def test_mark__reaches_no_trained_variant(
    models: tuple[OnnxDetector, OnnxImageEncoder], monkeypatch: pytest.MonkeyPatch
) -> None:
    """BOOT-06: the images given to the encoder are the same whatever is written in the marks;
    only "base" (invariance gate) differs. Geometry is fixed so that only the pixels can change."""
    detector, encoder = models
    detections = detector.detect(Image.open(BytesIO(read("bmw-320d-2019-front.jpg"))))
    monkeypatch.setattr(detector, "detect", lambda _: detections)
    monkeypatch.setattr(
        "avtoline_ml.infrastructure.bootstrap.photo_processor.plan_variants",
        lambda crop, _seed: plan_variants(crop, b"same plan"),
    )
    processor = BootstrapPhotoProcessor(detector, encoder)
    a = processor.process(read("bmw-320d-2019-front.jpg", text="MARK.ONE")).embeddings
    b = processor.process(read("bmw-320d-2019-front.jpg", text="OTHER.XY")).embeddings
    assert not np.allclose(a["base"], b["base"], atol=1e-4)
    for name in set(a) - {"base"}:
        assert np.allclose(a[name], b[name], atol=1e-6), name


def test_other_photo_format__rejected_not_embedded_unmasked(
    models: tuple[OnnxDetector, OnnxImageEncoder],
) -> None:
    buffer = BytesIO()
    Image.new("RGB", (660, 496), "red").save(buffer, "PNG")
    with pytest.raises(PhotoRejectedError, match="660x496"):
        BootstrapPhotoProcessor(*models).process(buffer.getvalue())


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
