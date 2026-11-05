#!/usr/bin/env python3
"""
Fetch vehicle catalog (makes, models, colors, categories) from external source public API
and write a normalized JSON file for Avtoline.

Source: GET https://turbo.az/api/v2/properties?property=make

Usage:
  python3 scripts/fetch-external-catalog.py
  python3 scripts/fetch-external-catalog.py --output backend/src/main/resources/data/vehicle-catalog.json
  python3 scripts/fetch-external-catalog.py --merge-only --previous <old.json>   # re-apply curation, no fetch

The source decides WHICH models exist and how they are grouped. Our own curation is kept on every
refresh (preserve_curated): the popular-first picker order — `popular`/`sortOrder` on groups and
the single-model popular groups (commit 253e6c2a). A plain refresh used to drop it: on
2026-10-12 it flattened 19 makes (Hyundai 6 groups → 1, Sonata/Elantra/… no longer first).
"""

from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from typing import Any

SOURCE_PROPERTIES_URL = "https://turbo.az/api/v2/properties?property=make"
DEFAULT_OUTPUT = "backend/src/main/resources/data/vehicle-catalog.json"
USER_AGENT = "CarsAzCatalogFetcher/1.0 (+local dev; respects external source ToS)"


def fetch_catalog() -> dict[str, Any]:
    req = urllib.request.Request(
        SOURCE_PROPERTIES_URL,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/json",
            "Referer": "https://turbo.az/autos",
        },
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        return json.loads(resp.read().decode("utf-8"))


def normalize_model(raw: dict[str, Any]) -> dict[str, Any] | None:
    if raw.get("kind") != "cars":
        return None
    return {
        "id": str(raw["id"]),
        "name": raw["name"],
    }


def normalize_model_group(raw_group: dict[str, Any]) -> dict[str, Any] | None:
    group_info = raw_group.get("group") or {}
    group_id = group_info.get("id")
    group_models: list[dict[str, Any]] = []
    seen: set[str] = set()
    for model in raw_group.get("models") or []:
        normalized = normalize_model(model)
        if normalized and normalized["id"] not in seen:
            seen.add(normalized["id"])
            group_models.append(normalized)
    if not group_models:
        return None
    return {
        "id": str(group_id) if group_id is not None else None,
        "name": group_info.get("name"),
        "models": group_models,
    }


def normalize_make(raw: dict[str, Any]) -> dict[str, Any] | None:
    models: list[dict[str, Any]] = []
    model_groups: list[dict[str, Any]] = []
    seen: set[str] = set()
    for raw_group in raw.get("models") or []:
        normalized_group = normalize_model_group(raw_group)
        if not normalized_group:
            continue
        model_groups.append(normalized_group)
        for model in normalized_group["models"]:
            if model["id"] not in seen:
                seen.add(model["id"])
                models.append(model)
    if not models:
        return None
    return {
        "id": str(raw["id"]),
        "name": raw["name"],
        "logoUrl": raw.get("logo_url"),
        "adCount": raw.get("ad_count") or 0,
        "models": models,
        "modelGroups": model_groups,
    }


def normalize_category(raw: dict[str, Any]) -> dict[str, Any] | None:
    if raw.get("kind") != "cars":
        return None
    return {
        "id": str(raw["id"]),
        "name": raw["name"],
    }


def normalize_color(raw: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(raw["id"]),
        "name": raw["name"],
        "hex": raw.get("hex_code") or "#808080",
    }


def build_catalog(payload: dict[str, Any]) -> dict[str, Any]:
    makes: list[dict[str, Any]] = []
    for raw_make in payload.get("makes") or []:
        normalized = normalize_make(raw_make)
        if normalized:
            makes.append(normalized)
    makes.sort(key=lambda m: m["name"].lower())

    popular_ids = [str(m["id"]) for m in payload.get("makes_popular") or []]

    categories = [
        c
        for c in (normalize_category(x) for x in payload.get("categories") or [])
        if c is not None
    ]

    colors = [normalize_color(c) for c in payload.get("colors") or []]
    years = payload.get("reg_years") or []
    engine_volumes = payload.get("engine_volumes") or []

    fuel_types = []
    for f in payload.get("fuel_types") or []:
        fuel_types.append({
            "id": str(f["id"]),
            "name": f["name"],
            "dependentFields": f.get("dependent_fields") or [],
        })

    gears = [
        {"id": str(g["id"]), "name": g["name"]}
        for g in payload.get("gears") or []
    ]
    markets = [
        {"id": str(m["id"]), "name": m["name"]}
        for m in payload.get("markets") or []
    ]
    extras = [
        {"id": str(e["id"]), "name": e["name"]}
        for e in payload.get("extras") or []
    ]
    seats = [
        {"id": str(s["id"]), "name": s["name"]}
        for s in payload.get("seats_number") or []
    ]

    return {
        "version": 3,
        "source": "cars-catalog",
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "popularMakeIds": popular_ids,
        "makes": makes,
        "categories": categories,
        "colors": colors,
        "years": years,
        "engineVolumes": engine_volumes,
        "fuelTypes": fuel_types,
        "transmissions": [
            {"id": str(t["id"]), "name": t["name"]}
            for t in payload.get("transmissions") or []
        ],
        "gears": gears,
        "markets": markets,
        "extras": extras,
        "seats": seats,
    }


