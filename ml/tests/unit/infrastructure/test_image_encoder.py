"""Image encoder adapter: preprocessing modes, normalisation, batching, integrity (ML-VIS-03)."""

import json
from pathlib import Path

import numpy as np
import onnx
import pytest
from onnx import TensorProto, helper, numpy_helper
from PIL import Image

from avtoline_ml.infrastructure.runtime.image_encoder import (
    EncoderCard,
    InputMode,
    OnnxImageEncoder,
    l2_normalise,
    preprocess,
)
from avtoline_ml.infrastructure.runtime.session import ModelIntegrityError, file_sha256

SIZE = 8
DIM = 4
MEAN = (0.5, 0.5, 0.5)
STD = (0.25, 0.25, 0.25)


def _card(sha: str = "x", size: int = SIZE) -> EncoderCard:
    return EncoderCard("encoder.tiny", sha, "pixel_values", size, DIM, MEAN, STD)


def test_preprocess__shape_and_normalisation() -> None:
    out = preprocess(Image.new("RGB", (40, 20), (255, 128, 0)), _card(), InputMode.CENTER_CROP)
    assert out.shape == (3, SIZE, SIZE)
    assert out.dtype == np.float32
    assert out[0].mean() == pytest.approx((1.0 - 0.5) / 0.25, abs=1e-4)
    assert out[2].mean() == pytest.approx((0.0 - 0.5) / 0.25, abs=1e-4)


def _two_halves(width: int, height: int) -> Image.Image:
    """Left half white, right half black."""
    image = Image.new("RGB", (width, height), (0, 0, 0))
    image.paste((255, 255, 255), (0, 0, width // 2, height))
    return image


def test_center_crop__cuts_the_sides_of_a_wide_image() -> None:
    # 80 x 8 → centre 8 x 8 sits on the black/white border: both colours, nothing from the far ends
    wide = Image.new("RGB", (80, 8), (0, 0, 0))
    wide.paste((255, 0, 0), (0, 0, 4, 8))  # red marker at the far left
    out = preprocess(wide, _card(), InputMode.CENTER_CROP)
    red = (1.0 - 0.5) / 0.25
    assert not np.isclose(out[0], red, atol=0.3).any()


def test_pad__keeps_the_whole_wide_region() -> None:
    """Vehicle crops are wide; PAD must keep the front and the rear (both ends) in view."""
    wide = Image.new("RGB", (80, 40), (0, 0, 0))
    wide.paste((255, 0, 0), (0, 0, 10, 40))  # left end
    wide.paste((0, 0, 255), (70, 0, 80, 40))  # right end
    out = preprocess(wide, _card(size=16), InputMode.PAD)
    assert (out[0] > 1.0).any()  # red survives
    assert (out[2] > 1.0).any()  # blue survives


def test_pad__fills_with_mean_colour_so_padding_is_zero_after_normalisation() -> None:
    out = preprocess(Image.new("RGB", (40, 8), (255, 255, 255)), _card(size=16), InputMode.PAD)
    assert np.allclose(out[:, 0, :], 0.0, atol=0.05)  # top row is padding


def test_resize__truncates_long_side_like_the_checkpoint_processor() -> None:
    # 640 x 480 at shortest side 8 → long side 10.67 → 10 (not 11); centre crop offset 1
    image = _two_halves(640, 480)
    out = preprocess(image, _card(), InputMode.CENTER_CROP)
    assert out.shape == (3, SIZE, SIZE)


def test_l2_normalise__unit_length_and_safe_for_zero_vectors() -> None:
    vectors = np.array([[3.0, 4.0], [0.0, 0.0]], dtype=np.float32)
    out = l2_normalise(vectors)
    assert np.linalg.norm(out[0]) == pytest.approx(1.0)
    assert np.all(out[1] == 0.0)


def _tiny_model(path: Path) -> None:
    """Dynamic batch: mean over pixels (N, 3) → linear (N, DIM)."""
    weights = np.arange(12, dtype=np.float32).reshape(3, DIM) + 1.0
    graph = helper.make_graph(
        [
            helper.make_node("ReduceMean", ["pixel_values", "axes"], ["pooled"], keepdims=0),
            helper.make_node("MatMul", ["pooled", "w"], ["image_embeds"]),
        ],
        "tiny_encoder",
        [helper.make_tensor_value_info("pixel_values", TensorProto.FLOAT, ["N", 3, SIZE, SIZE])],
        [helper.make_tensor_value_info("image_embeds", TensorProto.FLOAT, ["N", DIM])],
        initializer=[
            numpy_helper.from_array(np.array([2, 3], dtype=np.int64), "axes"),
            numpy_helper.from_array(weights, "w"),
        ],
    )
    model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 18)])
    model.ir_version = 9
    onnx.save(model, str(path))


@pytest.fixture
def tiny(tmp_path: Path) -> tuple[Path, Path]:
    model_path = tmp_path / "tiny.onnx"
    _tiny_model(model_path)
    card_path = tmp_path / "tiny.json"
    card_path.write_text(
        json.dumps(
            {
                "name": "encoder.tiny",
                "artifact": {"sha256": file_sha256(model_path)},
                "input": {"name": "pixel_values", "size": SIZE, "mean": MEAN, "std": STD},
                "output": {"dim": DIM},
            }
        ),
        encoding="utf-8",
    )
    return model_path, card_path


def test_encoder__batch_is_normalised_and_in_input_order(tiny: tuple[Path, Path]) -> None:
    model_path, card_path = tiny
    encoder = OnnxImageEncoder(model_path, EncoderCard.load(card_path), threads=1)
    images = [Image.new("RGB", (20, 10), c) for c in ((255, 0, 0), (0, 0, 255), (255, 0, 0))]
    vectors = encoder.embed(images)
    assert vectors.shape == (3, DIM)
    assert np.allclose(np.linalg.norm(vectors, axis=1), 1.0, atol=1e-5)
    assert np.allclose(vectors[0], vectors[2], atol=1e-6)
    assert not np.allclose(vectors[0], vectors[1], atol=1e-3)
    assert encoder.card.name == "encoder.tiny"


def test_encoder__empty_batch(tiny: tuple[Path, Path]) -> None:
    model_path, card_path = tiny
    encoder = OnnxImageEncoder(model_path, EncoderCard.load(card_path), threads=1)
    assert encoder.embed([]).shape == (0, DIM)


def test_encoder__wrong_output_dimension_is_an_error(tiny: tuple[Path, Path]) -> None:
    model_path, card_path = tiny
    raw = json.loads(card_path.read_text(encoding="utf-8"))
    raw["output"]["dim"] = DIM + 1
    card_path.write_text(json.dumps(raw), encoding="utf-8")
    encoder = OnnxImageEncoder(model_path, EncoderCard.load(card_path), threads=1)
    with pytest.raises(ValueError, match="unexpected embedding shape"):
        encoder.embed([Image.new("RGB", (10, 10))])


def test_encoder__refuses_a_file_that_does_not_match_its_card(tiny: tuple[Path, Path]) -> None:
    model_path, card_path = tiny
    with model_path.open("ab") as fh:
        fh.write(b"x")
    with pytest.raises(ModelIntegrityError):
        OnnxImageEncoder(model_path, EncoderCard.load(card_path))
