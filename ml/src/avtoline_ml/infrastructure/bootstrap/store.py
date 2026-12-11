"""Postgres adapter for bootstrap data (migrations 0002/0003). Each photo is one transaction."""

from collections.abc import Sequence

from sqlalchemy import Engine, text

from avtoline_ml.application.bootstrap.ports import ProcessedPhoto, Progress
from avtoline_ml.domain.bootstrap.model import PhotoLabels, Target
from avtoline_ml.domain.vision.detection import Box

CATALOGUE_VERSION = "source-ids-1"  # labels are source ids = our catalogue's legacy ids


def _box(box: Box | None) -> list[float] | None:
    return None if box is None else [box.x1, box.y1, box.x2, box.y2]


def _vector(values: Sequence[float]) -> str:
    return "[" + ",".join(f"{v:.6g}" for v in values) + "]"


class PostgresBootstrapStore:
    """``BootstrapStore`` adapter."""

    def __init__(self, engine: Engine, *, backbone: str, pipeline_version: str) -> None:
        self._engine = engine
        self._backbone = backbone
        self._pipeline = pipeline_version

    def seen(self, ref_hash: bytes) -> bool:
        with self._engine.connect() as conn:
            row = conn.execute(
                text("SELECT 1 FROM ml.bootstrap_photo_refs WHERE source_ref_hash = :r"),
                {"r": ref_hash},
            ).first()
        return row is not None

    def save_photo(self, ref_hash: bytes, photo: ProcessedPhoto, labels: PhotoLabels) -> bool:
        with self._engine.begin() as conn:
            photo_id = conn.execute(
                text(
                    "INSERT INTO ml.bootstrap_photos "
                    "(sha256, width, height, vehicle_box, mark_boxes, pipeline_version) "
                    "VALUES (:sha, :w, :h, :vb, :mb, :pv) "
                    "ON CONFLICT (sha256) DO NOTHING RETURNING id"
                ),
                {
                    "sha": photo.sha256,
                    "w": photo.width,
                    "h": photo.height,
                    "vb": _box(photo.vehicle_box),
                    "mb": [c for box in photo.mark_boxes for c in _box(box) or ()],
                    "pv": self._pipeline,
                },
            ).scalar()
            is_new = photo_id is not None
            if not is_new:
                photo_id = conn.execute(
                    text("SELECT id FROM ml.bootstrap_photos WHERE sha256 = :sha"),
                    {"sha": photo.sha256},
                ).scalar_one()
            conn.execute(
                text(
                    "INSERT INTO ml.bootstrap_photo_refs (source_ref_hash, photo_id, make_id, "
                    "model_id, year, body_type, color, fuel, transmission, catalogue_version) "
                    "VALUES (:r, :p, :make, :model, :year, :body, :color, :fuel, :tr, :cv) "
                    "ON CONFLICT (source_ref_hash) DO NOTHING"
                ),
                {
                    "r": ref_hash,
                    "p": photo_id,
                    "make": labels.make_id,
                    "model": labels.model_id,
                    "year": labels.year,
                    "body": labels.body_type,
                    "color": labels.color,
                    "fuel": labels.fuel,
                    "tr": labels.transmission,
                    "cv": CATALOGUE_VERSION,
                },
            )
            if is_new:
                for variant, vector in photo.embeddings.items():
                    conn.execute(
                        text(
                            "INSERT INTO ml.bootstrap_embeddings "
                            "(photo_id, variant, backbone, vector) "
                            "VALUES (:p, :v, :b, CAST(:vec AS public.halfvec))"
                        ),
                        {"p": photo_id, "v": variant, "b": self._backbone, "vec": _vector(vector)},
                    )
        return is_new

    def progress(self, make_id: str, model_id: str) -> Progress:
        with self._engine.connect() as conn:
            row = conn.execute(
                text(
                    "SELECT pages_done, listings_done, photos_done, completed_at IS NOT NULL "
                    "FROM ml.bootstrap_progress WHERE make_id = :m AND model_id = :o"
                ),
                {"m": make_id, "o": model_id},
            ).first()
        if row is None:
            return Progress()
        return Progress(int(row[0]), int(row[1]), int(row[2]), bool(row[3]))

    def save_progress(self, make_id: str, model_id: str, progress: Progress) -> None:
        with self._engine.begin() as conn:
            conn.execute(
                text(
                    "INSERT INTO ml.bootstrap_progress (make_id, model_id, pages_done, "
                    "listings_done, photos_done, completed_at, updated_at) "
                    "VALUES (:m, :o, :p, :l, :ph, CASE WHEN :done THEN now() END, now()) "
                    "ON CONFLICT (make_id, model_id) DO UPDATE SET "
                    "pages_done = EXCLUDED.pages_done, listings_done = EXCLUDED.listings_done, "
                    "photos_done = EXCLUDED.photos_done, completed_at = EXCLUDED.completed_at, "
                    "updated_at = now()"
                ),
                {
                    "m": make_id,
                    "o": model_id,
                    "p": progress.pages_done,
                    "l": progress.listings_done,
                    "ph": progress.photos_done,
                    "done": progress.completed,
                },
            )

    def save_targets(self, targets: Sequence[Target]) -> None:
        with self._engine.begin() as conn:
            for t in targets:
                conn.execute(
                    text(
                        "INSERT INTO ml.bootstrap_targets (make_id, model_id, ads_count) "
                        "VALUES (:m, :o, :c) ON CONFLICT (make_id, model_id) DO UPDATE SET "
                        "ads_count = EXCLUDED.ads_count, counted_at = now()"
                    ),
                    {"m": t.make_id, "o": t.model_id, "c": t.ads_count},
                )

    def targets(self) -> list[Target]:
        with self._engine.connect() as conn:
            rows = conn.execute(
                text("SELECT make_id, model_id, ads_count FROM ml.bootstrap_targets")
            ).all()
        return [Target(str(r[0]), str(r[1]), int(r[2])) for r in rows]
