"""Shared helpers for export pipelines: licence-free synthetic inputs and optional local photos."""

from pathlib import Path

import numpy as np
from PIL import Image

from avtoline_ml.infrastructure.imaging.decode import decode_image


def load_images(directory: Path | None) -> list[Image.Image]:
    """Optional own photos (e.g. a local folder of our listing photos) for a real-content check."""
    if directory is None:
        return []
    paths = sorted(p for p in directory.iterdir() if p.suffix.lower() in {".jpg", ".jpeg", ".png"})
    return [decode_image(p.read_bytes()) for p in paths]


def synthetic_images(seed: int = 7) -> list[Image.Image]:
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
