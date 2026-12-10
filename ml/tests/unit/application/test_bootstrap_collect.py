"""Bootstrap collection use case with in-memory fakes (BOOT-01, BOOT-03, spec sections 4-9)."""

from collections.abc import Sequence
from dataclasses import dataclass, field

import pytest

from avtoline_ml.application.bootstrap.collect import (
    CollectBootstrap,
    CollectionPolicy,
    StopReason,
)
from avtoline_ml.application.bootstrap.ports import (
    PhotoRejectedError,
    ProcessedPhoto,
    Progress,
    SourceBlockedError,
    SourceUnavailableError,
)
from avtoline_ml.domain.bootstrap.model import ListingPage, PhotoLabels, SourceListing, Target

KEY = b"k" * 32


def listing(ref: str, photos: int, *, make: str = "1", model: str = "10") -> SourceListing:
    urls = tuple(f"https://img/{ref}/{i}" for i in range(photos))
    return SourceListing(ref, make, model, 2015, "1", "2", "3", "4", urls)


@dataclass
class FakeSource:
    pages: dict[tuple[str, str, int], ListingPage]
    block_on_photo: str | None = None
    block_on_page: int | None = None
    fail_photos: set[str] = field(default_factory=set)
    bad_photos: set[str] = field(default_factory=set)
    fail_pages: set[int] = field(default_factory=set)
    requests: list[str] = field(default_factory=list)

    def page(self, make_id: str, model_id: str, page: int) -> ListingPage:
        self.requests.append(f"page:{make_id}/{model_id}/{page}")
        if self.block_on_page == page:
            raise SourceBlockedError("HTTP 403")
        if page in self.fail_pages:
            raise SourceUnavailableError("timeout")
        return self.pages.get((make_id, model_id, page), ListingPage(0, ()))

    def photo(self, url: str) -> bytes:
        self.requests.append(url)
        if url == self.block_on_photo:
            raise SourceBlockedError("HTTP 429")
        if url in self.fail_photos:
            raise SourceUnavailableError("timeout")
        return url.encode()


class FakeProcessor:
    backbone = "enc"
    pipeline_version = "test"

    def __init__(self, bad: set[str] | None = None, same_content: set[str] | None = None) -> None:
        self.bad = bad or set()
        self.same = same_content or set()

    def process(self, data: bytes) -> ProcessedPhoto:
        url = data.decode()
        if url in self.bad:
            raise PhotoRejectedError("not an image")
        sha = b"S" * 32 if url in self.same else url.encode().ljust(32, b".")[:32]
        return ProcessedPhoto(sha, 10, 10, None, None, {"full_frame": (1.0, 0.0)})


@dataclass
class FakeStore:
    refs: dict[bytes, tuple[bytes, PhotoLabels]] = field(default_factory=dict)
    photos: set[bytes] = field(default_factory=set)
    prog: dict[tuple[str, str], Progress] = field(default_factory=dict)
    tgts: list[Target] = field(default_factory=list)

    def seen(self, ref_hash: bytes) -> bool:
        return ref_hash in self.refs

    def save_photo(self, ref_hash: bytes, photo: ProcessedPhoto, labels: PhotoLabels) -> bool:
        self.refs[ref_hash] = (photo.sha256, labels)
        new = photo.sha256 not in self.photos
        self.photos.add(photo.sha256)
        return new

    def progress(self, make_id: str, model_id: str) -> Progress:
        return self.prog.get((make_id, model_id), Progress())

    def save_progress(self, make_id: str, model_id: str, progress: Progress) -> None:
        self.prog[(make_id, model_id)] = progress

    def save_targets(self, targets: Sequence[Target]) -> None:
        self.tgts = list(targets)

    def targets(self) -> list[Target]:
        return list(self.tgts)


@dataclass
class Window:
    open_for: int | None = None  # number of checks that return True

    def is_open(self) -> bool:
        if self.open_for is None:
            return True
        self.open_for -= 1
        return self.open_for >= 0


