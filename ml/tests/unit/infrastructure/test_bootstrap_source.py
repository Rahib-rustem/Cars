"""Source client: shared throttle (catalogue-compatible), breaker, retries, parsing (spec 9, 11)."""

import json
import random
import urllib.error
from email.message import Message
from pathlib import Path

import pytest

from avtoline_ml.application.bootstrap.ports import SourceBlockedError, SourceUnavailableError
from avtoline_ml.infrastructure.bootstrap.source_client import (
    Pace,
    SharedThrottle,
    SourceClient,
    parse_page,
)

PACE = Pace(min_interval_s=6.0, jitter_s=4.0, hourly_cap=3, retry_backoff_s=(10.0, 30.0))


class Clock:
    def __init__(self, now: float = 1_800_000_000.0) -> None:
        self.now = now
        self.slept: list[float] = []

    def __call__(self) -> float:
        return self.now

    def sleep(self, seconds: float) -> None:
        self.slept.append(seconds)
        self.now += seconds


def throttle(tmp_path: Path, clock: Clock) -> SharedThrottle:
    return SharedThrottle(
        tmp_path / "throttle.json",
        PACE,
        clock=clock,
        sleep=clock.sleep,
        rng=random.Random(1),  # noqa: S311
    )


# ── shared throttle ─────────────────────────────────────────────────────────────────────────


def test_throttle__spaces_requests_by_interval_plus_jitter(tmp_path: Path) -> None:
    clock = Clock()
    t = throttle(tmp_path, clock)
    t.acquire()
    t.acquire()
    assert clock.slept
    assert 6.0 <= clock.slept[0] <= 10.0


def test_throttle__state_file_uses_the_catalogue_scripts_format(tmp_path: Path) -> None:
    """Same keys as scripts/fetch-external-autocatalog.py, so both share one budget."""
    clock = Clock()
    throttle(tmp_path, clock).acquire()
    state = json.loads((tmp_path / "throttle.json").read_text())
    assert {"next", "day", "dayCount", "hourStart", "hourCount"} <= state.keys()


def test_throttle__respects_a_slot_reserved_by_another_process(tmp_path: Path) -> None:
    clock = Clock()
    (tmp_path / "throttle.json").write_text(json.dumps({"next": clock.now + 100}))
    throttle(tmp_path, clock).acquire()
    assert clock.slept == [100.0]


def test_throttle__hourly_cap_moves_to_next_hour(tmp_path: Path) -> None:
    clock = Clock()
    t = throttle(tmp_path, clock)
    for _ in range(3):
        t.acquire()
    start = json.loads((tmp_path / "throttle.json").read_text())["hourStart"]
    t.acquire()
    assert clock.now >= start + 3600


def _queue_state(now: float, **extra: float) -> dict[str, float]:
    return {"next": now + 2, "hourStart": now - 600, "hourCount": 100, **extra}


def test_throttle__spent_cap_leaves_the_catalogue_checks_alone(tmp_path: Path) -> None:
    """Before: reaching OUR cap moved the shared slot to the next hour, so the checks waited too."""
    clock = Clock()
    path = tmp_path / "throttle.json"
    busy = _queue_state(clock.now, hourCount=PACE.hourly_cap)
    path.write_text(json.dumps(busy))
    seen: list[dict[str, float]] = []

    def sleep(seconds: float) -> None:
        seen.append(json.loads(path.read_text()))
        clock.sleep(seconds)

    SharedThrottle(path, PACE, clock=clock, sleep=sleep, rng=random.Random(1)).acquire()  # noqa: S311
    assert seen[0] == busy  # untouched while we wait for the hour to end
    assert clock.slept[0] == pytest.approx(3000)
    assert json.loads(path.read_text())["hourCount"] == 1


def test_throttle__cap_spent_again_while_waiting__waits_again(tmp_path: Path) -> None:
    clock = Clock()
    path = tmp_path / "throttle.json"
    path.write_text(json.dumps(_queue_state(clock.now, hourCount=PACE.hourly_cap)))

    def sleep(seconds: float) -> None:
        clock.sleep(seconds)
        if len(clock.slept) == 1:  # the checks started a new hour and filled it first
            path.write_text(
                json.dumps(_queue_state(clock.now, hourStart=clock.now, hourCount=PACE.hourly_cap))
            )

    SharedThrottle(path, PACE, clock=clock, sleep=sleep, rng=random.Random(1)).acquire()  # noqa: S311
    assert clock.slept[:2] == [pytest.approx(3000), pytest.approx(3600)]


def test_throttle__cool_down_opened_while_waiting_stops_us(tmp_path: Path) -> None:
    clock = Clock()
    path = tmp_path / "throttle.json"
    path.write_text(json.dumps(_queue_state(clock.now, hourCount=PACE.hourly_cap)))

    def sleep(seconds: float) -> None:
        clock.sleep(seconds)
        path.write_text(json.dumps({"cooldownUntil": clock.now + 60, "lastBlock": {"code": 403}}))

    with pytest.raises(SourceBlockedError, match="403"):
        SharedThrottle(path, PACE, clock=clock, sleep=sleep).acquire()


def test_throttle__our_slow_spacing_is_ours_only(tmp_path: Path) -> None:
    """The checks wait their own 2.2-5.2 s after our request; we wait our 6-10 s."""
    clock = Clock()
    (tmp_path / "source-pace.json").write_text('{"minIntervalS": 2.2, "jitterS": 3.0}')
    t = throttle(tmp_path, clock)
    t.acquire()
    first = clock.now
    shared_next = json.loads((tmp_path / "throttle.json").read_text())["next"]
    assert 2.2 <= shared_next - first <= 5.2
    t.acquire()
    assert 6.0 <= clock.now - first <= 10.0


