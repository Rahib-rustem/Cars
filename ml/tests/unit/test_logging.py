"""ERA-06: raw text, phones, e-mails, tokens and seller ids never reach the logs."""

import json

import pytest
import structlog
from hypothesis import given
from hypothesis import strategies as st

from avtoline_ml.infrastructure.observability.logging import (
    REDACTED,
    configure_logging,
    scrub_pii,
)


@pytest.mark.parametrize(
    "key", ["description", "phone", "email", "token", "seller_id", "user_id", "Authorization"]
)
def test_scrub__sensitive_keys__redacted(key: str) -> None:
    assert scrub_pii(None, "info", {key: "value"})[key] == REDACTED


@pytest.mark.parametrize(
    "phone",
    ["+994 50 123 45 67", "+994501234567", "050-123-45-67", "0501234567", "(050) 123 45 67"],
)
def test_scrub__phone_inside_free_text__redacted(phone: str) -> None:
    out = scrub_pii(None, "info", {"event": f"call me {phone} today"})
    assert phone not in out["event"]
    assert REDACTED in out["event"]


def test_scrub__email_and_nested_structures__redacted() -> None:
    out = scrub_pii(
        None,
        "info",
        {"payload": {"seller": {"email": "a@b.az"}, "notes": ["write to x.y@mail.ru"]}},
    )
    assert out["payload"]["seller"]["email"] == REDACTED
    assert out["payload"]["notes"] == [f"write to {REDACTED}"]


def test_scrub__harmless_values__untouched() -> None:
    event = {"event": "http_request", "status": 200, "route": "/healthz", "year": 2019}
    assert scrub_pii(None, "info", dict(event)) == event


@given(st.from_regex(r"\+994 ?(50|51|55|70|77) ?\d{3} ?\d{2} ?\d{2}", fullmatch=True))
def test_scrub__any_azerbaijani_mobile__redacted(phone: str) -> None:
    assert phone not in scrub_pii(None, "info", {"event": f"x {phone} y"})["event"]


def test_configured_logger__emits_json_with_redaction(capsys: pytest.CaptureFixture[str]) -> None:
    configure_logging(level="INFO", json=True, service="test-svc")
    structlog.get_logger("t").info("listing_seen", description="raw text", car_id=1)
    line = json.loads(capsys.readouterr().out.strip().splitlines()[-1])
    assert line["description"] == REDACTED
    assert line["car_id"] == 1
    assert line["service"] == "test-svc"
    assert line["level"] == "info"
