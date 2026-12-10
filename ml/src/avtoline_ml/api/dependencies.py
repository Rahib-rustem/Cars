"""Composition root for the API: wires adapters to ports and exposes FastAPI dependencies."""

from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Annotated

from fastapi import Depends, Header, Request

from avtoline_ml.api.auth import TOKEN_HEADER, token_is_valid
from avtoline_ml.api.errors import ApiError
from avtoline_ml.application.ports import DependencyCheck
from avtoline_ml.config import Settings
from avtoline_ml.infrastructure.cache.redis_client import RedisCheck, build_redis
from avtoline_ml.infrastructure.db.engine import build_engine
from avtoline_ml.infrastructure.db.health import PostgresCheck
from avtoline_ml.infrastructure.observability.metrics import HttpMetrics


@dataclass(frozen=True, slots=True)
class Container:
    settings: Settings
    checks: tuple[DependencyCheck, ...]
    metrics: HttpMetrics
    # Release pooled connections on shutdown, in reverse order of creation.
    closers: tuple[Callable[[], None], ...] = field(default=())

    def close(self) -> None:
        for close in reversed(self.closers):
            close()


def build_container(settings: Settings) -> Container:
    engine = build_engine(settings)
    checks: list[DependencyCheck] = [PostgresCheck(engine, settings.db_schema)]
    closers: list[Callable[[], None]] = [engine.dispose]
    redis = build_redis(settings)
    if redis is not None:
        checks.append(RedisCheck(redis))
        closers.append(redis.close)
    return Container(
        settings=settings, checks=tuple(checks), metrics=HttpMetrics(), closers=tuple(closers)
    )


def get_container(request: Request) -> Container:
    container: Container = request.app.state.container
    return container


ContainerDep = Annotated[Container, Depends(get_container)]


def require_internal_token(
    container: ContainerDep,
    token: Annotated[str | None, Header(alias=TOKEN_HEADER)] = None,
) -> None:
    if not token_is_valid(token, container.settings.internal_tokens):
        raise ApiError(401, "UNAUTHENTICATED", "missing or invalid internal token")


InternalAuth = Depends(require_internal_token)