@pytest.mark.parametrize("content", ["", "not json", "[]", '{"minIntervalS": null}'])
def test_throttle__unreadable_pace_file__own_pace(tmp_path: Path, content: str) -> None:
    clock = Clock()
    (tmp_path / "source-pace.json").write_text(content)
    throttle(tmp_path, clock).acquire()
    assert 6.0 <= json.loads((tmp_path / "throttle.json").read_text())["next"] - clock.now <= 10.0


def test_throttle__cool_down_written_by_anyone_stops_us(tmp_path: Path) -> None:
    clock = Clock()
    (tmp_path / "throttle.json").write_text(
        json.dumps({"cooldownUntil": clock.now + 600, "lastBlock": {"code": 403}})
    )
    with pytest.raises(SourceBlockedError, match="403"):
        throttle(tmp_path, clock).acquire()


def test_block__first_one_hour_then_twelve_hours(tmp_path: Path) -> None:
    clock = Clock()
    t = throttle(tmp_path, clock)
    assert t.report_block(403) == clock.now + 3600
    clock.now += 4000
    assert t.report_block(429) == clock.now + 12 * 3600


# ── client ──────────────────────────────────────────────────────────────────────────────────


class FakeTransport:
    def __init__(self, responses: list[bytes | Exception]) -> None:
        self.responses = responses
        self.urls: list[str] = []

    def get(self, url: str, **_: object) -> bytes:
        self.urls.append(url)
        item = self.responses.pop(0)
        if isinstance(item, Exception):
            raise item
        return item


def http_error(code: int) -> urllib.error.HTTPError:
    return urllib.error.HTTPError("https://src", code, "x", Message(), None)


def client(tmp_path: Path, responses: list[bytes | Exception]) -> tuple[SourceClient, Clock]:
    clock = Clock()
    transport = FakeTransport(responses)
    c = SourceClient(
        "https://src.example/",
        throttle(tmp_path, clock),
        PACE,
        transport=transport,  # type: ignore[arg-type]
        sleep=clock.sleep,
    )
    return c, clock


PAGE = json.dumps(
    {
        "ads_count": 31,
        "ads": [
            {
                "id": 7,
                "year": 2015,
                "category": {"id": 1, "name": "Sedan"},
                "color": {"id": 4, "name": "Black"},
                "fuel_type": {"id": 2, "name": "Hybrid"},
                "gear": {"id": 3, "name": "Automatic"},
                "transmission": {"id": 9, "name": "Front"},
                "photos": ["https://cdn/1.jpg", "https://cdn/2.jpg", 5],
                "contact": {"phone": "+994 50 000 00 00"},
                "description": "text",
                "price": 15000,
            },
            {"no_id": True},
        ],
    }
).encode()


def test_parse_page__reads_only_needed_fields_gear_is_our_transmission() -> None:
    page = parse_page(PAGE, "23", "946")
    assert page.ads_count == 31
    (only,) = page.listings
    assert (only.ref, only.make_id, only.model_id, only.year) == ("7", "23", "946", 2015)
    assert (only.body_type, only.color, only.fuel, only.transmission) == ("1", "4", "2", "3")
    assert only.photo_urls == ("https://cdn/1.jpg", "https://cdn/2.jpg")
    assert not hasattr(only, "contact")


def test_parse_page__garbage_is_unavailable() -> None:
    with pytest.raises(SourceUnavailableError):
        parse_page(b"<html>", "1", "2")


def test_page__builds_request_from_numeric_ids_only(tmp_path: Path) -> None:
    c, _ = client(tmp_path, [PAGE])
    c.page("23", "946", 2)
    with pytest.raises(ValueError, match="numeric"):
        c.page("23&x=1", "946", 1)


def test_refusal__opens_shared_breaker_without_retry(tmp_path: Path) -> None:
    c, _ = client(tmp_path, [http_error(403), PAGE])
    with pytest.raises(SourceBlockedError):
        c.page("1", "2", 1)
    state = json.loads((tmp_path / "throttle.json").read_text())
    assert state["lastBlock"]["code"] == 403
    with pytest.raises(SourceBlockedError):  # everyone is now in the cool-down
        c.page("1", "2", 1)


def test_timeouts_and_5xx__retried_with_backoff_then_unavailable(tmp_path: Path) -> None:
    c, clock = client(tmp_path, [TimeoutError(), http_error(502), http_error(500)])
    with pytest.raises(SourceUnavailableError):
        c.page("1", "2", 1)
    assert 10.0 in clock.slept
    assert 30.0 in clock.slept


def test_timeout_then_success(tmp_path: Path) -> None:
    c, _ = client(tmp_path, [TimeoutError(), PAGE])
    assert c.page("1", "2", 1).ads_count == 31


def test_4xx_other_than_refusal__not_retried(tmp_path: Path) -> None:
    c, _ = client(tmp_path, [http_error(404), PAGE])
    with pytest.raises(SourceUnavailableError, match="404"):
        c.page("1", "2", 1)


def test_photo__only_https(tmp_path: Path) -> None:
    c, _ = client(tmp_path, [b"img"])
    with pytest.raises(SourceUnavailableError, match="https"):
        c.photo("http://cdn/1.jpg")
    assert c.photo("https://cdn/1.jpg") == b"img"


def test_errors_never_carry_the_address(tmp_path: Path) -> None:
    c, _ = client(tmp_path, [http_error(404)])
    with pytest.raises(SourceUnavailableError) as info:
        c.photo("https://cdn/secret-path.jpg")
    assert "cdn" not in str(info.value)
