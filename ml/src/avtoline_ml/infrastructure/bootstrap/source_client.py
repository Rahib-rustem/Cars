"""HTTP client for the local-market source (ADR-0014, specs/bootstrap-data.md sections 3 and 9).

Politeness is not optional:
- every request takes a slot from ONE budget shared with every process that talks to the source
  (catalogue checks included): same throttle file, same state format and rules as
  ``scripts/fetch-external-autocatalog.py`` (spacing + jitter, hourly cap, shared cool-down);
- the catalogue checks come first: our own, slower limits never move their next slot;
- the first 403/429/503 opens the shared breaker (1 h cool-down, 12 h for a repeat within 24 h) and
  stops the run; there are no retries on a refusal;
- each request has an idle timeout and a total deadline (stalled connections are a known pattern).

Addresses are never logged or stored; log lines carry only make/model ids and page numbers.
"""

import fcntl
import json
import random
import time
import urllib.error
import urllib.request
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from avtoline_ml.application.bootstrap.ports import SourceBlockedError, SourceUnavailableError
from avtoline_ml.domain.bootstrap.model import ListingPage, SourceListing

BLOCK_STATUSES = frozenset({403, 429, 503})
FIRST_BLOCK_COOLDOWN_S = 3600.0
REPEAT_BLOCK_COOLDOWN_S = 12 * 3600.0
HOUR_S = 3600.0
PACE_FILE = "source-pace.json"  # written for the catalogue checks; read only here
MIN_SHARED_GAP_S = 1.0
MAX_PHOTO_BYTES = 8 * 1024 * 1024
MAX_PAGE_BYTES = 4 * 1024 * 1024
USER_AGENT = "CarsAzCatalog/1.0"  # the identity the backend and catalogue scripts already use


@dataclass(frozen=True, slots=True)
class Pace:
    min_interval_s: float = 6.0
    jitter_s: float = 4.0
    hourly_cap: int = 450
    idle_timeout_s: float = 20.0
    total_deadline_s: float = 30.0
    retries: int = 2  # for timeouts / non-blocking 5xx only
    retry_backoff_s: tuple[float, ...] = (10.0, 30.0)


class SharedThrottle:
    """The cross-process request budget (file lock + JSON state)."""

    def __init__(
        self,
        path: Path,
        pace: Pace,
        *,
        clock: Callable[[], float] = time.time,
        sleep: Callable[[float], None] = time.sleep,
        rng: random.Random | None = None,
    ) -> None:
        self._path = path
        self._pace = pace
        self._clock = clock
        self._sleep = sleep
        self._rng = rng or random.Random()  # noqa: S311 — request jitter, not security
        self._own_next = 0.0

    def _update(self, fn: Callable[[dict[str, Any], float], Any]) -> Any:
        self._path.parent.mkdir(parents=True, exist_ok=True)
        with self._path.open("a+", encoding="utf-8") as fh:
            fcntl.flock(fh, fcntl.LOCK_EX)
            fh.seek(0)
            try:
                state = json.loads(fh.read() or "{}")
            except ValueError:
                state = {}
            result = fn(state, self._clock())
            fh.seek(0)
            fh.truncate()
            fh.write(json.dumps(state))
            return result

    def _shared_gap(self) -> float:
        """Seconds the next caller, whoever it is, waits after our request: the pace the catalogue
        checks run at (``source-pace.json`` next to the state file), ours when there is none."""
        low, jitter = self._pace.min_interval_s, self._pace.jitter_s
        try:
            live = json.loads(self._path.with_name(PACE_FILE).read_text(encoding="utf-8"))
            low, jitter = float(live["minIntervalS"]), float(live["jitterS"])
        except (OSError, ValueError, KeyError, TypeError):
            pass
        return max(low, MIN_SHARED_GAP_S) + self._rng.uniform(0, max(jitter, 0.0))

    def acquire(self) -> None:
        """Wait for a request slot; raises while a cool-down is running.

        The catalogue checks use the same budget and come first. So everything that is only our
        own limit (our slower spacing, our lower hourly cap) is waited for here, without reserving:
        writing it into the shared state would make the checks wait for it too.
        """
        pace = self._pace

        def reserve(state: dict[str, Any], now: float) -> tuple[bool, float]:
            cooldown = float(state.get("cooldownUntil", 0.0))
            if cooldown > now:
                code = state.get("lastBlock", {}).get("code")
                msg = f"source cool-down after HTTP {code} for another {int(cooldown - now)} s"
                raise SourceBlockedError(msg)
            start = max(now, float(state.get("next", 0.0)))
            hour_end = float(state.get("hourStart", 0.0)) + HOUR_S
            if start < hour_end and int(state.get("hourCount", 0)) >= pace.hourly_cap:
                return False, hour_end - now  # the state stays as it was
            day = time.strftime("%Y-%m-%d", time.localtime(start))
            if state.get("day") != day:
                state["day"], state["dayCount"] = day, 0
            if start >= hour_end:
                state["hourStart"], state["hourCount"] = start, 0
            state["dayCount"] = int(state.get("dayCount", 0)) + 1
            state["hourCount"] = int(state.get("hourCount", 0)) + 1
            state["next"] = start + self._shared_gap()
            return True, start - now

        if (own := self._own_next - self._clock()) > 0:
            self._sleep(own)
        granted = False
        while not granted:
            granted, delay = self._update(reserve)
            if delay > 0:
                self._sleep(delay)
        self._own_next = self._clock() + pace.min_interval_s + self._rng.uniform(0, pace.jitter_s)

    def report_block(self, code: int) -> float:
        """Open the shared breaker; returns the cool-down end (epoch seconds)."""

        def block(state: dict[str, Any], now: float) -> float:
            recent = [t for t in state.get("blocks24h", []) if now - t < 24 * 3600]
            pause = FIRST_BLOCK_COOLDOWN_S if not recent else REPEAT_BLOCK_COOLDOWN_S
            state["blocks24h"] = [*recent, now]
            state["blockStreak"] = int(state.get("blockStreak", 0)) + 1
            state["cooldownUntil"] = max(float(state.get("cooldownUntil", 0.0)), now + pause)
            state["lastBlock"] = {"code": code, "at": now}
            return float(state["cooldownUntil"])

        return float(self._update(block))


