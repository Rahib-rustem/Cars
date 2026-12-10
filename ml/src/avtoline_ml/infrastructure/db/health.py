"""Readiness probe for Postgres: reachable, and the `ml` schema has been migrated."""

from dataclasses import dataclass

from sqlalchemy import Engine, text


@dataclass(frozen=True, slots=True)
class PostgresCheck:
    engine: Engine
    schema: str
    name: str = "postgres"

    def check(self) -> None:
        with self.engine.connect() as conn:
            table = conn.execute(
                text("SELECT to_regclass(:t)"), {"t": f"{self.schema}.alembic_version"}
            ).scalar()
            if table is None:
                raise RuntimeError(f"schema {self.schema!r} is not migrated — run alembic")
            version = conn.execute(
                text(f'SELECT version_num FROM "{self.schema}".alembic_version')  # noqa: S608 — schema is a validated identifier
            ).scalar()
        if version is None:
            raise RuntimeError(f"schema {self.schema!r} has no migration version — run alembic")
