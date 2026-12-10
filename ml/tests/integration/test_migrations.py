"""Alembic: upgrade from empty, full downgrade, re-upgrade, and isolation from `public`."""

from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from alembic.script import ScriptDirectory
from pydantic import SecretStr
from sqlalchemy import create_engine, text
from testcontainers.community.postgres import PostgresContainer

from avtoline_ml.config import Settings

pytestmark = pytest.mark.integration

ML_ROOT = Path(__file__).resolve().parents[2]


def _alembic() -> Config:
    return Config(str(ML_ROOT / "alembic.ini"))


def _scalar(settings: Settings, sql: str) -> object:
    engine = create_engine(settings.database_url)
    with engine.connect() as conn:
        value = conn.execute(text(sql)).scalar()
    engine.dispose()
    return value


def test_upgrade_head__creates_ml_schema_and_versions_it_there(env_from_settings: Settings) -> None:
    command.upgrade(_alembic(), "head")
    assert _scalar(env_from_settings, "SELECT count(*) FROM pg_namespace WHERE nspname = 'ml'") == 1
    head = ScriptDirectory.from_config(_alembic()).get_current_head()
    assert _scalar(env_from_settings, "SELECT version_num FROM ml.alembic_version") == head


def test_upgrade__never_creates_objects_in_public(env_from_settings: Settings) -> None:
    command.upgrade(_alembic(), "head")
    created = _scalar(
        env_from_settings,
        "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace "
        "WHERE n.nspname = 'public'",
    )
    assert created == 0


def test_every_revision__downgrades_and_upgrades_cleanly(env_from_settings: Settings) -> None:
    cfg = _alembic()
    command.upgrade(cfg, "head")
    command.downgrade(cfg, "base")
    assert _scalar(env_from_settings, "SELECT count(*) FROM ml.alembic_version") == 0
    command.upgrade(cfg, "head")
    assert _scalar(env_from_settings, "SELECT count(*) FROM ml.alembic_version") == 1


def test_upgrade__is_idempotent(env_from_settings: Settings) -> None:
    command.upgrade(_alembic(), "head")
    command.upgrade(_alembic(), "head")  # second run is a no-op, not an error


def test_upgrade__as_least_privileged_ml_role_created_by_role_script(
    postgres: PostgresContainer, env_from_settings: Settings, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Production path: the DB owner runs sql/create_ml_role.sql, then Alembic runs as `ml`."""
    script = (ML_ROOT / "sql" / "create_ml_role.sql").read_text(encoding="utf-8")
    result = postgres.get_wrapped_container().exec_run(
        [
            "sh",
            "-c",
            f"psql -q -U owner -d {env_from_settings.db_name} -v ml_password=mlpw "
            f"-v ON_ERROR_STOP=1 <<'SQL'\n{script}\nSQL",
        ]
    )
    assert result.exit_code == 0, result.output.decode()

    monkeypatch.setenv("ML_DB_USER", "ml")
    monkeypatch.setenv("ML_DB_PASSWORD", "mlpw")
    command.upgrade(_alembic(), "head")

    as_ml = env_from_settings.model_copy(update={"db_user": "ml", "db_password": SecretStr("mlpw")})
    assert _scalar(as_ml, "SELECT count(*) FROM ml.alembic_version") == 1
    assert (
        _scalar(
            env_from_settings,
            "SELECT nspowner::regrole::text FROM pg_namespace WHERE nspname = 'ml'",
        )
        == "ml"
    )
    assert (
        _scalar(as_ml, "SELECT has_database_privilege('ml', current_database(), 'CREATE')") is False
    )


def test_revision_chain__single_head_and_linear() -> None:
    script = ScriptDirectory.from_config(_alembic())
    assert len(script.get_heads()) == 1
    for rev in script.walk_revisions():
        assert rev.doc, f"revision {rev.revision} needs a docstring explaining it"
