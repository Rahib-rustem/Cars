from collections.abc import Callable

from fastapi import FastAPI
from fastapi.testclient import TestClient

from avtoline_ml.api.errors import ApiError


def _app_with_probe_routes(app_factory: Callable[..., FastAPI]) -> FastAPI:
    app = app_factory()

    @app.get("/probe/validated")
    def validated(limit: int) -> dict[str, int]:
        return {"limit": limit}

    @app.get("/probe/conflict")
    def conflict() -> None:
        raise ApiError(409, "PROMOTION_GATE_FAILED", "gates not met", {"failedGates": ["recall"]})

    @app.get("/probe/boom")
    def boom() -> None:
        raise RuntimeError("secret internal detail")

    return app


def test_unknown_route__404_problem_json(client: TestClient) -> None:
    r = client.get("/nope")
    assert r.status_code == 404
    assert r.headers["content-type"] == "application/problem+json"
    assert r.json() == {
        "type": "about:blank",
        "title": "Not Found",
        "status": 404,
        "code": "NOT_FOUND",
        "detail": "Not Found",
        "instance": "/nope",
    }


def test_validation_error__400_with_field_locations(app_factory: Callable[..., FastAPI]) -> None:
    with TestClient(_app_with_probe_routes(app_factory)) as c:
        r = c.get("/probe/validated", params={"limit": "abc"})
    assert r.status_code == 400
    body = r.json()
    assert body["code"] == "VALIDATION_FAILED"
    assert body["errors"][0]["loc"] == ["query", "limit"]


def test_api_error__status_code_and_extra_fields(app_factory: Callable[..., FastAPI]) -> None:
    with TestClient(_app_with_probe_routes(app_factory)) as c:
        r = c.get("/probe/conflict")
    assert r.status_code == 409
    assert r.json()["code"] == "PROMOTION_GATE_FAILED"
    assert r.json()["failedGates"] == ["recall"]


def test_unhandled_exception__500_without_internal_details(
    app_factory: Callable[..., FastAPI],
) -> None:
    with TestClient(_app_with_probe_routes(app_factory), raise_server_exceptions=False) as c:
        r = c.get("/probe/boom")
    assert r.status_code == 500
    assert r.json()["code"] == "INTERNAL_ERROR"
    assert "secret" not in r.text


def test_wrong_method__405_problem_json(client: TestClient) -> None:
    r = client.post("/healthz")
    assert r.status_code == 405
    assert r.json()["code"] == "METHOD_NOT_ALLOWED"
