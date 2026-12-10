"""In-memory photo processing for bootstrap data (spec section 6): bytes in, embeddings out.

decode → detect → primary vehicle → crop → variants → embed. Nothing is written anywhere: the image
objects live only inside ``process`` and the caller drops the bytes right after.

Not yet applied: face/plate blurring (needs ML-VIS-07 plate and ML-VIS-12 face detectors; recorded
as a limitation in the spec). The stored output contains no pixels either way.
"""

import hashlib

from PIL import Image, ImageDraw, ImageOps

from avtoline_ml.application.bootstrap.ports import PhotoRejectedError, ProcessedPhoto
from avtoline_ml.domain.bootstrap.model import (
    VARIANT_FULL_FRAME,
    plan_variants,
    relative_to,
    variants_for,
)
from avtoline_ml.domain.vision.detection import Box, crop_region, primary_vehicle
from avtoline_ml.infrastructure.imaging.decode import ImageDecodeError, decode_image
from avtoline_ml.infrastructure.runtime.image_encoder import InputMode, OnnxImageEncoder
from avtoline_ml.infrastructure.runtime.onnx_detector import OnnxDetector

PIPELINE_VERSION = "bootstrap-1"


def _pixels(box: Box, image: Image.Image) -> tuple[int, int, int, int]:
    w, h = image.size
    return (round(box.x1 * w), round(box.y1 * h), round(box.x2 * w), round(box.y2 * h))


def _grey_out(image: Image.Image, region: Box, fill: tuple[int, int, int]) -> Image.Image:
    out = image.copy()
    ImageDraw.Draw(out).rectangle(_pixels(region, out), fill=fill)
    return out


class MarkLocator:
    """Where the source mark sits, as a box per image orientation (estimated in ML-BOOT-04).

    ``None`` until estimated: the "masked" variant is then skipped (domain ``variants_for``).
    """

    def __init__(self, landscape: Box | None = None, portrait: Box | None = None) -> None:
        self._landscape = landscape
        self._portrait = portrait

    def locate(self, width: int, height: int) -> Box | None:
        return self._landscape if width >= height else self._portrait


class BootstrapPhotoProcessor:
    """``PhotoProcessor`` adapter."""

    def __init__(
        self,
        detector: OnnxDetector,
        encoder: OnnxImageEncoder,
        marks: MarkLocator | None = None,
    ) -> None:
        self._detector = detector
        self._encoder = encoder
        self._marks = marks or MarkLocator()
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
        mark = self._marks.locate(width, height)

        primary = primary_vehicle(self._detector.detect(image))
        crop = crop_region(primary) if primary is not None else None
        names = variants_for(has_vehicle=crop is not None, has_mark=mark is not None)

        # Full frame: the source mark is masked too, so no variant can learn it.
        full = _grey_out(image, mark, self._fill) if mark is not None else image
        vectors = {VARIANT_FULL_FRAME: self._encoder.embed([full], InputMode.CENTER_CROP)[0]}

        if crop is not None:
            plan = plan_variants(crop, sha)
            base = image.crop(_pixels(plan.base, image))
            masked_base = base
            mark_in_crop = relative_to(mark, plan.base) if mark is not None else None
            if mark_in_crop is not None:
                masked_base = _grey_out(base, mark_in_crop, self._fill)
            erase = _grey_out(masked_base, plan.erase, self._fill)
            jitter = image.crop(_pixels(plan.jitter, image))
            if mark is not None and (in_jitter := relative_to(mark, plan.jitter)) is not None:
                jitter = _grey_out(jitter, in_jitter, self._fill)
            # "base" keeps the mark only when the crop does not contain it; the "masked" variant
            # exists for the invariance gate (spec section 10).
            crops = {
                "base": base,
                "masked": masked_base,
                "flip": ImageOps.mirror(masked_base),
                "jitter": jitter,
                "erase": erase,
            }
            wanted = [n for n in names if n in crops]
            embedded = self._encoder.embed([crops[n] for n in wanted], InputMode.PAD)
            vectors.update(dict(zip(wanted, embedded, strict=True)))

        return ProcessedPhoto(
            sha256=sha,
            width=width,
            height=height,
            vehicle_box=primary.box if primary is not None else None,
            mark_box=mark,
            embeddings={name: tuple(float(v) for v in vec) for name, vec in vectors.items()},
        )
