"""Detections and primary-vehicle selection (VISION_PIPELINE §3.1, cases VIS-01, VIS-19, VIS-20).

Coordinates are normalised to 0..1 relative to the image (x to the right, y down), so the logic does
not depend on image size.
"""

import math
from collections.abc import Iterable
from dataclasses import dataclass

# COCO class names as the detector reports them ("motorbike" is the checkpoint's spelling).
VEHICLE_LABELS: frozenset[str] = frozenset({"car", "truck", "bus", "motorbike"})


@dataclass(frozen=True, slots=True)
class Box:
    """Axis-aligned box in normalised coordinates."""

    x1: float
    y1: float
    x2: float
    y2: float

    def __post_init__(self) -> None:
        if not (0.0 <= self.x1 <= self.x2 <= 1.0 and 0.0 <= self.y1 <= self.y2 <= 1.0):
            msg = f"invalid normalised box: {self}"
            raise ValueError(msg)

    @classmethod
    def clamped(cls, x1: float, y1: float, x2: float, y2: float) -> "Box":
        """Box from raw model output, clipped into the image."""

        def clip(v: float) -> float:
            return min(1.0, max(0.0, v))

        cx1, cx2 = sorted((clip(x1), clip(x2)))
        cy1, cy2 = sorted((clip(y1), clip(y2)))
        return cls(cx1, cy1, cx2, cy2)

    @property
    def width(self) -> float:
        return self.x2 - self.x1

    @property
    def height(self) -> float:
        return self.y2 - self.y1

    @property
    def area(self) -> float:
        return self.width * self.height

    @property
    def center(self) -> tuple[float, float]:
        return ((self.x1 + self.x2) / 2, (self.y1 + self.y2) / 2)

    def expanded(self, margin: float) -> "Box":
        """Grow by ``margin`` x width/height on every side, clipped to the image."""
        dx, dy = self.width * margin, self.height * margin
        return Box.clamped(self.x1 - dx, self.y1 - dy, self.x2 + dx, self.y2 + dy)


@dataclass(frozen=True, slots=True)
class Detection:
    label: str
    score: float
    box: Box

    @property
    def is_vehicle(self) -> bool:
        return self.label in VEHICLE_LABELS


@dataclass(frozen=True, slots=True)
class PrimarySelectionPolicy:
    """Thresholds for choosing the photo's main vehicle; configuration, not code."""

    min_score: float = 0.5
    # A vehicle smaller than this share of the image is too small to identify (VIS-20 → abstain).
    min_area: float = 0.02
    # How much a central position counts against size (0 = size only).
    centrality_weight: float = 0.5


def _centrality(box: Box) -> float:
    """1.0 at the image centre, 0.0 at a corner."""
    cx, cy = box.center
    distance = math.hypot(cx - 0.5, cy - 0.5)
    return max(0.0, 1.0 - distance / math.hypot(0.5, 0.5))


def primary_vehicle(
    detections: Iterable[Detection], policy: PrimarySelectionPolicy | None = None
) -> Detection | None:
    """The photo's main vehicle: large and central (VIS-01), any vehicle class (VIS-19).

    Returns ``None`` when no vehicle is confident and large enough — the caller abstains rather
    than guessing (VIS-20).
    """
    p = policy or PrimarySelectionPolicy()
    candidates = [
        d
        for d in detections
        if d.is_vehicle and d.score >= p.min_score and d.box.area >= p.min_area
    ]
    if not candidates:
        return None

    def rank(d: Detection) -> tuple[float, float]:
        weight = (1.0 - p.centrality_weight) + p.centrality_weight * _centrality(d.box)
        return (d.box.area * weight, d.score)

    return max(candidates, key=rank)


def crop_region(detection: Detection, margin: float = 0.05) -> Box:
    """Region to crop for vehicle-level models: the box with a small context margin."""
    return detection.box.expanded(margin)
