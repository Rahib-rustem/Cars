"""Bootstrap domain: reference hashes, target ranking, variant geometry (spec sections 4-7)."""

import pytest

from avtoline_ml.domain.bootstrap.model import (
    SourceListing,
    Target,
    plan_variants,
    relative_to,
    select_targets,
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


def test_relative_to__maps_into_crop_coordinates_or_none() -> None:
    crop = Box(0.5, 0.5, 1.0, 1.0)
    mark = Box(0.75, 0.75, 1.0, 1.0)
    inner = relative_to(mark, crop)
    assert inner is not None
    assert (inner.x1, inner.y1, inner.x2, inner.y2) == pytest.approx((0.5, 0.5, 1.0, 1.0))
    assert relative_to(Box(0.0, 0.0, 0.2, 0.2), crop) is None


def test_variants_for__depends_on_vehicle_and_mark() -> None:
    assert variants_for(has_vehicle=False, has_mark=True) == ("full_frame",)
    assert variants_for(has_vehicle=True, has_mark=False) == (
        "base",
        "flip",
        "jitter",
        "erase",
        "full_frame",
    )
    assert "masked" in variants_for(has_vehicle=True, has_mark=True)
