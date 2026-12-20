"""Ports for bootstrap collection; adapters live in ``infrastructure.bootstrap``."""

from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from typing import Protocol

from avtoline_ml.domain.bootstrap.model import ListingPage, PhotoLabels, Target
from avtoline_ml.domain.vision.detection import Box


class SourceBlockedError(RuntimeError):
    """The source refused us (403/429/503) or a cool-down is running: stop all traffic."""


class SourceUnavailableError(RuntimeError):
    """A request failed after retries (timeout, 5xx other than 503, bad payload): skip it."""


class PhotoRejectedError(ValueError):
    """The bytes are not a usable photo (not an image, too large, …): skip it."""


class BootstrapSource(Protocol):
    def page(self, make_id: str, model_id: str, page: int) -> ListingPage: ...

    def photo(self, url: str) -> bytes: ...


@dataclass(frozen=True, slots=True)
class ProcessedPhoto:
    """Everything kept from one photo. No pixels: hashes, geometry and embeddings only."""

    sha256: bytes
    width: int
    height: int
    vehicle_box: Box | None
    mark_boxes: Sequence[Box]
    embeddings: Mapping[str, Sequence[float]]  # variant → vector


class PhotoProcessor(Protocol):
    @property
    def backbone(self) -> str: ...

    @property
    def pipeline_version(self) -> str: ...

    def process(self, data: bytes) -> ProcessedPhoto: ...


@dataclass(frozen=True, slots=True)
class Progress:
    pages_done: int = 0
    listings_done: int = 0
    photos_done: int = 0
    completed: bool = False


class BootstrapStore(Protocol):
    def seen(self, ref_hash: bytes) -> bool: ...

    def save_photo(self, ref_hash: bytes, photo: ProcessedPhoto, labels: PhotoLabels) -> bool:
        """Store photo, reference and embeddings atomically; ``False`` if the photo (same
        content) was already stored and only the reference was added."""
        ...

    def progress(self, make_id: str, model_id: str) -> Progress: ...

    def save_progress(self, make_id: str, model_id: str, progress: Progress) -> None: ...

    def save_targets(self, targets: Sequence[Target]) -> None: ...

    def targets(self) -> list[Target]: ...


class CollectionWindow(Protocol):
    def is_open(self) -> bool: ...
