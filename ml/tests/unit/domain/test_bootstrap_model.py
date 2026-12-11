"""Bootstrap domain: reference hashes, target ranking, variant geometry (spec sections 4-7)."""

import pytest

from avtoline_ml.domain.bootstrap.model import (
    VARIANTS_CROP,
    SourceListing,
    Target,
    plan_variants,
    select_targets,
    source_marks,
    source_ref_hash,
    variants_for,
)
from avtoline_ml.domain.vision.detection import Box

KEY = b"k" * 32


def test_ref_hash__deterministic_32_bytes_and_depends_on_key_listing_and_index() -> None:
    a = source_ref_hash(KEY, "123", 0)
    assert a == source_ref_hash(KEY, "123", 0)
    assert len(a) == 32
    assert a != source_ref_hash(KEY, "123", 1)
    assert a != source_ref_hash(KEY, "124", 0)
    assert a != source_ref_hash(b"x" * 32, "123", 0)


def test_ref_hash__does_not_contain_the_listing_id() -> None:
    assert b"123456" not in source_ref_hash(KEY, "123456", 0)


def test_ref_hash__empty_key_is_refused() -> None:
    with pytest.raises(ValueError, match="key"):
        source_ref_hash(b"", "1", 0)


def test_listing_repr__never_shows_photo_addresses() -> None:
    listing = SourceListing("1", "23", "946", 2015, None, None, None, None, ("https://x/y.jpg",))
    assert "https" not in repr(listing)


def test_select_targets__most_listed_first_drops_empty_and_limits() -> None:
    counted = [
        Target("1", "10", 5),
        Target("2", "20", 50),
        Target("3", "30", 0),
        Target("4", "40", 50),
    ]
    assert select_targets(counted, top=None) == [
        Target("2", "20", 50),
        Target("4", "40", 50),
        Target("1", "10", 5),
    ]
    assert select_targets(counted, top=1) == [Target("2", "20", 50)]


def test_plan_variants__deterministic_per_photo_and_inside_the_image() -> None:
    crop = Box(0.1, 0.2, 0.9, 0.8)
    a, b = plan_variants(crop, b"photo-1"), plan_variants(crop, b"photo-1")
    assert a == b
    assert plan_variants(crop, b"photo-2") != a
    assert a.base == crop
    for box in (a.jitter, a.erase):
        assert 0.0 <= box.x1 < box.x2 <= 1.0
        assert 0.0 <= box.y1 < box.y2 <= 1.0
    assert a.erase.width == pytest.approx(0.2)


def _px(box: Box, width: int, height: int) -> tuple[int, int, int, int]:
    return (
        round(box.x1 * width),
        round(box.y1 * height),
        round(box.x2 * width),
        round(box.y2 * height),
    )


@pytest.mark.parametrize(
    ("width", "height"),
    [(1024, 768), (1024, 683), (1024, 461), (1024, 1024), (576, 768), (353, 768), (768, 1024)],
)
def test_source_marks__fixed_pixels_from_centre_and_corner(width: int, height: int) -> None:
    """BOOT-06: measured mark (252 x 46 centre, 94 x 20 corner) plus a 4 px margin on every side."""
    marks = source_marks(width, height)
    assert marks is not None
    cx, cy = width // 2, height // 2
    assert _px(marks[0], width, height) == (cx - 130, cy - 26, cx + 130, cy + 28)
    assert _px(marks[1], width, height) == (width - 103, height - 35, width - 1, height - 7)


@pytest.mark.parametrize(("width", "height"), [(660, 496), (4032, 3024), (800, 600), (2020, 646)])
def test_source_marks__unknown_format_is_not_guessed(width: int, height: int) -> None:
    assert source_marks(width, height) is None


def test_variants_for__crop_variants_need_a_vehicle() -> None:
    assert variants_for(has_vehicle=False) == ("full_frame",)
    assert variants_for(has_vehicle=True) == (*VARIANTS_CROP, "full_frame")
