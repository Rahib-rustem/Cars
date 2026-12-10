"""Primary-vehicle selection and boxes (VISION_PIPELINE §3.1; VIS-01, VIS-19, VIS-20)."""

import pytest
from hypothesis import given
from hypothesis import strategies as st

from avtoline_ml.domain.vision.detection import (
    Box,
    Detection,
    PrimarySelectionPolicy,
    crop_region,
    primary_vehicle,
)


def det(label: str, score: float, *xyxy: float) -> Detection:
    return Detection(label=label, score=score, box=Box(*xyxy))


def test_box__rejects_coordinates_outside_the_image() -> None:
    with pytest.raises(ValueError, match="invalid normalised box"):
        Box(0.5, 0.5, 1.2, 0.9)
    with pytest.raises(ValueError, match="invalid normalised box"):
        Box(0.6, 0.1, 0.4, 0.9)  # x1 > x2


def test_box_clamped__clips_and_orders_raw_model_output() -> None:
    assert Box.clamped(-0.1, 0.9, 0.5, 1.3) == Box(0.0, 0.9, 0.5, 1.0)
    assert Box.clamped(0.7, 0.2, 0.3, 0.1) == Box(0.3, 0.1, 0.7, 0.2)


@given(
    st.floats(-2, 2, allow_nan=False),
    st.floats(-2, 2, allow_nan=False),
    st.floats(-2, 2, allow_nan=False),
    st.floats(-2, 2, allow_nan=False),
    st.floats(0, 1, allow_nan=False),
)
def test_expanded_box__always_stays_inside_the_image(
    x1: float, y1: float, x2: float, y2: float, margin: float
) -> None:
    grown = Box.clamped(x1, y1, x2, y2).expanded(margin)
    assert 0.0 <= grown.x1 <= grown.x2 <= 1.0
    assert 0.0 <= grown.y1 <= grown.y2 <= 1.0


def test_no_detections__abstains() -> None:
    assert primary_vehicle([]) is None


def test_only_non_vehicles__abstains() -> None:
    assert primary_vehicle([det("person", 0.99, 0.1, 0.1, 0.9, 0.9)]) is None


def test_several_cars__picks_large_central_one_not_background_cars() -> None:
    """VIS-01: parking lot / showroom."""
    main = det("car", 0.90, 0.2, 0.25, 0.8, 0.85)
    background = [
        det("car", 0.97, 0.0, 0.0, 0.15, 0.12),
        det("car", 0.95, 0.85, 0.0, 1.0, 0.15),
    ]
    assert primary_vehicle([*background, main]) == main


def test_large_car_at_the_edge_vs_slightly_smaller_central_car__central_wins() -> None:
    edge = det("car", 0.95, 0.55, 0.0, 1.0, 0.5)  # area 0.225, far from centre
    central = det("car", 0.95, 0.3, 0.3, 0.75, 0.75)  # area 0.2025, at centre
    assert primary_vehicle([edge, central]) == central


@pytest.mark.parametrize("label", ["car", "truck", "bus", "motorbike"])
def test_every_vehicle_category_counts(label: str) -> None:
    """VIS-19: motorcycle, truck, bus listings are vehicles too."""
    only = det(label, 0.8, 0.2, 0.2, 0.8, 0.8)
    assert primary_vehicle([only]) == only


def test_tiny_car_in_a_wide_shot__abstains() -> None:
    """VIS-20: too small to identify → no primary rather than a wrong one."""
    assert primary_vehicle([det("car", 0.95, 0.45, 0.45, 0.55, 0.55)]) is None  # area 0.01


def test_low_confidence_vehicle__abstains() -> None:
    assert primary_vehicle([det("car", 0.3, 0.1, 0.1, 0.9, 0.9)]) is None


def test_policy_is_configurable() -> None:
    tiny = det("car", 0.95, 0.45, 0.45, 0.55, 0.55)
    assert primary_vehicle([tiny], PrimarySelectionPolicy(min_area=0.005)) == tiny


def test_crop_region__adds_margin_within_image() -> None:
    region = crop_region(det("car", 0.9, 0.0, 0.2, 0.5, 0.6), margin=0.1)
    assert (region.x1, region.y1, region.x2, region.y2) == pytest.approx((0.0, 0.16, 0.55, 0.64))