def make(
    source: FakeSource,
    store: FakeStore,
    window: Window | None = None,
    processor: FakeProcessor | None = None,
) -> CollectBootstrap:
    return CollectBootstrap(source, processor or FakeProcessor(), store, window or Window(), KEY)


def two_pages() -> dict[tuple[str, str, int], ListingPage]:
    page1 = ListingPage(30, tuple(listing(f"a{i}", 2) for i in range(24)))
    page2 = ListingPage(30, tuple(listing(f"b{i}", 2) for i in range(6)))
    return {("1", "10", 1): page1, ("1", "10", 2): page2}


# ── targets ─────────────────────────────────────────────────────────────────────────────────


def test_count_targets__stores_page1_counts() -> None:
    source = FakeSource({("1", "10", 1): ListingPage(30, ()), ("2", "20", 1): ListingPage(7, ())})
    store = FakeStore()
    stats = make(source, store).count_targets([("1", "10"), ("2", "20")])
    assert store.tgts == [Target("1", "10", 30), Target("2", "20", 7)]
    assert stats.pages == 2


def test_count_targets__block_stops_but_keeps_counted() -> None:
    source = FakeSource({("1", "10", 1): ListingPage(30, ())}, block_on_page=1)
    store = FakeStore()
    stats = make(source, store).count_targets([("1", "10")])
    assert stats.stopped is StopReason.SOURCE_BLOCKED
    assert store.tgts == []


# ── collection ──────────────────────────────────────────────────────────────────────────────


def test_collect__stores_every_photo_with_labels_and_completes_model() -> None:
    source = FakeSource(two_pages())
    store = FakeStore(tgts=[Target("1", "10", 30)])
    stats = make(source, store).collect(top=None, policy=CollectionPolicy())
    assert stats.stopped is StopReason.DONE
    assert stats.photos_new == 60
    assert stats.listings == 30
    assert store.prog[("1", "10")] == Progress(2, 30, 60, True)
    (_, labels) = next(iter(store.refs.values()))
    assert labels == PhotoLabels("1", "10", 2015, "1", "2", "3", "4")


def test_collect__listing_quota_limits_pages_and_listings() -> None:
    source = FakeSource(two_pages())
    store = FakeStore(tgts=[Target("1", "10", 30)])
    stats = make(source, store).collect(top=None, policy=CollectionPolicy(listings_per_model=10))
    assert stats.listings == 10
    assert "page:1/10/2" not in source.requests


def test_collect__photos_per_listing_capped_at_20() -> None:
    pages = {("1", "10", 1): ListingPage(1, (listing("x", 30),))}
    store = FakeStore(tgts=[Target("1", "10", 1)])
    stats = make(FakeSource(pages), store).collect(top=None, policy=CollectionPolicy())
    assert stats.photos_new == 20


def test_collect__same_photo_in_two_listings_is_one_photo_two_refs() -> None:
    """BOOT-03."""
    pages = {("1", "10", 1): ListingPage(2, (listing("x", 1), listing("y", 1)))}
    store = FakeStore(tgts=[Target("1", "10", 2)])
    processor = FakeProcessor(same_content={"https://img/x/0", "https://img/y/0"})
    stats = make(FakeSource(pages), store, processor=processor).collect(
        top=None, policy=CollectionPolicy()
    )
    assert (stats.photos_new, stats.photos_duplicate) == (1, 1)
    assert len(store.refs) == 2
    assert len(store.photos) == 1


def test_collect__failed_and_rejected_photos_are_skipped_not_fatal() -> None:
    pages = {("1", "10", 1): ListingPage(1, (listing("x", 3),))}
    source = FakeSource(pages, fail_photos={"https://img/x/0"})
    processor = FakeProcessor(bad={"https://img/x/1"})
    store = FakeStore(tgts=[Target("1", "10", 1)])
    stats = make(source, store, processor=processor).collect(top=None, policy=CollectionPolicy())
    assert (stats.photos_new, stats.photos_failed) == (1, 2)
    assert store.prog[("1", "10")].completed


