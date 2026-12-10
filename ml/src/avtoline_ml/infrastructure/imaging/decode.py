"""Decode untrusted image bytes in memory (no temp files) into an upright RGB image."""

import io

from PIL import Image, ImageOps, UnidentifiedImageError

MAX_BYTES = 8 * 1024 * 1024  # specs/bootstrap-data.md §6
MAX_PIXELS = 40_000_000  # guards against decompression bombs (e.g. 8000 x 5000)


class ImageDecodeError(ValueError):
    """The bytes are not a usable image."""


def decode_image(data: bytes) -> Image.Image:
    """Bytes → RGB image with EXIF orientation applied.

    Raises ``ImageDecodeError`` for oversized, truncated or non-image input.
    """
    if len(data) > MAX_BYTES:
        msg = f"image larger than {MAX_BYTES} bytes"
        raise ImageDecodeError(msg)
    try:
        with Image.open(io.BytesIO(data)) as probe:
            width, height = probe.size
            if width * height > MAX_PIXELS:
                msg = f"image has {width * height} pixels (max {MAX_PIXELS})"
                raise ImageDecodeError(msg)
            probe.load()
            upright = ImageOps.exif_transpose(probe)
            return upright.convert("RGB")
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        msg = f"cannot decode image: {exc}"
        raise ImageDecodeError(msg) from exc
