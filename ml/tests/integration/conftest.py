"""Real Postgres 16 and Redis 7 via Testcontainers. Every test gets its own empty database."""

import os
import sys
import uuid
from collections.abc import Iterator

if sys.platform == "darwin":
    # Docker Desktop: the Ryuk reaper cannot mount ~/.docker/run/docker.sock and its port is read
    # before it is published. Containers are still stopped by the session fixtures below; CI (Linux)
    # keeps Ryuk enabled.
    os.environ.setdefault("TESTCONTAINERS_RYUK_DISABLED", "true")

from pathlib import Path

import pytest
from pydantic import SecretStr
from sqlalchemy import create_engine, text
from testcontainers.community.postgres import PostgresContainer
from testcontainers.community.redis import RedisContainer
from testcontainers.core.image import DockerImage

from avtoline_ml.config import Settings
from tests.conftest import make_settings

# postgres:16-alpine (same base as production) + pgvector, built from ml/docker/postgres.
PG_DOCKERFILE_DIR = Path(__file__).resolve().parents[2] / "docker" / "postgres"
PG_IMAGE_TAG = "avtoline-ml-postgres:test"
REDIS_IMAGE = "redis:7-alpine"


@pytest.fixture(scope="session")
def postgres() -> Iterator[PostgresContainer]:
    # clean_up=False keeps the built image cached between runs (rebuilt on Dockerfile change).
    with (
        DockerImage(path=str(PG_DOCKERFILE_DIR), tag=PG_IMAGE_TAG, clean_up=False) as image,
        PostgresContainer(str(image), username="owner", password="owner", dbname="postgres") as pg,
    ):
        yield pg


@pytest.fixture(scope="session")
def redis_container() -> Iterator[RedisContainer]:
    with RedisContainer(REDIS_IMAGE) as r:
        yield r


@pytest.fixture
def db_settings(postgres: PostgresContainer) -> Iterator[Settings]:
    """Settings pointing at a brand-new database, dropped after the test."""
    name = f"t_{uuid.uuid4().hex[:12]}"
    admin = create_engine(
        postgres.get_connection_url(driver="psycopg"), isolation_level="AUTOCOMMIT"
    )
    with admin.connect() as conn:
        conn.execute(text(f'CREATE DATABASE "{name}"'))
    # What the DB owner does once per environment (sql/create_ml_role.sql).
    owner_db = create_engine(
        postgres.get_connection_url(driver="psycopg").rsplit("/", 1)[0] + f"/{name}",
        isolation_level="AUTOCOMMIT",
    )
    with owner_db.connect() as conn:
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector SCHEMA public"))
    owner_db.dispose()
    yield make_settings(
        db_host=postgres.get_container_host_ip(),
        db_port=int(postgres.get_exposed_port(5432)),
        db_name=name,
        db_user="owner",
        db_password=SecretStr("owner"),
    )
    with admin.connect() as conn:
        conn.execute(text(f'DROP DATABASE "{name}" WITH (FORCE)'))
    admin.dispose()


@pytest.fixture
def env_from_settings(db_settings: Settings, monkeypatch: pytest.MonkeyPatch) -> Settings:
    """Expose db_settings as ML_* env vars (Alembic's env.py reads Settings() from the env)."""
    monkeypatch.setenv("ML_DB_HOST", db_settings.db_host)
    monkeypatch.setenv("ML_DB_PORT", str(db_settings.db_port))
    monkeypatch.setenv("ML_DB_NAME", db_settings.db_name)
    monkeypatch.setenv("ML_DB_USER", db_settings.db_user)
    monkeypatch.setenv("ML_DB_PASSWORD", db_settings.db_password.get_secret_value())
    return db_settings
