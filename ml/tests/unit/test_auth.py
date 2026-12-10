"""API-01, API-02 (docs/ml/CASES.md)."""

from collections.abc import Callable

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import SecretStr

from avtoline_ml.api.auth import TOKEN_HEADER, token_is_valid
from tests.conftest import PREVIOUS_TOKEN, TOKEN, make_settings


@pytest.mark.parametrize(
    ("presented", "expected"),
    [(TOKEN, True), (TOKEN + "x", False), (TOKEN[:-1], False), ("", False), (None, False)],
    ids=["exact", "longer", "shorter", "empty", "missing"],
)
def test_token_is_valid(presented: str | None, expected: bool) -> None:
    assert token_is_valid(presented, (SecretStr(TOKEN),)) is expected


def test_token_is_valid__no_tokens_configured__rejects_everything() -> None:
    assert token_is_valid(TOKEN, ()) is False


def test_api01_internal_route__missing_token__401_problem_json(client: TestClient) -> None:
    r = client.get("/internal/v1/ping")
    assert r.status_code == 401
    assert r.headers["content-type"] == "application/problem+json"
    assert r.json()["code"] == "UNAUTHENTICATED"


def test_api01_internal_route__wrong_token__401(client: TestClient) -> None:
    r = client.get("/internal/v1/ping", headers={TOKEN_HEADER: "w" * 40})
    assert r.status_code == 401


def test_api01_internal_route__valid_token__200(client: TestClient) -> None:
    r = client.get("/internal/v1/ping", headers={TOKEN_HEADER: TOKEN})
    assert r.status_code == 200
    assert r.json()["service"] == "avtoline-ml"


def test_api02_rotation__current_and_previous_token_both_accepted(
    app_factory: Callable[..., FastAPI],
) -> None:
    s = make_settings(internal_tokens=(SecretStr(TOKEN), SecretStr(PREVIOUS_TOKEN)))
    with TestClient(app_factory(s)) as c:
        for token in (TOKEN, PREVIOUS_TOKEN):
            assert c.get("/internal/v1/ping", headers={TOKEN_HEADER: token}).status_code == 200
        assert c.get("/internal/v1/ping", headers={TOKEN_HEADER: "x" * 40}).status_code == 401


def test_health_routes__need_no_token(client: TestClient) -> None:
    assert client.get("/healthz").status_code == 200
    assert client.get("/readyz").status_code == 200
