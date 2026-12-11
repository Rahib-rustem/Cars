"""Postgres bootstrap store against real Postgres + pgvector (migrations 0002-0004)."""

from collections.abc import Iterator

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, create_engine, text

from avtoline_ml.application.bootstrap.ports import ProcessedPhoto, Progress
from avtoline_ml.config import Settings
from avtoline_ml.domain.bootstrap.model import PhotoLabels, Target
from avtoline_ml.domain.vision.detection import Box
from avtoline_ml.infrastructure.bootstrap.store import PostgresBootstrapStore
from tests.integration.test_migrations import ML_ROOT

pytestmark = pytest.mark.integration

LABELS = PhotoLabels("23", "946", 2015, "1", "4", "2", "3")


@pytest.fixture
def engine(env_from_settings: Settings) -> Iterator[Engine]:
    command.upgrade(Config(str(ML_ROOT / "alembic.ini")), "head")
    eng = create_engine(env_from_settings.database_url)
    yield eng
    eng.dispose()


@pytest.fixture
def store(engine: Engine) -> PostgresBootstrapStore:
    return PostgresBootstrapStore(engine, backbone="enc", pipeline_version="test")


def photo(sha: bytes, variants: tuple[str, ...] = ("base", "full_frame")) -> ProcessedPhoto:
    return ProcessedPhoto(
        sha256=sha,
        width=1280,
        height=960,
        vehicle_box=Box(0.1, 0.2, 0.9, 0.8),
        mark_boxes=(Box(0.4, 0.4, 0.6, 0.5), Box(0.9, 0.9, 1.0, 1.0)),
        embeddings={v: tuple([0.01] * 512) for v in variants},
    )


def count(engine: Engine, table: str) -> int:
    with engine.connect() as conn:
        return int(conn.execute(text(f"SELECT count(*) FROM ml.{table}")).scalar_one())  # noqa: S608


def test_new_photo__photo_ref_and_embeddings_in_one_go(
    store: PostgresBootstrapStore, engine: Engine
) -> None:
    ref = b"r" * 32
    assert not store.seen(ref)
    assert store.save_photo(ref, photo(b"a" * 32), LABELS) is True
    assert store.seen(ref)
    assert (count(engine, "bootstrap_photos"), count(engine, "bootstrap_embeddings")) == (1, 2)
    with engine.connect() as conn:
        row = conn.execute(
            text("SELECT make_id, model_id, year, transmission FROM ml.bootstrap_photo_refs")
        ).one()
    assert tuple(row) == ("23", "946", 2015, "3")


def test_same_content_again__new_reference_only(
    store: PostgresBootstrapStore, engine: Engine
) -> None:
    store.save_photo(b"r" * 32, photo(b"a" * 32), LABELS)
    assert store.save_photo(b"s" * 32, photo(b"a" * 32), LABELS) is False
    assert count(engine, "bootstrap_photos") == 1
    assert count(engine, "bootstrap_photo_refs") == 2
    assert count(engine, "bootstrap_embeddings") == 2


def test_progress__upsert_and_completion(store: PostgresBootstrapStore) -> None:
    assert store.progress("1", "10") == Progress()
    store.save_progress("1", "10", Progress(1, 24, 200))
    assert store.progress("1", "10") == Progress(1, 24, 200)
    store.save_progress("1", "10", Progress(2, 30, 260, True))
    assert store.progress("1", "10") == Progress(2, 30, 260, True)


def test_targets__upsert(store: PostgresBootstrapStore) -> None:
    store.save_targets([Target("1", "10", 5), Target("2", "20", 9)])
    store.save_targets([Target("1", "10", 7)])
    assert sorted(store.targets(), key=lambda t: t.model_id) == [
        Target("1", "10", 7),
        Target("2", "20", 9),
    ]


def test_nothing_but_hashes_in_binary_columns(
    store: PostgresBootstrapStore, engine: Engine
) -> None:
    """BOOT-07 at the data level: after saving, no stored value can hold image bytes."""
    store.save_photo(b"r" * 32, photo(b"a" * 32), LABELS)
    with engine.connect() as conn:
        longest = conn.execute(
            text(
                "SELECT greatest((SELECT max(octet_length(sha256)) FROM ml.bootstrap_photos), "
                "(SELECT max(octet_length(source_ref_hash)) FROM ml.bootstrap_photo_refs))"
            )
        ).scalar_one()
    assert longest == 32
