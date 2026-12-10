"""/readyz against real Postgres and Redis (API-05 with real adapters)."""

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from testcontainers.community.redis import RedisContainer

from avtoline_ml.api.app import create_app
from avtoline_ml.config import Settings
from tests.integration.test_migrations import ML_ROOT

pytestmark = pytest.mark.integration


def _with_redis(settings: Settings, redis: RedisContainer) -> Settings:
    return settings.model_copy(
        update={
            "redis_host": redis.get_container_host_ip(),
            "redis_port": int(redis.get_exposed_port(6379)),
        }
    )


def test_readyz__schema_not_migrated__503(
    env_from_settings: Settings, redis_container: RedisContainer
) -> None:
    app = create_app(_with_redis(env_from_settings, redis_container))
    with TestClient(app) as c:
        r = c.get("/readyz")
    assert r.status_code == 503
    assert r.json()["checks"] == {"postgres": "fail", "redis": "ok"}


def test_readyz__migrated_db_and_redis__200(
    env_from_settings: Settings, redis_container: RedisContainer
) -> None:
    command.upgrade(Config(str(ML_ROOT / "alembic.ini")), "head")
    app = create_app(_with_redis(env_from_settings, redis_container))
    with TestClient(app) as c:
        r = c.get("/readyz")
    assert r.status_code == 200
    assert r.json() == {"status": "ready", "checks": {"postgres": "ok", "redis": "ok"}}


def test_readyz__database_unreachable__503(env_from_settings: Settings) -> None:
    unreachable = env_from_settings.model_copy(update={"db_port": 1, "db_connect_timeout_s": 1})
    with TestClient(create_app(unreachable)) as c:
        r = c.get("/readyz")
    assert r.status_code == 503
    assert r.json()["checks"] == {"postgres": "fail"}
