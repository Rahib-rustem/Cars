"""Shared fixtures. Unit tests never touch Docker; integration fixtures are in tests/integration."""

from collections.abc import Callable, Iterator
from dataclasses import dataclass

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import SecretStr

from avtoline_ml.api.app import create_app
from avtoline_ml.api.dependencies import Container
from avtoline_ml.application.ports import DependencyCheck
from avtoline_ml.config import Environment, LogFormat, Settings
from avtoline_ml.infrastructure.observability.metrics import HttpMetrics

TOKEN = "t" * 40
PREVIOUS_TOKEN = "p" * 40


@dataclass
class FakeCheck:
    """In-memory readiness check; flip ``healthy`` to simulate an outage."""

    name: str
    healthy: bool = True

    def check(self) -> None:
        if not self.healthy:
            raise ConnectionError(f"{self.name} unavailable")


def make_settings(**overrides: object) -> Settings:
    values: dict[str, object] = {
        "environment": Environment.TEST,
        "log_format": LogFormat.JSON,
        "internal_tokens": (SecretStr(TOKEN),),
    }
    values.update(overrides)
    return Settings.model_validate(values)


@pytest.fixture
def settings() -> Settings:
    return make_settings()


@pytest.fixture
def checks() -> list[FakeCheck]:
    return [FakeCheck("postgres"), FakeCheck("redis")]


@pytest.fixture
def app_factory(settings: Settings, checks: list[FakeCheck]) -> Callable[..., FastAPI]:
    def build(settings_override: Settings | None = None) -> FastAPI:
        s = settings_override or settings
        typed: tuple[DependencyCheck, ...] = tuple(checks)
        container = Container(settings=s, checks=typed, metrics=HttpMetrics())
        return create_app(s, container)

    return build


@pytest.fixture
def client(app_factory: Callable[..., FastAPI]) -> Iterator[TestClient]:
    with TestClient(app_factory(), raise_server_exceptions=False) as c:
        yield c
