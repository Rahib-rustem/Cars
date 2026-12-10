"""Export the COCO-pretrained RT-DETRv2 detector to ONNX and write its model card (ML-VIS-01).

Run on a training host (Mac / Runpod), never in the runtime image:

    uv run --group train python -m training.pipelines.export_detector

The checkpoint is pinned to an exact revision (reproducible, licence recorded). The script fails
unless the ONNX model matches PyTorch (outputs, preprocessing and post-processing parity).
"""

import argparse
import json
import os
import platform
import sys
from datetime import UTC, datetime
from pathlib import Path

import numpy as np

os.environ.setdefault("ORT_DISABLE_TELEMETRY", "1")

import onnxruntime as ort
import torch
import transformers
from onnxscript import BOOL, INT64
from onnxscript import opset18 as op
from PIL import Image
from transformers import RTDetrImageProcessor, RTDetrV2ForObjectDetection

from avtoline_ml.domain.vision.detection import Detection
from avtoline_ml.infrastructure.imaging.decode import decode_image
from avtoline_ml.infrastructure.runtime.onnx_detector import file_sha256, postprocess, preprocess

ML_ROOT = Path(__file__).resolve().parents[2]

NAME = "detector.rtdetr_v2_r18vd"
REPO = "PekingU/rtdetr_v2_r18vd"
REVISION = "5650961749fa93567c0d46fc7f43ea4f9e914107"  # pinned 2025-02-06
LICENSE = "Apache-2.0"
INPUT_NAME = "pixel_values"
INPUT_SIZE = 640
OPSET = 18

# Parity is measured on final detections, matched by label and IoU: raw per-query outputs are not
# comparable because near-tied encoder scores can select different queries after tiny float changes.
PARITY_MIN_SCORE = 0.05
MATCH_IOU = 0.95  # a detection counts as matched only if the boxes almost coincide
SCORE_TOLERANCE = 1e-2  # max |torch - onnx| score of matched detections
MIN_MATCH_RATE = 0.98  # share of confident (≥ 0.3) torch detections found in onnx
PREPROCESS_TOLERANCE = 2e-2  # PIL vs processor resize (bilinear implementations differ slightly)


def _is_all_true(x: BOOL) -> BOOL:
    """ONNX translation of aten._is_all_true (used by torch._check in the model code)."""
    return op.Cast(op.ReduceMin(op.Cast(x, to=INT64.dtype), keepdims=0), to=BOOL.dtype)


class _Wrapper(torch.nn.Module):
    """Plain tensor outputs for export: (logits, pred_boxes)."""

    def __init__(self, model: RTDetrV2ForObjectDetection) -> None:
        super().__init__()
        self.model = model

    def forward(self, pixel_values: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor]:
        out = self.model(pixel_values=pixel_values)
        return out.logits, out.pred_boxes


def _iou(a: Detection, b: Detection) -> float:
    ix = max(0.0, min(a.box.x2, b.box.x2) - max(a.box.x1, b.box.x1))
    iy = max(0.0, min(a.box.y2, b.box.y2) - max(a.box.y1, b.box.y1))
    inter = ix * iy
    union = a.box.area + b.box.area - inter
    return inter / union if union > 0 else 0.0


def _match(reference: list[Detection], candidate: list[Detection]) -> tuple[int, int, float]:
    """(confident reference detections, of which matched, max score diff over matches)."""
    confident = [d for d in reference if d.score >= 0.3]  # noqa: PLR2004
    matched, worst = 0, 0.0
    for ref in confident:
        best = max(
            (c for c in candidate if c.label == ref.label),
            key=lambda c: _iou(ref, c),
            default=None,
        )
        if best is not None and _iou(ref, best) >= MATCH_IOU:
            matched += 1
            worst = max(worst, abs(ref.score - best.score))
    return len(confident), matched, worst


def _load_images(directory: Path | None) -> list[Image.Image]:
    """Optional own photos (e.g. a local folder of our listing photos) for a real-content check."""
    if directory is None:
        return []
    paths = sorted(p for p in directory.iterdir() if p.suffix.lower() in {".jpg", ".jpeg", ".png"})
    return [decode_image(p.read_bytes()) for p in paths]


def _synthetic_images(seed: int = 7) -> list[Image.Image]:
    """Licence-free inputs: noise and simple shapes of different sizes/aspect ratios."""
    rng = np.random.default_rng(seed)
    images = [
        Image.fromarray(rng.integers(0, 256, (h, w, 3), dtype=np.uint8))
        for h, w in ((480, 640), (720, 1280), (1000, 750))
    ]
    horizontal = np.tile(np.linspace(0, 255, 800, dtype=np.uint8), (600, 1))
    vertical = np.tile(np.linspace(255, 0, 600, dtype=np.uint8)[:, np.newaxis], (1, 800))
    images.append(Image.fromarray(np.stack([horizontal, vertical, horizontal], axis=-1)))
    return images