def test_collect__failed_page_is_skipped_and_counted() -> None:
    source = FakeSource(two_pages(), fail_pages={1})
    store = FakeStore(tgts=[Target("1", "10", 30)])
    stats = make(source, store).collect(top=None, policy=CollectionPolicy())
    assert stats.pages_failed == 1
    assert stats.listings == 6


def test_collect__empty_page_ends_the_model() -> None:
    store = FakeStore(tgts=[Target("1", "10", 500)])
    source = FakeSource({("1", "10", 1): ListingPage(500, (listing("x", 1),))})
    make(source, store).collect(top=None, policy=CollectionPolicy())
    assert store.prog[("1", "10")].completed
    assert source.requests.count("page:1/10/3") == 0


def test_collect__most_listed_models_first_and_top_limit() -> None:
    pages = {
        ("1", "10", 1): ListingPage(1, (listing("a", 1, model="10"),)),
        ("2", "20", 1): ListingPage(5, (listing("b", 1, make="2", model="20"),)),
    }
    source = FakeSource(pages)
    store = FakeStore(tgts=[Target("1", "10", 1), Target("2", "20", 5)])
    make(source, store).collect(top=1, policy=CollectionPolicy())
    assert source.requests[0] == "page:2/20/1"
    assert not any(r.startswith("page:1/10") for r in source.requests)


# ── stopping and resuming (BOOT-01) ─────────────────────────────────────────────────────────


def test_block_mid_page__progress_stays_at_page_start_and_resume_finishes_without_repeats() -> None:
    source = FakeSource(two_pages(), block_on_photo="https://img/a5/1")
    store = FakeStore(tgts=[Target("1", "10", 30)])
    first = make(source, store).collect(top=None, policy=CollectionPolicy())
    assert first.stopped is StopReason.SOURCE_BLOCKED
    assert store.prog[("1", "10")] == Progress(0, 0, 0)
    stored_before = len(store.refs)
    assert stored_before == 11  # a0..a4 (2 each) + a5/0

    source.block_on_photo = None
    source.requests.clear()
    second = make(source, store).collect(top=None, policy=CollectionPolicy())
    assert second.stopped is StopReason.DONE
    assert second.photos_seen == stored_before  # nothing fetched twice
    assert sum(r.startswith("https://img/a0") for r in source.requests) == 0
    assert len(store.refs) == 60
    assert store.prog[("1", "10")] == Progress(2, 30, 60 - stored_before, True)


def test_window_closing__stops_before_next_page() -> None:
    source = FakeSource(two_pages())
    store = FakeStore(tgts=[Target("1", "10", 30)])
    stats = make(source, store, Window(open_for=1)).collect(top=None, policy=CollectionPolicy())
    assert stats.stopped is StopReason.WINDOW_CLOSED
    assert store.prog[("1", "10")] == Progress(1, 24, 48)


def test_block_on_page__stops_the_run() -> None:
    source = FakeSource(two_pages(), block_on_page=2)
    store = FakeStore(tgts=[Target("1", "10", 30)])
    stats = make(source, store).collect(top=None, policy=CollectionPolicy())
    assert stats.stopped is StopReason.SOURCE_BLOCKED
    assert stats.detail == "HTTP 403"
    assert store.prog[("1", "10")] == Progress(1, 24, 48)


@pytest.mark.parametrize("cap", [0, 5])
def test_photo_cap__stops_cleanly(cap: int) -> None:
    source = FakeSource(two_pages())
    store = FakeStore(tgts=[Target("1", "10", 30)])
    stats = make(source, store).collect(top=None, policy=CollectionPolicy(max_photos_per_run=cap))
    assert stats.stopped is StopReason.PHOTO_LIMIT
    assert stats.photos_new == cap
    assert store.prog[("1", "10")] == Progress(0, 0, 0)


def test_completed_model_is_not_requested_again() -> None:
    source = FakeSource(two_pages())
    store = FakeStore(tgts=[Target("1", "10", 30)], prog={("1", "10"): Progress(2, 30, 60, True)})
    make(source, store).collect(top=None, policy=CollectionPolicy())
    assert source.requests == []
