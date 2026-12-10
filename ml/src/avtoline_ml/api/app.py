"""FastAPI application factory."""

import time
import uuid
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

import structlog
from fastapi import FastAPI, Request, Response

from avtoline_ml import __version__
from avtoline_ml.api.dependencies import Container, build_container
from avtoline_ml.api.errors import install_error_handlers
from avtoline_ml.api.routers import health, internal
from avtoline_ml.config import Environment, LogFormat, Settings, get_settings
from avtoline_ml.infrastructure.observability.logging import configure_logging

REQUEST_ID_HEADER = "X-Request-Id"
_MAX_REQUEST_ID = 128

log = structlog.get_logger(__name__)


def _route_template(request: Request) -> str:
    """Route template (``/internal/v1/models/{id}``), never the raw path: bounded label set.

    The router stores the matched route in the scope; read it only after the request was routed.
    """
    route = request.scope.get("route")
    path = getattr(route, "path", None)
    return path if isinstance(path, str) else "unmatched"


def create_app(settings: Settings | None = None, container: Container | None = None) -> FastAPI:
    settings = settings or get_settings()
    configure_logging(
        level=settings.log_level,
        json=settings.log_format is LogFormat.JSON,
        service=settings.service_name,
    )
    container = container or build_container(settings)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        log.info("startup", environment=settings.environment.value, version=__version__)
        try:
            yield
        finally:
            container.close()
            log.info("shutdown")

    app = FastAPI(
        title="Avtoline ML (internal)",
        version=__version__,
        docs_url=None if settings.environment is Environment.PRODUCTION else "/docs",
        redoc_url=None,
        lifespan=lifespan,
    )
    app.state.container = container
    install_error_handlers(app)
    app.include_router(health.router)
    app.include_router(internal.router)

    @app.middleware("http")
    async def request_context(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        incoming = request.headers.get(REQUEST_ID_HEADER, "")
        request_id = (
            incoming
            if 0 < len(incoming) <= _MAX_REQUEST_ID and incoming.isprintable()
            else uuid.uuid4().hex
        )
        structlog.contextvars.bind_contextvars(request_id=request_id)
        started = time.perf_counter()
        status = 500
        try:
            response = await call_next(request)
            status = response.status_code
        finally:
            elapsed = time.perf_counter() - started
            route = _route_template(request)
            container.metrics.requests.labels(request.method, route, str(status)).inc()
            container.metrics.latency.labels(request.method, route).observe(elapsed)
            if route not in {"/healthz", "/readyz", "/metrics"}:
                log.info(
                    "http_request",
                    method=request.method,
                    route=route,
                    status=status,
                    duration_ms=round(elapsed * 1000, 1),
                )
            structlog.contextvars.unbind_contextvars("request_id")
        response.headers[REQUEST_ID_HEADER] = request_id
        return response

    return app