def export(out_dir: Path, card_dir: Path, images_dir: Path | None = None) -> dict[str, object]:
    torch.manual_seed(0)
    model = RTDetrV2ForObjectDetection.from_pretrained(REPO, revision=REVISION).eval()
    processor = RTDetrImageProcessor.from_pretrained(REPO, revision=REVISION)
    labels = [model.config.id2label[i] for i in range(len(model.config.id2label))]

    out_dir.mkdir(parents=True, exist_ok=True)
    onnx_path = out_dir / f"{NAME}.onnx"
    wrapper = _Wrapper(model)
    dummy = torch.rand(1, 3, INPUT_SIZE, INPUT_SIZE)
    torch.onnx.export(
        wrapper,
        (dummy,),
        str(onnx_path),
        input_names=[INPUT_NAME],
        output_names=["logits", "pred_boxes"],
        opset_version=OPSET,
        dynamo=True,
        external_data=False,
        custom_translation_table={torch.ops.aten._is_all_true.default: _is_all_true},
    )

    session = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    own = _load_images(images_dir)
    max_pre_diff = worst_score = 0.0
    confident = matched = post_mismatch = 0
    for image in _synthetic_images() + own:
        ours = preprocess(image, INPUT_SIZE)
        theirs = processor(images=image, return_tensors="np")["pixel_values"].astype(np.float32)
        max_pre_diff = max(max_pre_diff, float(np.abs(ours - theirs).max()))

        with torch.no_grad():
            t_logits, t_boxes = wrapper(torch.from_numpy(ours))
        o_logits, o_boxes = session.run(None, {INPUT_NAME: ours})
        t_dets = postprocess(
            t_logits[0].numpy(), t_boxes[0].numpy(), tuple(labels), min_score=PARITY_MIN_SCORE
        )
        o_dets = postprocess(
            np.asarray(o_logits[0]),
            np.asarray(o_boxes[0]),
            tuple(labels),
            min_score=PARITY_MIN_SCORE,
        )
        n, m, w = _match(t_dets, o_dets)
        confident, matched, worst_score = confident + n, matched + m, max(worst_score, w)

        # Our post-processing vs the processor's, on the same (torch) outputs.
        ref = processor.post_process_object_detection(
            type("O", (), {"logits": t_logits, "pred_boxes": t_boxes})(),
            threshold=0.3,
            target_sizes=torch.tensor([[1, 1]]),
        )[0]
        mine = postprocess(t_logits[0].numpy(), t_boxes[0].numpy(), tuple(labels), min_score=0.3)
        if len(mine) != len(ref["scores"]):
            post_mismatch += 1

    match_rate = matched / confident if confident else 1.0
    checks: dict[str, float | int] = {
        "images_synthetic": len(_synthetic_images()),
        "images_local": len(own),
        "confident_detections": confident,
        "match_rate": match_rate,
        "max_matched_score_diff": worst_score,
        "max_preprocess_diff": max_pre_diff,
        "postprocess_count_mismatches": post_mismatch,
    }
    failed = (
        match_rate < MIN_MATCH_RATE
        or worst_score > SCORE_TOLERANCE
        or max_pre_diff > PREPROCESS_TOLERANCE
        or post_mismatch
    )
    if failed:
        onnx_path.unlink(missing_ok=True)
        msg = f"parity failed: {checks}"
        raise SystemExit(msg)

    card: dict[str, object] = {
        "name": NAME,
        "task": "image.detection",
        "source": {"repo": REPO, "revision": REVISION, "license": LICENSE},
        "artifact": {
            "file": onnx_path.name,
            "sha256": file_sha256(onnx_path),
            "bytes": onnx_path.stat().st_size,
            "opset": OPSET,
        },
        "input": {"name": INPUT_NAME, "size": INPUT_SIZE, "layout": "NCHW", "range": "0..1"},
        "outputs": ["logits (1, 300, 80)", "pred_boxes (1, 300, 4) cxcywh normalised"],
        "labels": labels,
        "parity": checks,
        "exported_with": {
            "torch": torch.__version__,
            "transformers": transformers.__version__,
            "onnxruntime": ort.__version__,
            "python": platform.python_version(),
        },
        "exported_at": datetime.now(UTC).isoformat(timespec="seconds"),
    }
    card_dir.mkdir(parents=True, exist_ok=True)
    (card_dir / f"{NAME}.json").write_text(json.dumps(card, indent=2) + "\n", encoding="utf-8")
    return card


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ML_ROOT / "artifacts" / "models")
    parser.add_argument("--cards", type=Path, default=ML_ROOT / "models" / "cards")
    parser.add_argument("--images", type=Path, default=None, help="folder of own photos")
    args = parser.parse_args(argv)
    card = export(args.out, args.cards, args.images)
    sys.stdout.write(json.dumps({"artifact": card["artifact"], "parity": card["parity"]}) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
