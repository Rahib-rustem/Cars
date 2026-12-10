"""Shared image backbone: CLIP ViT-B/32 image encoder on ONNX Runtime (ML-VIS-03, ADR-0007).

Produces one L2-normalised 512-d embedding per image or crop; task heads (view, make, colour, …)
are trained on these vectors. Two input modes:

- ``center_crop`` — the checkpoint's own preprocessing (resize shortest side to 224, bicubic,
  centre crop 224). Used for full frames; parity-tested against the checkpoint's processor.
- ``pad`` — the whole region is kept: padded to a square with the mean colour, then resized to
  224. Used for vehicle crops, which are wide (≈ 2:1) and would lose the front or rear under a
  centre crop.

The two modes give different embeddings for the same picture (cosine ≈ 0.65 on a 4:3 photo), so a
head must be trained and served with the same mode; the stored variant name records which one.
"""

import json
from collections.abc import Sequence
from dataclasses import dataclass
from enum import StrEnum
from pathlib import Path

import numpy as np
from PIL import Image

from avtoline_ml.infrastructure.runtime.session import FloatArray, load_verified_session


class InputMode(StrEnum):
    CENTER_CROP = "center_crop"
    PAD = "pad"


@dataclass(frozen=True, slots=True)
class EncoderCard:
    name: str
    sha256: str
    input_name: str
    input_size: int
    dim: int
    mean: tuple[float, float, float]
    std: tuple[float, float, float]

    @classmethod
    def load(cls, path: Path) -> "EncoderCard":
        raw = json.loads(path.read_text(encoding="utf-8"))
        mean, std = raw["input"]["mean"], raw["input"]["std"]
        return cls(
            name=raw["name"],
            sha256=raw["artifact"]["sha256"],
            input_name=raw["input"]["name"],
            input_size=int(raw["input"]["size"]),
            dim=int(raw["output"]["dim"]),
            mean=(float(mean[0]), float(mean[1]), float(mean[2])),
            std=(float(std[0]), float(std[1]), float(std[2])),
        )


def _resize_shortest(image: Image.Image, size: int) -> Image.Image:
    # Long side truncated (not rounded), as the checkpoint's processor does: a 1-px difference
    # shifts the centre crop and changes the embedding.
    width, height = image.size
    if width <= height:
        new = (size, max(1, int(height * size / width)))
    else:
        new = (max(1, int(width * size / height)), size)
    return image.resize(new, Image.Resampling.BICUBIC)


def _center_crop(image: Image.Image, size: int) -> Image.Image:
    width, height = image.size
    left = (width - size) // 2
    top = (height - size) // 2
    return image.crop((left, top, left + size, top + size))


def _pad_square(image: Image.Image, fill: tuple[int, int, int]) -> Image.Image:
    width, height = image.size
    side = max(width, height)
    canvas = Image.new("RGB", (side, side), fill)
    canvas.paste(image, ((side - width) // 2, (side - height) // 2))
    return canvas


def preprocess(image: Image.Image, card: EncoderCard, mode: InputMode) -> FloatArray:
    """RGB image → (3, size, size) float32, normalised with the checkpoint's mean/std."""
    rgb = image.convert("RGB")
    size = card.input_size
    if mode is InputMode.PAD:
        fill = (round(card.mean[0] * 255), round(card.mean[1] * 255), round(card.mean[2] * 255))
        prepared = _pad_square(rgb, fill).resize((size, size), Image.Resampling.BICUBIC)
    else:
        prepared = _center_crop(_resize_shortest(rgb, size), size)
    pixels: FloatArray = np.asarray(prepared, dtype=np.float32) / np.float32(255.0)
    mean = np.asarray(card.mean, dtype=np.float32)
    std = np.asarray(card.std, dtype=np.float32)
    normalised: FloatArray = ((pixels - mean) / std).astype(np.float32)
    return np.ascontiguousarray(normalised.transpose(2, 0, 1))


def l2_normalise(vectors: FloatArray) -> FloatArray:
    norms = np.linalg.norm(vectors, axis=1, keepdims=True)
    return (vectors / np.maximum(norms, 1e-12)).astype(np.float32)


class OnnxImageEncoder:
    """Loads a verified encoder; embeds batches of images."""

    def __init__(self, model_path: Path, card: EncoderCard, *, threads: int = 2) -> None:
        self._session = load_verified_session(model_path, card.sha256, threads=threads)
        self._card = card

    @property
    def card(self) -> EncoderCard:
        return self._card

    def embed(
        self, images: Sequence[Image.Image], mode: InputMode = InputMode.CENTER_CROP
    ) -> FloatArray:
        """(n, dim) L2-normalised embeddings, in input order."""
        if not images:
            return np.zeros((0, self._card.dim), dtype=np.float32)
        batch = np.stack([preprocess(im, self._card, mode) for im in images])
        (raw,) = self._session.run(None, {self._card.input_name: batch})
        vectors = np.asarray(raw, dtype=np.float32)
        if vectors.shape != (len(images), self._card.dim):
            msg = f"unexpected embedding shape {vectors.shape}"
            raise ValueError(msg)
        return l2_normalise(vectors)
