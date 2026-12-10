"""API-05 and observability basics."""

from fastapi.testclient import TestClient

from avtoline_ml.api.app import create_app
from avtoline_ml.api.dependencies import Container
from avtoline_ml.config import Settings
from avtoline_ml.infrastructure.observability.metrics import HttpMetrics
from tests.conftest import TOKEN, FakeCheck


def test_shutdown__closes_resources_in_reverse_order(settings: Settings) -> None:
    closed: list[str] = []
    container = Container(
        settings=settings,
        checks=(),
        metrics=HttpMetrics(),
        closers=(lambda: closed.append("db"), lambda: closed.append("redis")),
    )
    with TestClient(create_app(settings, container)):
        assert closed == []
    assert closed == ["redis", "db"]


def test_healthz__always_ok_even_if_dependencies_down(
    client: TestClient, checks: list[FakeCheck]
) -> None:
    for c in checks:
        c.healthy = False
    assert client.get("/healthz").json() == {"status": "ok"}


def test_readyz__all_dependencies_up__200(client: TestClient) -> None:
    r = client.get("/readyz")
    assert r.status_code == 200
    assert r.json() == {"status": "ready", "checks": {"postgres": "ok", "redis": "ok"}}


def test_api05_readyz__one_dependency_down__503_and_names_it(
    client: TestClient, checks: list[FakeCheck]
) -> None:
    checks[1].healthy = False
    r = client.get("/readyz")
    assert r.status_code == 503
    assert r.json() == {"status": "not_ready", "checks": {"postgres": "ok", "redis": "fail"}}


def test_readyz__does_not_leak_error_details(client: TestClient, checks: list[FakeCheck]) -> None:
    checks[0].healthy = False
    assert "unavailable" not in client.get("/readyz").text


def test_request_id__propagated_when_valid(client: TestClient) -> None:
    r = client.get("/healthz", headers={"X-Request-Id": "abc-123"})
    assert r.headers["X-Request-Id"] == "abc-123"


def test_request_id__generated_when_missing_or_oversized(client: TestClient) -> None:
    generated = client.get("/healthz").headers["X-Request-Id"]
    assert len(generated) == 32
    oversized = client.get("/healthz", headers={"X-Request-Id": "x" * 500})
    assert oversized.headers["X-Request-Id"] != "x" * 500


def test_metrics__counts_requests_by_route_template_not_raw_path(client: TestClient) -> None:
    client.get("/internal/v1/ping", headers={"X-Internal-Token": TOKEN})
    client.get("/no/such/path/12345")
    body = client.get("/metrics").text
    assert 'ml_http_requests_total{method="GET",route="/internal/v1/ping",status="200"} 1.0' in body
    assert 'route="unmatched"' in body
    assert "12345" not in body
