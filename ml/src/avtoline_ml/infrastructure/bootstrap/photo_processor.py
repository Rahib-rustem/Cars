"""In-memory photo processing for bootstrap data (spec section 6): bytes in, embeddings out.

decode → detect → primary vehicle → mask both source marks → crop → variants → embed. Nothing is
written anywhere: the image objects live only inside ``process`` and the caller drops the bytes
right after.

Not yet applied: face/plate blurring (needs ML-VIS-07 plate and ML-VIS-12 face detectors; recorded
as a limitation in the spec). The stored output contains no pixels either way.
"""

import hashlib
from collections.abc import Iterable

from PIL import Image, ImageDraw, ImageOps

from avtoline_ml.application.bootstrap.ports import PhotoRejectedError, ProcessedPhoto
from avtoline_ml.domain.bootstrap.model import (
    VARIANT_FULL_FRAME,
    plan_variants,
    source_marks,
    variants_for,
)
from avtoline_ml.domain.vision.detection import Box, crop_region, primary_vehicle
from avtoline_ml.infrastructure.imaging.decode import ImageDecodeError, decode_image
from avtoline_ml.infrastructure.runtime.image_encoder import InputMode, OnnxImageEncoder
from avtoline_ml.infrastructure.runtime.onnx_detector import OnnxDetector

PIPELINE_VERSION = "bootstrap-2"  # 2: both source marks masked (1 masked none)


def _pixels(box: Box, image: Image.Image) -> tuple[int, int, int, int]:
    w, h = image.size
    return (round(box.x1 * w), round(box.y1 * h), round(box.x2 * w), round(box.y2 * h))


def _grey_out(
    image: Image.Image, regions: Iterable[Box], fill: tuple[int, int, int]
) -> Image.Image:
    out = image.copy()
    draw = ImageDraw.Draw(out)
    for region in regions:
        draw.rectangle(_pixels(region, out), fill=fill)
    return out


class BootstrapPhotoProcessor:
    """``PhotoProcessor`` adapter."""

    def __init__(self, detector: OnnxDetector, encoder: OnnxImageEncoder) -> None:
        self._detector = detector
        self._encoder = encoder
        mean = encoder.card.mean
        self._fill = (round(mean[0] * 255), round(mean[1] * 255), round(mean[2] * 255))

    @property
    def backbone(self) -> str:
        return self._encoder.card.name

    @property
    def pipeline_version(self) -> str:
        return PIPELINE_VERSION

    def process(self, data: bytes) -> ProcessedPhoto:
        try:
            image = decode_image(data)
        except ImageDecodeError as exc:
            raise PhotoRejectedError(str(exc)) from exc
        sha = hashlib.sha256(data).digest()
        width, height = image.size
        marks = source_marks(width, height)
        if marks is None:
            msg = f"not the source's photo format ({width}x{height}): mark position unknown"
            raise PhotoRejectedError(msg)

        primary = primary_vehicle(self._detector.detect(image))
        crop = crop_region(primary) if primary is not None else None
        names = variants_for(has_vehicle=crop is not None)

        # Everything below is cut from this copy, so no trained variant can show a source mark.
        clean = _grey_out(image, marks, self._fill)
        vectors = {VARIANT_FULL_FRAME: self._encoder.embed([clean], InputMode.CENTER_CROP)[0]}

        if crop is not None:
            plan = plan_variants(crop, sha)
            masked = clean.crop(_pixels(plan.base, clean))
            crops = {
                "base": image.crop(_pixels(plan.base, image)),  # mark visible: gate only
                "masked": masked,
                "flip": ImageOps.mirror(masked),
                "jitter": clean.crop(_pixels(plan.jitter, clean)),
                "erase": _grey_out(masked, [plan.erase], self._fill),
            }
            wanted = [n for n in names if n in crops]
            embedded = self._encoder.embed([crops[n] for n in wanted], InputMode.PAD)
            vectors.update(dict(zip(wanted, embedded, strict=True)))

        return ProcessedPhoto(
            sha256=sha,
            width=width,
            height=height,
            vehicle_box=primary.box if primary is not None else None,
            mark_boxes=marks,
            embeddings={name: tuple(float(v) for v in vec) for name, vec in vectors.items()},
        )
