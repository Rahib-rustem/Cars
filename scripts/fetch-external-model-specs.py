#!/usr/bin/env python3
"""
Pre-fetch valid engine/fuel/HP/transmission/body-type combos from external source listings
and store them in vehicle-model-specs.json for offline use at runtime.

Source: GET https://turbo.az/api/v2/autos?q[make][]=&q[model][]=

Only stores data observed in real external source ads (same rules as backend TurboAzVariantClient).

Usage:
  python3 scripts/fetch-external-model-specs.py
  python3 scripts/fetch-external-model-specs.py --popular-only --max-models 50
  python3 scripts/fetch-external-model-specs.py --make-id 8 --make-id 4
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from external_spec_utils import fetch_model_specs_with_delay, listing_count

DEFAULT_CATALOG = Path("backend/src/main/resources/data/vehicle-catalog.json")
DEFAULT_OUTPUT = Path("backend/src/main/resources/data/vehicle-model-specs.json")


def load_catalog(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def iter_models(
    catalog: dict[str, Any],
    *,
    popular_only: bool,
    make_ids: list[str] | None,
    max_models: int | None,
) -> list[tuple[str, str, str, str]]:
    """Yield (makeId, makeName, modelId, modelName) tuples."""
    popular = set(catalog.get("popularMakeIds") or [])
    id_to_make = {str(m["id"]): m for m in catalog.get("makes") or []}

    if make_ids:
        makes = [id_to_make[mid] for mid in make_ids if mid in id_to_make]
    else:
        makes = [
            m for m in catalog.get("makes") or []
            if not popular_only or str(m["id"]) in popular
        ]

    results: list[tuple[str, str, str, str]] = []
    for make in makes:
        make_id = str(make["id"])
        for model in make.get("models") or []:
            results.append((make_id, make["name"], str(model["id"]), model["name"]))
            if max_models is not None and len(results) >= max_models:
                return results
    return results


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch external source model specs into JSON")
    parser.add_argument("--catalog", type=Path, default=DEFAULT_CATALOG)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--popular-only", action="store_true", default=True)
    parser.add_argument("--all-makes", action="store_true", help="Fetch all makes (slow)")
    parser.add_argument("--make-id", action="append", dest="make_ids", help="Limit to make id(s)")
    parser.add_argument("--max-models", type=int, default=None, help="Cap number of models")
    parser.add_argument("--skip-empty", action="store_true", default=True, help="Skip models with 0 ads")
    parser.add_argument("--delay", type=float, default=0.12, help="Delay between listing requests")
    parser.add_argument("--merge", action="store_true", help="Merge with existing specs file")
    args = parser.parse_args()

    popular_only = not args.all_makes and args.popular_only
    make_ids = args.make_ids if args.make_ids else None

    if not args.catalog.exists():
        print(f"Catalog not found: {args.catalog}. Run catalog:fetch first.", file=sys.stderr)
        return 1

    catalog = load_catalog(args.catalog)
    models = iter_models(
        catalog,
        popular_only=popular_only,
        make_ids=make_ids,
        max_models=args.max_models,
    )

    existing_specs: dict[str, Any] = {}
    if args.merge and args.output.exists():
        with args.output.open(encoding="utf-8") as f:
            existing_specs = json.load(f).get("specs") or {}

    specs: dict[str, Any] = dict(existing_specs)
    fetched = 0
    skipped_no_ads = 0
    skipped_empty = 0

    print(f"Scanning {len(models)} models (popular_only={popular_only}) ...")

    for i, (make_id, make_name, model_id, model_name) in enumerate(models, start=1):
        key = f"{make_id}:{model_id}"
        label = f"{make_name} {model_name}"

        if args.skip_empty:
            count = listing_count(make_id, model_id)
            if count == 0:
                skipped_no_ads += 1
                continue

        print(f"[{i}/{len(models)}] {label} ...", flush=True)
        data = fetch_model_specs_with_delay(make_id, model_id, delay_sec=args.delay)
        if not data["variants"] and not data["categories"] and not data["years"]:
            skipped_empty += 1
            continue

        specs[key] = {
            "makeId": make_id,
            "makeName": make_name,
            "modelId": model_id,
            "modelName": model_name,
            "years": data["years"],
            "variants": data["variants"],
            "categories": data["categories"],
        }
        fetched += 1

    payload = {
        "version": 1,
        "source": "cars-catalog",
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "specCount": len(specs),
        "specs": specs,
    }

    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"Wrote {args.output}")
    print(f"  specs stored: {len(specs)}")
    print(f"  newly fetched: {fetched}")
    print(f"  skipped (no market listings): {skipped_no_ads}")
    print(f"  skipped (no spec data): {skipped_empty}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
