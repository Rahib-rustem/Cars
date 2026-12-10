"""COCO object detector served with ONNX Runtime on CPU (ML-VIS-01, ADR-0003).

The model file is verified against the sha256 in its model card before it is loaded, so a swapped or
corrupted file never runs. Pre/post-processing matches the exporting checkpoint
(``RTDetrImageProcessor``: resize to 640 x 640, rescale 1/255, no normalisation; sigmoid scores,
top-k over queries x classes), which the parity test checks against PyTorch.
"""

import hashlib
import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import numpy.typing as npt
import onnxruntime as ort
from PIL import Image

from avtoline_ml.domain.vision.detection import Box, Detection

FloatArray = npt.NDArray[np.float32]

# Nothing leaves our infrastructure: ONNX Runtime's usage telemetry is switched off at import.
ort.disable_telemetry_events()


class ModelIntegrityError(RuntimeError):
    """The model file does not match its model card."""


@dataclass(frozen=True, slots=True)
class DetectorCard:
    """What the runtime needs from the model card written by the export pipeline."""

    name: str
    sha256: str
    input_name: str
    input_size: int
    labels: tuple[str, ...]

    @classmethod
    def load(cls, path: Path) -> "DetectorCard":
        raw = json.loads(path.read_text(encoding="utf-8"))
        return cls(
            name=raw["name"],
            sha256=raw["artifact"]["sha256"],
            input_name=raw["input"]["name"],
            input_size=int(raw["input"]["size"]),
            labels=tuple(raw["labels"]),
        )


def file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def preprocess(image: Image.Image, size: int) -> FloatArray:
    """RGB image → NCHW float32 in 0..1, resized to ``size`` x ``size`` (bilinear)."""
    resized = image.convert("RGB").resize((size, size), Image.Resampling.BILINEAR)
    array = np.asarray(resized, dtype=np.float32) / 255.0
    return np.ascontiguousarray(array.transpose(2, 0, 1)[np.newaxis, ...])


def postprocess(
    logits: FloatArray,
    boxes_cxcywh: FloatArray,
    labels: tuple[str, ...],
    *,
    min_score: float,
    top_k: int = 100,
) -> list[Detection]:
    """Model outputs for one image → detections sorted by score.

    ``logits``: (queries, classes); ``boxes_cxcywh``: (queries, 4), normalised centre/size.
    """
    queries, classes = logits.shape
    if classes != len(labels) or boxes_cxcywh.shape != (queries, 4):
        msg = f"unexpected output shapes {logits.shape} / {boxes_cxcywh.shape}"
        raise ValueError(msg)
    scores = 1.0 / (1.0 + np.exp(-logits.reshape(-1)))
    k = min(top_k, scores.size)
    top = np.argpartition(-scores, k - 1)[:k]
    top = top[np.argsort(-scores[top])]
    detections: list[Detection] = []
    for flat in top:
        score = float(scores[flat])
        if score < min_score:
            break
        query, cls = divmod(int(flat), classes)
        cx, cy, w, h = (float(v) for v in boxes_cxcywh[query])
        box = Box.clamped(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
        detections.append(Detection(label=labels[cls], score=score, box=box))
    return detections


class OnnxDetector:
    """Loads a verified detector and runs it on single images."""

    def __init__(self, model_path: Path, card: DetectorCard, *, threads: int = 2) -> None:
        actual = file_sha256(model_path)
        if actual != card.sha256:
            msg = f"{model_path.name}: sha256 {actual} does not match model card {card.sha256}"
            raise ModelIntegrityError(msg)
        options = ort.SessionOptions()
        options.intra_op_num_threads = threads
        options.inter_op_num_threads = 1
        options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        self._session = ort.InferenceSession(
            str(model_path), sess_options=options, providers=["CPUExecutionProvider"]
        )
        self._card = card

    @property
    def card(self) -> DetectorCard:
        return self._card

    def detect(self, image: Image.Image, *, min_score: float = 0.3) -> list[Detection]:
        pixels = preprocess(image, self._card.input_size)
        logits, boxes = self._session.run(None, {self._card.input_name: pixels})
        return postprocess(
            np.asarray(logits[0], dtype=np.float32),
            np.asarray(boxes[0], dtype=np.float32),
            self._card.labels,
            min_score=min_score,
        )
