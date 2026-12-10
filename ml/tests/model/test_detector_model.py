"""The exported detector on real photos (needs artifacts/; run after `export_detector`).

Skipped when the model file is absent (CI, fresh clones). Photos are read in memory only.
"""

import time
from pathlib import Path

import pytest

from avtoline_ml.domain.vision.detection import primary_vehicle
from avtoline_ml.infrastructure.imaging.decode import decode_image
from avtoline_ml.infrastructure.runtime.onnx_detector import DetectorCard, OnnxDetector

pytestmark = pytest.mark.model

ML_ROOT = Path(__file__).resolve().parents[2]
NAME = "detector.rtdetr_v2_r18vd"
MODEL = ML_ROOT / "artifacts" / "models" / f"{NAME}.onnx"
CARD = ML_ROOT / "models" / "cards" / f"{NAME}.json"
PHOTOS = ML_ROOT.parent / "apps" / "mobile" / "assets" / "qa"

if not MODEL.exists():
    pytest.skip(
        "detector not exported (run training.pipelines.export_detector)", allow_module_level=True
    )


@pytest.fixture(scope="module")
def detector() -> OnnxDetector:
    return OnnxDetector(MODEL, DetectorCard.load(CARD), threads=4)


def _photos(*names: str) -> list[Path]:
    paths = [PHOTOS / n for n in names]
    missing = [p.name for p in paths if not p.exists()]
    if missing:
        pytest.skip(f"QA photos missing: {missing}")
    return paths


@pytest.mark.parametrize(
    "name",
    [
        "toyota-corolla-2022-front.jpg",
        "toyota-corolla-2022-rear.jpg",
        "bmw-320d-2019-front.jpg",
        "bmw-320d-2019-rear.jpg",
        "mercedes-c200-w206-front.jpg",
        "mercedes-c200-w206-rear.jpg",
    ],
)
def test_exterior_photo__primary_vehicle_is_a_confident_car(
    detector: OnnxDetector, name: str
) -> None:
    (path,) = _photos(name)
    primary = primary_vehicle(detector.detect(decode_image(path.read_bytes())))
    assert primary is not None
    assert primary.label == "car"
    assert primary.score >= 0.9
    assert primary.box.area >= 0.3


def test_non_vehicle_image__no_primary_vehicle(detector: OnnxDetector) -> None:
    (path,) = _photos("unrelated-app-icon.png")
    assert primary_vehicle(detector.detect(decode_image(path.read_bytes()))) is None


def test_latency__within_batch_budget(detector: OnnxDetector) -> None:
    """Nightly bootstrap budget: p50 < 1 s per photo on a developer machine (upload-time budget
    is a separate task: int8 quantisation, ML-VIS-01b)."""
    images = [decode_image(p.read_bytes()) for p in sorted(PHOTOS.glob("*.jpg"))[:8]]
    detector.detect(images[0])  # warm-up
    timings = []
    for image in images:
        start = time.perf_counter()
        detector.detect(image)
        timings.append(time.perf_counter() - start)
    timings.sort()
    assert timings[len(timings) // 2] < 1.0
