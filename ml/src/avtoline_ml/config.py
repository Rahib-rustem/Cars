"""Service configuration — the only module that reads environment variables.

Every setting uses the ``ML_`` prefix. The process refuses to start on missing or invalid values.
"""

from datetime import time
from enum import StrEnum
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Self

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict
from sqlalchemy.engine import URL

MIN_TOKEN_LENGTH = 32


class Environment(StrEnum):
    LOCAL = "local"
    TEST = "test"
    PRODUCTION = "production"


class LogFormat(StrEnum):
    JSON = "json"
    CONSOLE = "console"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="ML_",
        env_file=None,
        extra="ignore",
        frozen=True,
    )

    environment: Environment = Environment.LOCAL
    service_name: str = "avtoline-ml"
    log_level: str = Field(default="INFO", pattern="^(DEBUG|INFO|WARNING|ERROR)$")
    log_format: LogFormat = LogFormat.JSON

    db_host: str = "localhost"
    db_port: int = Field(default=5432, ge=1, le=65535)
    db_name: str = "carsdb"
    db_user: str = "ml"
    db_password: SecretStr = SecretStr("")
    db_schema: str = Field(default="ml", pattern="^[a-z_][a-z0-9_]*$")
    db_pool_size: int = Field(default=5, ge=1, le=50)
    db_connect_timeout_s: int = Field(default=5, ge=1, le=60)

    redis_host: str | None = None
    redis_port: int = Field(default=6379, ge=1, le=65535)
    redis_password: SecretStr | None = None
    redis_db: int = Field(default=2, ge=0, le=15)

    # Comma-separated; two values are accepted during a rotation (current, previous).
    internal_tokens: Annotated[tuple[SecretStr, ...], NoDecode] = ()

    @model_validator(mode="before")
    @classmethod
    def _split_tokens(cls, data: object) -> object:
        if isinstance(data, dict):
            raw = data.get("internal_tokens")
            if isinstance(raw, str):
                tokens = tuple(t.strip() for t in raw.split(",") if t.strip())
                data = {**data, "internal_tokens": tokens}
        return data

    @model_validator(mode="after")
    def _validate(self) -> Self:
        if len(self.internal_tokens) > 2:  # noqa: PLR2004 — current + previous
            raise ValueError("ML_INTERNAL_TOKENS accepts at most two tokens (current, previous)")
        for token in self.internal_tokens:
            if len(token.get_secret_value()) < MIN_TOKEN_LENGTH:
                raise ValueError(f"every internal token must be at least {MIN_TOKEN_LENGTH} chars")
        if self.environment is Environment.PRODUCTION:
            if not self.internal_tokens:
                raise ValueError("ML_INTERNAL_TOKENS is required in production")
            if not self.db_password.get_secret_value():
                raise ValueError("ML_DB_PASSWORD is required in production")
            if self.log_format is not LogFormat.JSON:
                raise ValueError("production logs must be JSON")
        return self

    @property
    def database_url(self) -> URL:
        """SQLAlchemy URL; built from parts so passwords never need URL-escaping by hand."""
        return URL.create(
            drivername="postgresql+psycopg",
            username=self.db_user,
            password=self.db_password.get_secret_value() or None,
            host=self.db_host,
            port=self.db_port,
            database=self.db_name,
        )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Process-wide settings, read once."""
    return Settings()


class BootstrapSettings(BaseSettings):
    """Bootstrap collector (ADR-0014, specs/bootstrap-data.md). Only read by its entrypoint.

    The source address and the reference key are secrets of the environment: never in code,
    the database or logs.
    """

    model_config = SettingsConfigDict(
        env_prefix="ML_BOOTSTRAP_",
        env_file=None,
        extra="ignore",
        frozen=True,
    )

    source_base_url: SecretStr
    ref_key: SecretStr  # HMAC key for source references (spec section 7)
    # One request budget shared with every process that talks to the source (catalogue checks):
    # same file and protocol as scripts/fetch-external-autocatalog.py.
    throttle_file: Path = Path.home() / ".cache" / "avtoline" / "source-throttle.json"
    min_interval_s: float = Field(default=6.0, ge=1.0)
    jitter_s: float = Field(default=4.0, ge=0.0)
    hourly_cap: int = Field(default=450, ge=1, le=3600)
    # Start == end: around the clock (D-14); the hourly cap above still applies.
    window_start: time = time(0, 0)
    window_end: time = time(0, 0)
    timezone: str = "Asia/Baku"
    catalog_json: Path | None = None
    models_dir: Path = Path("artifacts/models")
    cards_dir: Path = Path("models/cards")
    threads: int = Field(default=4, ge=1, le=32)
    listings_per_model: int = Field(default=150, ge=1)

    @model_validator(mode="after")
    def _validate(self) -> Self:
        if len(self.ref_key.get_secret_value()) < MIN_TOKEN_LENGTH:
            msg = f"ML_BOOTSTRAP_REF_KEY must be at least {MIN_TOKEN_LENGTH} characters"
            raise ValueError(msg)
        if not self.source_base_url.get_secret_value().startswith("https://"):
            msg = "ML_BOOTSTRAP_SOURCE_BASE_URL must be an https:// address"
            raise ValueError(msg)
        return self
