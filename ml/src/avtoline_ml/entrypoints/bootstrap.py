"""Bootstrap collector CLI (ADR-0014, specs/bootstrap-data.md).

    python -m avtoline_ml.entrypoints.bootstrap count-targets [--top-makes N]
    python -m avtoline_ml.entrypoints.bootstrap collect --top 50 [--max-photos N]
    python -m avtoline_ml.entrypoints.bootstrap status

Runs around the clock by default; if ``ML_BOOTSTRAP_WINDOW_START``/``_END`` narrow the window, only
inside it unless ``--ignore-window`` is given for an approved manual run. Shares the request budget
with the catalogue checks (same throttle file).
"""

import argparse
import sys
from collections.abc import Sequence

import structlog
from sqlalchemy import text

from avtoline_ml.application.bootstrap.collect import CollectBootstrap, CollectionPolicy, RunStats
from avtoline_ml.application.bootstrap.ports import CollectionWindow
from avtoline_ml.config import BootstrapSettings, Settings
from avtoline_ml.infrastructure.bootstrap.catalogue_file import catalogue_models
from avtoline_ml.infrastructure.bootstrap.photo_processor import (
    PIPELINE_VERSION,
    BootstrapPhotoProcessor,
)
from avtoline_ml.infrastructure.bootstrap.source_client import Pace, SharedThrottle, SourceClient
from avtoline_ml.infrastructure.bootstrap.store import PostgresBootstrapStore
from avtoline_ml.infrastructure.bootstrap.window import AlwaysOpen, DailyWindow
from avtoline_ml.infrastructure.db.engine import build_engine
from avtoline_ml.infrastructure.observability.logging import configure_logging
from avtoline_ml.infrastructure.runtime.image_encoder import EncoderCard, OnnxImageEncoder
from avtoline_ml.infrastructure.runtime.onnx_detector import DetectorCard, OnnxDetector

DETECTOR = "detector.rtdetr_v2_r18vd"
ENCODER = "encoder.clip_vit_b32_laion2b"

log = structlog.get_logger("bootstrap")


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="bootstrap", description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    count = sub.add_parser("count-targets", help="listing count per model (page 1 of each)")
    count.add_argument("--top-makes", type=int, default=None)
    collect = sub.add_parser("collect", help="collect the most listed models")
    collect.add_argument("--top", type=int, default=50, help="models; 0 = all")
    collect.add_argument("--max-photos", type=int, default=None)
    sub.add_parser("status", help="counts so far")
    for p in (count, collect):
        p.add_argument("--ignore-window", action="store_true", help="approved manual run only")
    return parser


def _report(stats: RunStats) -> None:
    log.info(
        "bootstrap_run_finished",
        stopped=stats.stopped.value,
        detail=stats.detail,
        pages=stats.pages,
        pages_failed=stats.pages_failed,
        listings=stats.listings,
        photos_new=stats.photos_new,
        photos_duplicate=stats.photos_duplicate,
        photos_seen=stats.photos_seen,
        photos_failed=stats.photos_failed,
    )


def main(argv: Sequence[str] | None = None) -> int:
    args = _parser().parse_args(argv)
    settings = Settings()
    configure_logging(
        level=settings.log_level,
        json=settings.log_format.value == "json",
        service=f"{settings.service_name}-bootstrap",
    )
    engine = build_engine(settings)

    if args.command == "status":
        with engine.connect() as conn:
            row = conn.execute(
                text(
                    "SELECT (SELECT count(*) FROM ml.bootstrap_targets), "
                    "(SELECT count(*) FROM ml.bootstrap_progress WHERE completed_at IS NOT NULL), "
                    "(SELECT count(*) FROM ml.bootstrap_photos), "
                    "(SELECT count(*) FROM ml.bootstrap_photo_refs), "
                    "(SELECT count(*) FROM ml.bootstrap_embeddings)"
                )
            ).one()
        log.info(
            "bootstrap_status",
            targets=row[0],
            models_completed=row[1],
            photos=row[2],
            photo_refs=row[3],
            embeddings=row[4],
        )
        return 0

    boot = BootstrapSettings()  # pyright: ignore[reportCallIssue] — required values come from the env
    pace = Pace(
        min_interval_s=boot.min_interval_s, jitter_s=boot.jitter_s, hourly_cap=boot.hourly_cap
    )
    source = SourceClient(
        boot.source_base_url.get_secret_value(), SharedThrottle(boot.throttle_file, pace), pace
    )
    window: CollectionWindow = (
        AlwaysOpen()
        if args.ignore_window
        else DailyWindow(boot.window_start, boot.window_end, boot.timezone)
    )
    detector = OnnxDetector(
        boot.models_dir / f"{DETECTOR}.onnx",
        DetectorCard.load(boot.cards_dir / f"{DETECTOR}.json"),
        threads=boot.threads,
    )
    encoder = OnnxImageEncoder(
        boot.models_dir / f"{ENCODER}.onnx",
        EncoderCard.load(boot.cards_dir / f"{ENCODER}.json"),
        threads=boot.threads,
    )
    processor = BootstrapPhotoProcessor(detector, encoder)
    store = PostgresBootstrapStore(
        engine, backbone=processor.backbone, pipeline_version=PIPELINE_VERSION
    )
    use_case = CollectBootstrap(
        source, processor, store, window, boot.ref_key.get_secret_value().encode()
    )

    if args.command == "count-targets":
        if boot.catalog_json is None:
            log.error("bootstrap_config_missing", setting="ML_BOOTSTRAP_CATALOG_JSON")
            return 2
        models = catalogue_models(boot.catalog_json, top_makes=args.top_makes)
        log.info("bootstrap_count_targets_started", models=len(models))
        stats = use_case.count_targets(models)
    else:
        policy = CollectionPolicy(
            listings_per_model=boot.listings_per_model, max_photos_per_run=args.max_photos
        )
        log.info("bootstrap_collect_started", top=args.top, max_photos=args.max_photos)
        stats = use_case.collect(top=args.top or None, policy=policy)
    _report(stats)
    return 0 if stats.stopped.value in {"done", "window_closed", "photo_limit"} else 1


if __name__ == "__main__":
    sys.exit(main())
