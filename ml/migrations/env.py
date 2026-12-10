"""Alembic environment for the `ml` schema.

- Connection settings come from ``avtoline_ml.config.Settings`` (``ML_DB_*``).
- The version table lives in the `ml` schema; Spring's Flyway history in `public` is never touched.
- ``include_schemas`` is on but ``include_name`` filters everything outside `ml`.
"""

from collections.abc import MutableMapping
from typing import Literal

from alembic import context
from sqlalchemy import MetaData, text
from sqlalchemy.engine import Connection

from avtoline_ml.config import Settings
from avtoline_ml.infrastructure.db.engine import build_engine

settings = Settings()
SCHEMA = settings.db_schema

# Populated with ORM metadata from M1 on (avtoline_ml.infrastructure.db.models).
target_metadata = MetaData(schema=SCHEMA)


def include_name(
    name: str | None,
    type_: Literal[
        "schema",
        "table",
        "column",
        "index",
        "unique_constraint",
        "foreign_key_constraint",
        "check_constraint",
    ],
    _parent_names: MutableMapping[
        Literal["schema_name", "table_name", "schema_qualified_table_name"], str | None
    ],
) -> bool:
    if type_ == "schema":
        return name == SCHEMA
    return True


def _configure(connection: Connection) -> None:
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        version_table_schema=SCHEMA,
        include_schemas=True,
        include_name=include_name,
        compare_type=True,
        transaction_per_migration=True,
    )


def run_migrations_online() -> None:
    engine = build_engine(settings)
    try:
        with engine.connect() as connection:
            # The version table lives in `ml`, so the schema must exist before Alembic reads it.
            # In production ml/sql/create_ml_role.sql creates it and the `ml` role has no
            # database-level CREATE right — even `CREATE SCHEMA IF NOT EXISTS` would be refused,
            # so check first.
            exists = connection.execute(
                text("SELECT 1 FROM pg_namespace WHERE nspname = :s"), {"s": SCHEMA}
            ).scalar()
            if exists is None:
                connection.execute(text(f'CREATE SCHEMA "{SCHEMA}"'))
            connection.commit()
            _configure(connection)
            with context.begin_transaction():
                context.run_migrations()
    finally:
        # Also on a failed migration: no connection may outlive the run.
        engine.dispose()


if context.is_offline_mode():
    raise SystemExit("offline SQL generation is not supported; run against a database")
run_migrations_online()
