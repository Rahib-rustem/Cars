"""Verified ONNX Runtime sessions (ADR-0003): a model runs only if its file matches its card."""

import hashlib
from pathlib import Path
from typing import Any

import numpy as np
import numpy.typing as npt
import onnxruntime as ort

FloatArray = npt.NDArray[np.float32]

# Nothing leaves our infrastructure: ONNX Runtime usage telemetry is switched off (see __init__).
ort.disable_telemetry_events()


class ModelIntegrityError(RuntimeError):
    """The model file does not match its model card."""


def file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_verified_session(model_path: Path, expected_sha256: str, *, threads: int) -> Any:
    """CPU session for ``model_path``; refuses a file whose sha256 differs from its card."""
    actual = file_sha256(model_path)
    if actual != expected_sha256:
        msg = f"{model_path.name}: sha256 {actual} does not match model card {expected_sha256}"
        raise ModelIntegrityError(msg)
    options = ort.SessionOptions()
    options.intra_op_num_threads = threads
    options.inter_op_num_threads = 1
    options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
    return ort.InferenceSession(
        str(model_path), sess_options=options, providers=["CPUExecutionProvider"]
    )