class Transport:
    """One GET with an idle timeout and a total deadline. Replaceable in tests."""

    def get(self, url: str, *, referer: str, accept: str, max_bytes: int, pace: Pace) -> bytes:
        request = urllib.request.Request(  # noqa: S310 — https enforced by settings
            url, headers={"User-Agent": USER_AGENT, "Accept": accept, "Referer": referer}
        )
        deadline = time.monotonic() + pace.total_deadline_s
        with urllib.request.urlopen(request, timeout=pace.idle_timeout_s) as response:  # noqa: S310
            chunks: list[bytes] = []
            size = 0
            while chunk := response.read(64 * 1024):
                size += len(chunk)
                if size > max_bytes:
                    msg = "response larger than allowed"
                    raise SourceUnavailableError(msg)
                if time.monotonic() > deadline:
                    msg = "total deadline exceeded"
                    raise TimeoutError(msg)
                chunks.append(chunk)
            return b"".join(chunks)


def _id(node: object) -> str | None:
    if isinstance(node, dict):
        value = node.get("id")
        return None if value is None else str(value)
    return None


def parse_page(payload: bytes, make_id: str, model_id: str) -> ListingPage:
    """Read only the fields we use (spec section 11); everything else is ignored."""
    try:
        root = json.loads(payload)
        ads = root.get("ads") or []
        count = int(root.get("ads_count") or 0)
    except (ValueError, AttributeError, TypeError) as exc:
        msg = "unexpected listing page payload"
        raise SourceUnavailableError(msg) from exc
    listings = []
    for ad in ads:
        if not isinstance(ad, dict) or ad.get("id") is None:
            continue
        photos = tuple(p for p in (ad.get("photos") or []) if isinstance(p, str))
        year = ad.get("year")
        listings.append(
            SourceListing(
                ref=str(ad["id"]),
                make_id=make_id,
                model_id=model_id,
                year=int(year) if isinstance(year, int) else None,
                body_type=_id(ad.get("category")),
                color=_id(ad.get("color")),
                fuel=_id(ad.get("fuel_type")),
                # The source's "gear" is the gearbox, which is our "transmission";
                # the source's "transmission" is the drivetrain (not used).
                transmission=_id(ad.get("gear")),
                photo_urls=photos,
            )
        )
    return ListingPage(ads_count=count, listings=tuple(listings))


class SourceClient:
    """``BootstrapSource`` adapter."""

    def __init__(
        self,
        base_url: str,
        throttle: SharedThrottle,
        pace: Pace,
        *,
        transport: Transport | None = None,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self._base = base_url.rstrip("/")
        self._throttle = throttle
        self._pace = pace
        self._transport = transport or Transport()
        self._sleep = sleep

    def _fetch(self, url: str, *, accept: str, max_bytes: int) -> bytes:
        attempts = self._pace.retries + 1
        for attempt in range(attempts):
            self._throttle.acquire()
            try:
                return self._transport.get(
                    url,
                    referer=f"{self._base}/autos",
                    accept=accept,
                    max_bytes=max_bytes,
                    pace=self._pace,
                )
            except urllib.error.HTTPError as exc:
                if exc.code in BLOCK_STATUSES:
                    until = self._throttle.report_block(exc.code)
                    msg = f"source answered HTTP {exc.code}; shared cool-down until {int(until)}"
                    raise SourceBlockedError(msg) from exc
                if exc.code < 500 or attempt == attempts - 1:  # noqa: PLR2004
                    msg = f"HTTP {exc.code}"
                    raise SourceUnavailableError(msg) from exc
            except (TimeoutError, urllib.error.URLError, ConnectionError, OSError) as exc:
                if attempt == attempts - 1:
                    msg = f"request failed: {type(exc).__name__}"
                    raise SourceUnavailableError(msg) from exc
            backoff = self._pace.retry_backoff_s
            self._sleep(backoff[min(attempt, len(backoff) - 1)])
        msg = "unreachable"  # pragma: no cover
        raise SourceUnavailableError(msg)  # pragma: no cover

    def page(self, make_id: str, model_id: str, page: int) -> ListingPage:
        if not (make_id.isdigit() and model_id.isdigit()) or page < 1:
            msg = "make/model ids must be numeric catalogue ids and page >= 1"
            raise ValueError(msg)
        url = f"{self._base}/api/v2/autos?q[make][]={make_id}&q[model][]={model_id}&page={page}"
        payload = self._fetch(url, accept="application/json", max_bytes=MAX_PAGE_BYTES)
        return parse_page(payload, make_id, model_id)

    def photo(self, url: str) -> bytes:
        if not url.startswith("https://"):
            msg = "photo address is not https"
            raise SourceUnavailableError(msg)
        return self._fetch(url, accept="image/*", max_bytes=MAX_PHOTO_BYTES)
