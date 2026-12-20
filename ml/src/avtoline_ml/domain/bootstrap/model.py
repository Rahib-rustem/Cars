"""Bootstrap collection: listings, photo references, targets and augmentation geometry.

Pure logic. Photo addresses exist only in memory (``SourceListing.photo_urls``) and are never part
of anything that is stored or logged; the stored reference is a keyed hash (spec section 7).
"""

import hashlib
import hmac
import random
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field

from avtoline_ml.domain.vision.detection import Box

# "base" is the only variant that still shows the source mark: it exists for the invariance gate
# (spec section 10) and is never trained on.
VARIANTS_CROP: tuple[str, ...] = ("base", "masked", "flip", "jitter", "erase")
VARIANT_FULL_FRAME = "full_frame"


@dataclass(frozen=True, slots=True)
class SourceListing:
    """The fields read from one source listing; everything else in the response is ignored."""

    ref: str  # source listing id, only used to build the keyed hash
    make_id: str
    model_id: str
    year: int | None
    body_type: str | None
    color: str | None
    fuel: str | None
    transmission: str | None
    photo_urls: tuple[str, ...] = field(repr=False)  # memory only; never stored or logged


@dataclass(frozen=True, slots=True)
class ListingPage:
    ads_count: int
    listings: tuple[SourceListing, ...]


@dataclass(frozen=True, slots=True)
class PhotoLabels:
    """Weak labels copied from the listing; ids are our catalogue ids (source ids, ADR-0010)."""

    make_id: str
    model_id: str
    year: int | None
    body_type: str | None
    color: str | None
    fuel: str | None
    transmission: str | None

    @classmethod
    def of(cls, listing: SourceListing) -> "PhotoLabels":
        return cls(
            listing.make_id,
            listing.model_id,
            listing.year,
            listing.body_type,
            listing.color,
            listing.fuel,
            listing.transmission,
        )


def source_ref_hash(key: bytes, listing_ref: str, photo_index: int) -> bytes:
    """HMAC-SHA256 of listing id + photo index: resumable, not reversible without the key."""
    if not key:
        msg = "source reference key must not be empty"
        raise ValueError(msg)
    return hmac.new(key, f"{listing_ref}:{photo_index}".encode(), hashlib.sha256).digest()


@dataclass(frozen=True, slots=True)
class Target:
    make_id: str
    model_id: str
    ads_count: int


def select_targets(counted: Iterable[Target], *, top: int | None) -> list[Target]:
    """Most listed models first (spec §4); ``top=None`` keeps all with at least one listing."""
    ranked = sorted(
        (t for t in counted if t.ads_count > 0),
        key=lambda t: (-t.ads_count, t.make_id, t.model_id),
    )
    return ranked if top is None else ranked[:top]


@dataclass(frozen=True, slots=True)
class VariantPlan:
    """Where each crop variant comes from; deterministic per photo (seeded by its hash)."""

    base: Box
    jitter: Box
    erase: Box  # region (relative to the crop) to blank for the "erase" variant


def plan_variants(
    crop: Box, seed: bytes, *, jitter: float = 0.08, erase: float = 0.2
) -> VariantPlan:
    """Jitter moves each crop edge by up to ``jitter`` x size; erase blanks a square of ``erase``
    x crop side at a random position. Same photo → same plan (reproducible datasets)."""
    rng = random.Random(seed)  # noqa: S311 — augmentation, not security
    dx, dy = crop.width * jitter, crop.height * jitter
    moved = Box.clamped(
        crop.x1 + rng.uniform(-dx, dx),
        crop.y1 + rng.uniform(-dy, dy),
        crop.x2 + rng.uniform(-dx, dx),
        crop.y2 + rng.uniform(-dy, dy),
    )
    if moved.width <= 0 or moved.height <= 0:
        moved = crop
    ex, ey = rng.uniform(0, 1 - erase), rng.uniform(0, 1 - erase)
    return VariantPlan(base=crop, jitter=moved, erase=Box(ex, ey, ex + erase, ey + erase))


# The source draws two marks of a fixed pixel size: in the centre and in the bottom right corner.
# Measured on 762 photos in 47 sizes (2026-12-10, spec section 11): same offsets in every size.
SOURCE_LONG_SIDE, SOURCE_SHORT_SIDE = 1024, 768
MARK_MARGIN_PX = 4
_CENTRE_MARK = (-126, -22, 126, 24)  # x1, y1, x2, y2 from the image centre
_CORNER_MARK = (-99, -31, -5, -11)  # … from the bottom right corner


def source_marks(width: int, height: int) -> tuple[Box, Box] | None:
    """Boxes of both source marks; ``None`` when the photo does not have the source's format.

    The source scales every photo to fit 1024 x 768 (a few to 768 x 1024). In any other size the
    marks could be somewhere else, so the caller must not use the photo.
    """
    fits = (
        (width == SOURCE_LONG_SIDE and height <= SOURCE_LONG_SIDE)
        or (height == SOURCE_SHORT_SIDE and width <= SOURCE_LONG_SIDE)
        or (height == SOURCE_LONG_SIDE and width <= SOURCE_SHORT_SIDE)
    )
    if not fits:
        return None

    def box(origin: tuple[int, int], mark: tuple[int, int, int, int]) -> Box:
        (ox, oy), m = origin, MARK_MARGIN_PX
        return Box.clamped(
            (ox + mark[0] - m) / width,
            (oy + mark[1] - m) / height,
            (ox + mark[2] + m) / width,
            (oy + mark[3] + m) / height,
        )

    return (
        box((width // 2, height // 2), _CENTRE_MARK),
        box((width, height), _CORNER_MARK),
    )


def variants_for(*, has_vehicle: bool) -> Sequence[str]:
    """Variants produced for a photo: the crop variants need a vehicle."""
    return (*VARIANTS_CROP, VARIANT_FULL_FRAME) if has_vehicle else (VARIANT_FULL_FRAME,)
