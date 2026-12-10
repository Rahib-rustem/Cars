"""Bootstrap collection use cases (ML-BOOT-02, specs/bootstrap-data.md sections 4-6 and 9).

Each photo is fetched, processed in memory and dropped in the same step; only hashes, boxes, labels
and embeddings are stored. Progress is saved after every page, so a stop (window closed, source
block, photo cap, crash) resumes at the start of the interrupted page; photos already stored there
are skipped as seen.
"""

from collections.abc import Iterable
from dataclasses import dataclass, field
from enum import StrEnum

from avtoline_ml.application.bootstrap.ports import (
    BootstrapSource,
    BootstrapStore,
    CollectionWindow,
    PhotoProcessor,
    PhotoRejectedError,
    Progress,
    SourceBlockedError,
    SourceUnavailableError,
)
from avtoline_ml.domain.bootstrap.model import (
    PhotoLabels,
    SourceListing,
    Target,
    select_targets,
    source_ref_hash,
)

MAX_PHOTOS_PER_LISTING = 20  # spec section 5
LISTINGS_PER_PAGE = 24  # source page size (spec section 11)


class StopReason(StrEnum):
    DONE = "done"
    WINDOW_CLOSED = "window_closed"
    SOURCE_BLOCKED = "source_blocked"
    PHOTO_LIMIT = "photo_limit"


class _Outcome(StrEnum):
    STORED = "stored"
    SKIPPED = "skipped"  # seen before, failed or rejected


@dataclass(slots=True)
class RunStats:
    pages: int = 0
    listings: int = 0
    photos_new: int = 0
    photos_duplicate: int = 0
    photos_seen: int = 0
    photos_failed: int = 0
    pages_failed: int = 0
    stopped: StopReason = StopReason.DONE
    detail: str = field(default="", repr=False)

    @property
    def photos_processed(self) -> int:
        return self.photos_new + self.photos_duplicate


@dataclass(frozen=True, slots=True)
class CollectionPolicy:
    listings_per_model: int = 150  # phase A (spec section 5); newest first as the source returns
    max_photos_per_run: int | None = None  # safety cap for manual runs


class _Stop(Exception):  # noqa: N818 — internal control flow, never escapes this module
    def __init__(self, reason: StopReason, detail: str = "") -> None:
        super().__init__(reason)
        self.reason = reason
        self.detail = detail


class CollectBootstrap:
    def __init__(
        self,
        source: BootstrapSource,
        processor: PhotoProcessor,
        store: BootstrapStore,
        window: CollectionWindow,
        ref_key: bytes,
    ) -> None:
        self._source = source
        self._processor = processor
        self._store = store
        self._window = window
        self._key = ref_key

    # ── targets ────────────────────────────────────────────────────────────────────────────

    def count_targets(self, models: Iterable[tuple[str, str]]) -> RunStats:
        """Listing count per model from page 1 (spec section 4), saved as the target list."""
        stats = RunStats()
        counted: list[Target] = []
        try:
            for make_id, model_id in models:
                if not self._window.is_open():
                    stats.stopped = StopReason.WINDOW_CLOSED
                    break
                try:
                    page = self._source.page(make_id, model_id, 1)
                except SourceUnavailableError:
                    stats.pages_failed += 1
                    continue
                stats.pages += 1
                counted.append(Target(make_id, model_id, page.ads_count))
        except SourceBlockedError as exc:
            stats.stopped, stats.detail = StopReason.SOURCE_BLOCKED, str(exc)
        if counted:
            self._store.save_targets(counted)
        return stats

    # ── collection ─────────────────────────────────────────────────────────────────────────

    def collect(self, *, top: int | None, policy: CollectionPolicy) -> RunStats:
        """Collect the ``top`` most listed models (``None`` = all), most listed first."""
        stats = RunStats()
        try:
            for target in select_targets(self._store.targets(), top=top):
                self._collect_model(target, policy, stats)
        except _Stop as stop:
            stats.stopped, stats.detail = stop.reason, stop.detail
        return stats

    def _collect_model(self, target: Target, policy: CollectionPolicy, stats: RunStats) -> None:
        key = (target.make_id, target.model_id)
        progress = self._store.progress(*key)
        if progress.completed:
            return
        quota = min(policy.listings_per_model, target.ads_count)
        max_pages = -(-quota // LISTINGS_PER_PAGE)
        while progress.pages_done < max_pages and progress.listings_done < quota:
            if not self._window.is_open():
                raise _Stop(StopReason.WINDOW_CLOSED)
            page_no = progress.pages_done + 1
            try:
                page = self._source.page(target.make_id, target.model_id, page_no)
            except SourceBlockedError as exc:
                raise _Stop(StopReason.SOURCE_BLOCKED, str(exc)) from exc
            except SourceUnavailableError:
                stats.pages_failed += 1
                progress = Progress(page_no, progress.listings_done, progress.photos_done)
                self._store.save_progress(*key, progress)
                continue
            stats.pages += 1
            listings = page.listings[: quota - progress.listings_done]
            stored = 0
            try:
                for listing in listings:
                    stored += self._one_listing(listing, policy, stats)
                    stats.listings += 1
            except _Stop:
                self._store.save_progress(
                    *key,
                    Progress(progress.pages_done, progress.listings_done, progress.photos_done),
                )
                raise
            progress = Progress(
                page_no, progress.listings_done + len(listings), progress.photos_done + stored
            )
            self._store.save_progress(*key, progress)
            if not page.listings:
                break  # the source has no more listings for this model
        self._store.save_progress(
            *key,
            Progress(progress.pages_done, progress.listings_done, progress.photos_done, True),
        )

    def _one_listing(
        self, listing: SourceListing, policy: CollectionPolicy, stats: RunStats
    ) -> int:
        labels = PhotoLabels.of(listing)
        stored = 0
        for index, url in enumerate(listing.photo_urls[:MAX_PHOTOS_PER_LISTING]):
            ref = source_ref_hash(self._key, listing.ref, index)
            if self._one_photo(ref, url, labels, policy=policy, stats=stats) is _Outcome.STORED:
                stored += 1
        return stored

    def _one_photo(
        self,
        ref: bytes,
        url: str,
        labels: PhotoLabels,
        *,
        policy: CollectionPolicy,
        stats: RunStats,
    ) -> _Outcome:
        """Fetch → process → store → drop."""
        if self._store.seen(ref):
            stats.photos_seen += 1
            return _Outcome.SKIPPED
        cap = policy.max_photos_per_run
        if cap is not None and stats.photos_processed >= cap:
            raise _Stop(StopReason.PHOTO_LIMIT)
        try:
            # The bytes go straight into the processor and are not referenced afterwards.
            photo = self._processor.process(self._source.photo(url))
        except SourceBlockedError as exc:
            raise _Stop(StopReason.SOURCE_BLOCKED, str(exc)) from exc
        except (SourceUnavailableError, PhotoRejectedError):
            stats.photos_failed += 1
            return _Outcome.SKIPPED
        if self._store.save_photo(ref, photo, labels):
            stats.photos_new += 1
        else:
            stats.photos_duplicate += 1
        return _Outcome.STORED
