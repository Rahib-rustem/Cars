"""ONNX detector adapter: decoding, pre/post-processing, integrity check, inference wiring."""

import io
import json
from pathlib import Path

import numpy as np
import onnx
import pytest
from onnx import TensorProto, helper, numpy_helper
from PIL import Image

from avtoline_ml.infrastructure.imaging.decode import MAX_BYTES, ImageDecodeError, decode_image
from avtoline_ml.infrastructure.runtime.onnx_detector import (
    DetectorCard,
    ModelIntegrityError,
    OnnxDetector,
    file_sha256,
    postprocess,
    preprocess,
)

LABELS = ("person", "car", "truck")


def _jpeg(size: tuple[int, int] = (64, 48), exif_orientation: int | None = None) -> bytes:
    buf = io.BytesIO()
    image = Image.new("RGB", size, (200, 30, 30))
    if exif_orientation is None:
        image.save(buf, "JPEG")
    else:
        exif = Image.Exif()
        exif[0x0112] = exif_orientation
        image.save(buf, "JPEG", exif=exif)
    return buf.getvalue()


# ── decoding (untrusted bytes) ──────────────────────────────────────────────────────────────


def test_decode__returns_rgb() -> None:
    image = decode_image(_jpeg())
    assert image.mode == "RGB"
    assert image.size == (64, 48)


def test_decode__applies_exif_rotation() -> None:
    assert decode_image(_jpeg((64, 48), exif_orientation=6)).size == (48, 64)


@pytest.mark.parametrize(
    "data",
    [b"not an image", _jpeg()[:100], b""],
    ids=["garbage", "truncated", "empty"],
)
def test_decode__rejects_non_images(data: bytes) -> None:
    with pytest.raises(ImageDecodeError):
        decode_image(data)


def test_decode__rejects_oversized_payload() -> None:
    with pytest.raises(ImageDecodeError, match="larger than"):
        decode_image(b"\0" * (MAX_BYTES + 1))


def test_decode__rejects_decompression_bomb() -> None:
    buf = io.BytesIO()
    Image.new("1", (9000, 5000)).save(buf, "PNG")  # tiny file, 45 M pixels
    with pytest.raises(ImageDecodeError, match="pixels"):
        decode_image(buf.getvalue())


# ── pre/post-processing ─────────────────────────────────────────────────────────────────────


def test_preprocess__nchw_float_in_unit_range() -> None:
    pixels = preprocess(Image.new("RGB", (100, 50), (255, 0, 128)), 32)
    assert pixels.shape == (1, 3, 32, 32)
    assert pixels.dtype == np.float32
    assert pixels[0, 0].max() == pytest.approx(1.0)
    assert pixels[0, 1].max() == pytest.approx(0.0)


def _outputs(
    entries: list[tuple[int, int, float, tuple[float, float, float, float]]],
) -> tuple[np.ndarray, np.ndarray]:
    """(query, class, probability, cxcywh) → logits/boxes arrays with 4 queries."""
    logits = np.full((4, len(LABELS)), -20.0, dtype=np.float32)
    boxes = np.full((4, 4), 0.5, dtype=np.float32)
    for query, cls, prob, box in entries:
        logits[query, cls] = np.log(prob / (1 - prob))
        boxes[query] = box
    return logits, boxes


def test_postprocess__sorted_detections_above_threshold() -> None:
    logits, boxes = _outputs(
        [
            (0, 1, 0.9, (0.5, 0.5, 0.4, 0.2)),
            (2, 0, 0.6, (0.2, 0.3, 0.1, 0.2)),
            (3, 2, 0.2, (0.5,) * 4),
        ]
    )
    dets = postprocess(logits, boxes, LABELS, min_score=0.5)
    assert [(d.label, round(d.score, 3)) for d in dets] == [("car", 0.9), ("person", 0.6)]
    assert dets[0].box.x1 == pytest.approx(0.3)
    assert dets[0].box.y2 == pytest.approx(0.6)


def test_postprocess__boxes_leaving_the_image_are_clipped() -> None:
    logits, boxes = _outputs([(1, 1, 0.95, (0.95, 0.05, 0.3, 0.3))])
    (only,) = postprocess(logits, boxes, LABELS, min_score=0.5)
    assert (only.box.x2, only.box.y1) == (1.0, 0.0)


def test_postprocess__shape_mismatch_is_an_error() -> None:
    logits, boxes = _outputs([])
    with pytest.raises(ValueError, match="unexpected output shapes"):
        postprocess(logits, boxes, ("only-one-label",), min_score=0.5)


# ── runtime adapter with a tiny stand-in model ──────────────────────────────────────────────


def _tiny_model(path: Path, size: int) -> None:
    """Constant-output model with the real model's interface (input pixel_values; 2 outputs)."""
    logits, boxes = _outputs([(0, 1, 0.9, (0.5, 0.5, 0.6, 0.6))])
    zero = helper.make_node("ReduceSum", ["pixel_values"], ["s"], keepdims=0)
    scale = helper.make_node("Mul", ["s", "zero"], ["z"])
    out_l = helper.make_node("Add", ["logits_c", "z"], ["logits"])
    out_b = helper.make_node("Add", ["boxes_c", "z"], ["pred_boxes"])
    graph = helper.make_graph(
        [zero, scale, out_l, out_b],
        "tiny",
        [helper.make_tensor_value_info("pixel_values", TensorProto.FLOAT, [1, 3, size, size])],
        [
            helper.make_tensor_value_info("logits", TensorProto.FLOAT, [1, 4, len(LABELS)]),
            helper.make_tensor_value_info("pred_boxes", TensorProto.FLOAT, [1, 4, 4]),
        ],
        initializer=[
            numpy_helper.from_array(np.array(0.0, dtype=np.float32), "zero"),
            numpy_helper.from_array(logits[np.newaxis], "logits_c"),
            numpy_helper.from_array(boxes[np.newaxis], "boxes_c"),
        ],
    )
    model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 18)])
    model.ir_version = 9
    onnx.save(model, str(path))


@pytest.fixture
def tiny(tmp_path: Path) -> tuple[Path, Path]:
    model_path = tmp_path / "tiny.onnx"
    _tiny_model(model_path, size=16)
    card_path = tmp_path / "tiny.json"
    card_path.write_text(
        json.dumps(
            {
                "name": "detector.tiny",
                "artifact": {"sha256": file_sha256(model_path)},
                "input": {"name": "pixel_values", "size": 16},
                "labels": list(LABELS),
            }
        ),
        encoding="utf-8",
    )
    return model_path, card_path


def test_detector__runs_verified_model(tiny: tuple[Path, Path]) -> None:
    model_path, card_path = tiny
    detector = OnnxDetector(model_path, DetectorCard.load(card_path), threads=1)
    (only,) = detector.detect(Image.new("RGB", (40, 30)), min_score=0.5)
    assert only.label == "car"
    assert only.score == pytest.approx(0.9, abs=1e-4)
    assert detector.card.name == "detector.tiny"


def test_detector__refuses_a_file_that_does_not_match_its_card(tiny: tuple[Path, Path]) -> None:
    model_path, card_path = tiny
    with model_path.open("ab") as fh:
        fh.write(b"tampered")
    with pytest.raises(ModelIntegrityError, match="does not match model card"):
        OnnxDetector(model_path, DetectorCard.load(card_path))
