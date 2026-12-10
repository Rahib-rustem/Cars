"""SQLAlchemy engine for the `ml` schema."""

from sqlalchemy import Engine, create_engine

from avtoline_ml.config import Settings


def build_engine(settings: Settings) -> Engine:
    """Engine whose connections resolve unqualified names in the `ml` schema only."""
    return create_engine(
        settings.database_url,
        pool_size=settings.db_pool_size,
        pool_pre_ping=True,
        connect_args={
            "connect_timeout": settings.db_connect_timeout_s,
            "options": f"-c search_path={settings.db_schema}",
            "application_name": settings.service_name,
        },
    )
