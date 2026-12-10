"""Schema for bootstrap training data (migration 0002, ADR-0014, specs/bootstrap-data.md §7)."""

import hashlib
import uuid
from collections.abc import Iterator

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import Connection, create_engine, text
from sqlalchemy.exc import DBAPIError, IntegrityError

from avtoline_ml.config import Settings
from tests.integration.test_migrations import ML_ROOT

pytestmark = pytest.mark.integration

DIM = 512


def _vec(seed: float = 0.1) -> str:
    return "[" + ",".join(str(seed) for _ in range(DIM)) + "]"


def _sha(data: bytes) -> bytes:
    return hashlib.sha256(data).digest()


@pytest.fixture
def conn(env_from_settings: Settings) -> Iterator[Connection]:
    command.upgrade(Config(str(ML_ROOT / "alembic.ini")), "head")
    engine = create_engine(env_from_settings.database_url)
    with engine.connect() as c:
        yield c
        c.rollback()
    engine.dispose()


def _photo(conn: Connection, sha: bytes | None = None, **cols: object) -> uuid.UUID:
    params = {"sha": sha or _sha(uuid.uuid4().bytes), "w": 1280, "h": 960, "pv": "test-1", **cols}
    names = ", ".join(["sha256", "width", "height", "pipeline_version", *cols])
    values = ", ".join([":sha", ":w", ":h", ":pv", *(f":{k}" for k in cols)])
    # Column names come from this test module only; values are bound parameters.
    sql = f"INSERT INTO ml.bootstrap_photos ({names}) VALUES ({values}) RETURNING id"  # noqa: S608
    row = conn.execute(text(sql), params).scalar_one()
    assert isinstance(row, uuid.UUID)
    return row


def _expect_violation(conn: Connection, sql: str, params: dict[str, object]) -> None:
    sp = conn.begin_nested()
    with pytest.raises((IntegrityError, DBAPIError)):
        conn.execute(text(sql), params)
    sp.rollback()


# ── happy path ──────────────────────────────────────────────────────────────────────────────


def test_photo_ref_and_embeddings__round_trip_with_cosine_distance(conn: Connection) -> None:
    pid = _photo(
        conn, vehicle_box=[0.1, 0.2, 0.9, 0.8], view_label="front", view_label_source="zero_shot"
    )
    conn.execute(
        text(
            "INSERT INTO ml.bootstrap_photo_refs "
            "(source_ref_hash, photo_id, make_id, model_id, year) "
            "VALUES (:r, :p, '23', '946', 2015)"
        ),
        {"r": _sha(b"listing-1:0"), "p": pid},
    )
    for variant, seed in (("base", 0.1), ("masked", 0.1)):
        conn.execute(
            text(
                "INSERT INTO ml.bootstrap_embeddings (photo_id, variant, backbone, vector) "
                "VALUES (:p, :v, 'openclip-vit-b32', CAST(:vec AS public.halfvec))"
            ),
            {"p": pid, "v": variant, "vec": _vec(seed)},
        )
    distance = conn.execute(
        text(
            "SELECT a.vector <=> b.vector "
            "FROM ml.bootstrap_embeddings a, ml.bootstrap_embeddings b "
            "WHERE a.variant = 'base' AND b.variant = 'masked'"
        )
    ).scalar_one()
    assert distance == pytest.approx(0.0, abs=1e-3)


def test_same_photo_in_two_listings__one_photo_two_refs(conn: Connection) -> None:
    """BOOT-03."""
    pid = _photo(conn)
    for ref in (b"listing-1:0", b"listing-2:3"):
        conn.execute(
            text("INSERT INTO ml.bootstrap_photo_refs (source_ref_hash, photo_id) VALUES (:r, :p)"),
            {"r": _sha(ref), "p": pid},
        )
    assert conn.execute(text("SELECT count(*) FROM ml.bootstrap_photos")).scalar_one() == 1
    assert conn.execute(text("SELECT count(*) FROM ml.bootstrap_photo_refs")).scalar_one() == 2


def test_deleting_photo__cascades_to_refs_and_embeddings(conn: Connection) -> None:
    pid = _photo(conn)
    conn.execute(
        text("INSERT INTO ml.bootstrap_photo_refs (source_ref_hash, photo_id) VALUES (:r, :p)"),
        {"r": _sha(b"x"), "p": pid},
    )
    conn.execute(
        text(
            "INSERT INTO ml.bootstrap_embeddings (photo_id, variant, backbone, vector) "
            "VALUES (:p, 'base', 'b', CAST(:vec AS public.halfvec))"
        ),
        {"p": pid, "vec": _vec()},
    )
    conn.execute(text("DELETE FROM ml.bootstrap_photos WHERE id = :p"), {"p": pid})
    assert conn.execute(text("SELECT count(*) FROM ml.bootstrap_photo_refs")).scalar_one() == 0
    assert conn.execute(text("SELECT count(*) FROM ml.bootstrap_embeddings")).scalar_one() == 0


