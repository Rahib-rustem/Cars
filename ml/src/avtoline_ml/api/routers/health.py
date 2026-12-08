"""Liveness, readiness and metrics — unauthenticated, reachable only on the internal network."""

import structlog
from fastapi import APIRouter, Response
from fastapi.responses import JSONResponse
from prometheus_client import CONTENT_TYPE_LATEST

from avtoline_ml.api.dependencies import ContainerDep

router = APIRouter(tags=["health"])
log = structlog.get_logger(__name__)


@router.get("/healthz", summary="Liveness: the process is up")
def healthz() -> dict[str, str]:
    return {"status": "ok"}


@router.get(
    "/readyz",
    summary="Readiness: every dependency is usable",
    responses={503: {"description": "At least one dependency failed"}},
)
def readyz(container: ContainerDep) -> JSONResponse:
    results: dict[str, str] = {}
    for check in container.checks:
        try:
            check.check()
        except Exception as exc:  # noqa: BLE001 — any failure means "not ready"
            log.warning(
                "readiness_check_failed",
                check=check.name,
                error_type=type(exc).__name__,
                error=str(exc)[:200],
            )
            results[check.name] = "fail"
        else:
            results[check.name] = "ok"
    ready = all(v == "ok" for v in results.values())
    return JSONResponse(
        {"status": "ready" if ready else "not_ready", "checks": results},
        status_code=200 if ready else 503,
    )


@router.get("/metrics", summary="Prometheus metrics", include_in_schema=False)
def metrics(container: ContainerDep) -> Response:
    return Response(container.metrics.render(), media_type=CONTENT_TYPE_LATEST)
