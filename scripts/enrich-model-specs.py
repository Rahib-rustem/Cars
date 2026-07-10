#!/usr/bin/env python3
"""
Enrich vehicle-model-specs.json with manufacturing years and full modification data
from auto-data.net. Merges with existing listing-based specs.

Usage:
  python3 scripts/enrich-model-specs.py --make-id 1 --model-name Terracan
  python3 scripts/enrich-model-specs.py --popular-only
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from auto_data_client import fetch_model_profile, load_brand_slugs

DEFAULT_CATALOG = Path("backend/src/main/resources/data/vehicle-catalog.json")
DEFAULT_SPECS = Path("backend/src/main/resources/data/vehicle-model-specs.json")


def merge_profiles(listing: dict[str, Any] | None, enriched: dict[str, Any] | None) -> dict[str, Any]:
    result: dict[str, Any] = {}

    if enriched:
        result["productionYearFrom"] = enriched.get("productionYearFrom")
        result["productionYearTo"] = enriched.get("productionYearTo")
        result["years"] = enriched.get("years") or []
        result["seats"] = enriched.get("seats") or []
        result["doors"] = enriched.get("doors") or []
        result["variants"] = list(enriched.get("variants") or [])
        result["categories"] = list(enriched.get("categories") or [])
    elif listing:
        result["years"] = listing.get("years") or []
        result["productionYearFrom"] = listing.get("productionYearFrom")
        result["productionYearTo"] = listing.get("productionYearTo")
        result["variants"] = list(listing.get("variants") or [])
        result["categories"] = list(listing.get("categories") or [])
        result["seats"] = listing.get("seats") or []
        result["doors"] = listing.get("doors") or []
    else:
        return {}

    if listing:
        listing_years = listing.get("years") or []
        if listing_years and not result.get("years"):
            result["years"] = listing_years
        # Merge listing variants (market-specific) with enriched
        seen = {variant_key(v) for v in result.get("variants", [])}
        for v in listing.get("variants") or []:
            if variant_key(v) not in seen:
                result.setdefault("variants", []).append(v)
                seen.add(variant_key(v))
        seen_cat = {c.get("name") for c in result.get("categories", [])}
        for c in listing.get("categories") or []:
            if c.get("name") not in seen_cat:
                result.setdefault("categories", []).append(c)

    return result


def variant_key(v: dict[str, Any]) -> str:
    return f"{v.get('fuelType')}:{v.get('engineVolume')}:{v.get('power')}:{v.get('transmission')}"


def main() -> int:
    parser = argparse.ArgumentParser(description="Enrich model specs with manufacturing data")
    parser.add_argument("--catalog", type=Path, default=DEFAULT_CATALOG)
    parser.add_argument("--specs", type=Path, default=DEFAULT_SPECS)
    parser.add_argument("--popular-only", action="store_true")
    parser.add_argument("--make-id", action="append", dest="make_ids")
    parser.add_argument("--model-name", dest="model_names", action="append")
    parser.add_argument("--max-models", type=int, default=None)
    args = parser.parse_args()

    catalog = json.loads(args.catalog.read_text(encoding="utf-8"))
    specs_data = json.loads(args.specs.read_text(encoding="utf-8")) if args.specs.exists() else {"specs": {}}
    specs: dict[str, Any] = specs_data.get("specs") or {}

    popular = set(catalog.get("popularMakeIds") or [])
    brands = load_brand_slugs()
    enriched_count = 0
    targets: list[tuple[str, str, str, str]] = []

    for make in catalog.get("makes") or []:
        make_id = str(make["id"])
        if args.make_ids and make_id not in args.make_ids:
            continue
        if args.popular_only and make_id not in popular:
            continue
        for model in make.get("models") or []:
            if args.model_names and model["name"] not in args.model_names:
                continue
            targets.append((make_id, make["name"], str(model["id"]), model["name"]))
            if args.max_models and len(targets) >= args.max_models:
                break
        if args.max_models and len(targets) >= args.max_models:
            break

    print(f"Enriching {len(targets)} models ...")
    for i, (make_id, make_name, model_id, model_name) in enumerate(targets, start=1):
        key = f"{make_id}:{model_id}"
        print(f"[{i}/{len(targets)}] {make_name} {model_name} ...", flush=True)
        try:
            profile = fetch_model_profile(make_name, model_name, brands)
        except Exception as exc:
            print(f"  skip: {exc}", flush=True)
            profile = None

        existing = specs.get(key)
        if profile is None and existing and existing.get("productionYearFrom"):
            print("  keep existing enriched data", flush=True)
            continue

        merged = merge_profiles(existing, profile)
        if not merged:
            continue

        entry = specs.get(key, {})
        entry.update({
            "makeId": make_id,
            "makeName": make_name,
            "modelId": model_id,
            "modelName": model_name,
            **merged,
        })
        specs[key] = entry
        enriched_count += 1

    payload = {
        "version": 2,
        "source": "cars-catalog",
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "specCount": len(specs),
        "specs": specs,
    }
    args.specs.parent.mkdir(parents=True, exist_ok=True)
    args.specs.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"Wrote {args.specs}")
    print(f"  enriched: {enriched_count}")
    print(f"  total specs: {len(specs)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