def _is_popular_single(group: dict[str, Any]) -> bool:
    return bool(group.get("popular")) and not group.get("name") and len(group.get("models") or []) == 1


def preserve_curated_make(previous: dict[str, Any], current: dict[str, Any]) -> dict[str, Any]:
    """Re-apply our popular-first curation from `previous` onto a freshly fetched make.

    - named groups (stable source id): copy `popular` / `sortOrder`;
    - our single-model popular groups (no name, one model): pulled back out of the ungrouped
      bucket into their own group, same order — only if the model still exists on the source;
    - the ungrouped bucket keeps the explicit `popular: false, sortOrder: 0` it had;
    - result order: popular groups by sortOrder, then the rest in source order.
    Membership is never invented: a model the source no longer lists is not resurrected.
    """
    prev_groups = previous.get("modelGroups") or []
    groups = [dict(g, models=[dict(m) for m in g.get("models") or []]) for g in current.get("modelGroups") or []]
    present = {m["id"] for m in current.get("models") or []}

    curated_named = {g["id"]: g for g in prev_groups if g.get("id") and (g.get("popular") is not None or g.get("sortOrder") is not None)}
    for g in groups:
        c = curated_named.get(g.get("id"))
        if c:
            g["popular"] = c.get("popular")
            g["sortOrder"] = c.get("sortOrder")

    singles: list[dict[str, Any]] = []
    for pg in prev_groups:
        if not _is_popular_single(pg):
            continue
        model = pg["models"][0]
        if model["id"] not in present:
            continue
        for g in groups:  # take it out of wherever the source put it (normally the ungrouped bucket)
            if not g.get("name"):
                g["models"] = [m for m in g["models"] if m["id"] != model["id"]]
        singles.append({"id": None, "name": None, "popular": True, "sortOrder": pg.get("sortOrder"),
                        "models": [dict(model)]})

    if any(not g.get("name") and g.get("popular") is False for g in prev_groups):
        for g in groups:
            if not g.get("name") and g.get("popular") is None:
                g["popular"], g["sortOrder"] = False, 0

    groups = [g for g in groups if g.get("models")]
    popular = sorted([g for g in groups + singles if g.get("popular")], key=lambda g: g.get("sortOrder") or 0)
    rest = [g for g in groups if not g.get("popular")]
    return dict(current, modelGroups=popular + rest)


def preserve_curated(previous: dict[str, Any] | None, catalog: dict[str, Any]) -> dict[str, Any]:
    if not previous:
        return catalog
    prev_by_id = {m["id"]: m for m in previous.get("makes") or []}
    catalog["makes"] = [preserve_curated_make(prev_by_id[m["id"]], m) if m["id"] in prev_by_id else m
                        for m in catalog["makes"]]
    return catalog


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch external source vehicle catalog")
    parser.add_argument("--output", default=DEFAULT_OUTPUT)
    parser.add_argument("--previous", default=None,
                        help="Catalog whose curation (popular order) to keep; default: the current --output file")
    parser.add_argument("--merge-only", action="store_true",
                        help="Don't fetch: re-apply --previous curation onto the current --output file")
    args = parser.parse_args()

    previous_path = args.previous or args.output
    try:
        with open(previous_path, encoding="utf-8") as f:
            previous = json.load(f)
    except FileNotFoundError:
        previous = None

    if args.merge_only:
        with open(args.output, encoding="utf-8") as f:
            catalog = preserve_curated(previous, json.load(f))
    else:
        print(f"Fetching {SOURCE_PROPERTIES_URL} ...")
        try:
            payload = fetch_catalog()
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError) as exc:
            print(f"Failed to fetch catalog: {exc}", file=sys.stderr)
            return 1
        catalog = preserve_curated(previous, build_catalog(payload))
    make_count = len(catalog["makes"])
    model_count = sum(len(m["models"]) for m in catalog["makes"])

    with open(args.output, "w", encoding="utf-8") as f:
        json.dump(catalog, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"Wrote {args.output}")
    print(f"  makes: {make_count}")
    print(f"  models (cars only): {model_count}")
    print(f"  categories: {len(catalog['categories'])}")
    print(f"  colors: {len(catalog['colors'])}")
    print(f"  years: {len(catalog['years'])}")
    print(f"  engineVolumes: {len(catalog.get('engineVolumes') or [])}")
    print(f"  gears: {len(catalog.get('gears') or [])}")
    print(f"  markets: {len(catalog.get('markets') or [])}")
    print(f"  extras: {len(catalog.get('extras') or [])}")
    print(f"  seats: {len(catalog.get('seats') or [])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