# ── constraints ─────────────────────────────────────────────────────────────────────────────


def test_duplicate_photo_hash__rejected(conn: Connection) -> None:
    sha = _sha(b"same bytes")
    _photo(conn, sha=sha)
    _expect_violation(
        conn,
        "INSERT INTO ml.bootstrap_photos (sha256, width, height, pipeline_version) "
        "VALUES (:s, 1, 1, 'x')",
        {"s": sha},
    )


@pytest.mark.parametrize(
    ("sql", "params"),
    [
        pytest.param(
            "INSERT INTO ml.bootstrap_photos (source, sha256, width, height, pipeline_version) "
            "VALUES ('user', :s, 1, 1, 'x')",
            {"s": _sha(b"a")},
            id="source-other-than-bootstrap",
        ),
        pytest.param(
            "INSERT INTO ml.bootstrap_photos (sha256, width, height, pipeline_version) "
            "VALUES (:s, 1, 1, 'x')",
            {"s": b"short"},
            id="sha256-wrong-length",
        ),
        pytest.param(
            "INSERT INTO ml.bootstrap_photos "
            "(sha256, width, height, pipeline_version, vehicle_box) "
            "VALUES (:s, 1, 1, 'x', ARRAY[0.1, 0.2]::real[])",
            {"s": _sha(b"b")},
            id="box-not-4-values",
        ),
        pytest.param(
            "INSERT INTO ml.bootstrap_photos (sha256, width, height, pipeline_version, view_label) "
            "VALUES (:s, 1, 1, 'x', 'front')",
            {"s": _sha(b"c")},
            id="view-label-without-source",
        ),
        pytest.param(
            "INSERT INTO ml.bootstrap_photos (sha256, width, height, pipeline_version) "
            "VALUES (:s, 0, 1, 'x')",
            {"s": _sha(b"d")},
            id="zero-width",
        ),
    ],
)
def test_invalid_photo_rows__rejected(
    conn: Connection, sql: str, params: dict[str, object]
) -> None:
    _expect_violation(conn, sql, params)


def test_invalid_embedding_rows__rejected(conn: Connection) -> None:
    pid = _photo(conn)
    insert = (
        "INSERT INTO ml.bootstrap_embeddings (photo_id, variant, backbone, vector) "
        "VALUES (:p, :v, 'b', CAST(:vec AS public.halfvec))"
    )
    _expect_violation(conn, insert, {"p": pid, "v": "unknown", "vec": _vec()})
    _expect_violation(conn, insert, {"p": pid, "v": "base", "vec": "[1,2,3]"})  # wrong dimension
    _expect_violation(conn, insert, {"p": uuid.uuid4(), "v": "base", "vec": _vec()})  # no photo


# ── privacy by schema (BOOT-04, BOOT-07) ────────────────────────────────────────────────────


def test_schema_has_no_place_for_pixels_or_addresses(conn: Connection) -> None:
    rows = conn.execute(
        text(
            "SELECT table_name, column_name, data_type FROM information_schema.columns "
            "WHERE table_schema = 'ml' AND table_name LIKE 'bootstrap_%'"
        )
    ).all()
    assert rows, "bootstrap tables missing"
    forbidden = ("url", "uri", "link", "path", "image", "pixel", "thumb", "file", "bytes")
    bad_names = [f"{t}.{c}" for t, c, _ in rows if any(word in c for word in forbidden)]
    assert bad_names == []
    binary = {c for _, c, d in rows if d == "bytea"}
    assert binary == {"sha256", "source_ref_hash"}  # hashes only, length-checked to 32 bytes


# ── extension precondition ──────────────────────────────────────────────────────────────────


def test_upgrade_without_pgvector__fails_with_clear_message(env_from_settings: Settings) -> None:
    engine = create_engine(env_from_settings.database_url, isolation_level="AUTOCOMMIT")
    with engine.connect() as c:
        c.execute(text("DROP EXTENSION vector"))
    engine.dispose()
    with pytest.raises(DBAPIError, match=r"create_ml_role\.sql"):
        command.upgrade(Config(str(ML_ROOT / "alembic.ini")), "head")
