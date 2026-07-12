#!/usr/bin/env python3
"""
Fetch per-make generation/modification trees from turbo.az autocatalog SSR pages.

Source: GET https://turbo.az/autocatalog?make={makeId}&model={anyModelId}
        window.catalogGenerations = [...] embedded in HTML.

Writes one JSON shard per make:
  backend/src/main/resources/data/vehicle-generations/{makeId}.json

Usage:
  python3 scripts/fetch-turbo-az-autocatalog.py
  python3 scripts/fetch-turbo-az-autocatalog.py --popular-only
  python3 scripts/fetch-turbo-az-autocatalog.py --make-id 1 --make-id 4
  python3 scripts/fetch-turbo-az-autocatalog.py --resume
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DEFAULT_CATALOG = Path("backend/src/main/resources/data/vehicle-catalog.json")
DEFAULT_OUTPUT_DIR = Path("backend/src/main/resources/data/vehicle-generations")
CHECKPOINT_FILE = Path("backend/src/main/resources/data/vehicle-generations/.checkpoint.json")
USER_AGENT = "CarsAzCatalogFetcher/1.0"
AUTOCATALOG_URL = "https://turbo.az/autocatalog?make={make_id}&model={model_id}"


def load_catalog(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def fetch_generations_html(make_id: str, model_id: str) -> str:
    url = AUTOCATALOG_URL.format(make_id=make_id, model_id=model_id)
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/html",
            "Referer": "https://turbo.az/autocatalog",
        },
    )
    with urllib.request.urlopen(req, timeout=90) as resp:
        return resp.read().decode("utf-8", errors="replace")


def parse_generations_json(html: str) -> list[dict[str, Any]]:
    marker = "window.catalogGenerations = "
    start = html.find(marker)
    if start < 0:
        return []
    start += len(marker)
    data, _ = json.JSONDecoder().raw_decode(html, start)
    return data if isinstance(data, list) else []


def parse_years_label(label: str) -> tuple[int | None, int | None]:
    if not label:
        return None, None
    normalized = label.replace("–", "-").replace("—", "-").strip()
    if "i.z." in normalized.lower():
        m = re.search(r"(\d{4})", normalized)
        if m:
            y = int(m.group(1))
            return y, datetime.now(timezone.utc).year
        return None, None
    parts = [p.strip() for p in normalized.split("-") if p.strip()]
    nums = [int(p) for p in parts if re.fullmatch(r"\d{4}", p)]
    if len(nums) >= 2:
        return min(nums), max(nums)
    if len(nums) == 1:
        return nums[0], nums[0]
    return None, None


def parse_power_hp(raw: Any) -> int | None:
    if raw is None:
        return None
    m = re.search(r"(\d+)", str(raw))
    return int(m.group(1)) if m else None


def parse_liters(raw: Any) -> float | None:
    if not raw or raw == "-":
        return None
    m = re.search(r"([\d.]+)", str(raw))
    return float(m.group(1)) if m else None


def parse_int_field(raw: Any) -> int | None:
    if raw is None or raw == "":
        return None
    if isinstance(raw, int):
        return raw
    m = re.search(r"(\d+)", str(raw))
    return int(m.group(1)) if m else None


def extract_section_int(sections: list[dict[str, Any]], label_contains: str) -> int | None:
    for section in sections or []:
        for field in section.get("fields") or []:
            label = str(field.get("label") or "").lower()
            if label_contains.lower() in label:
                return parse_int_field(field.get("value"))
    return None


def extract_engine_cc(sections: list[dict[str, Any]], liters: float | None) -> int | None:
    for section in sections or []:
        for field in section.get("fields") or []:
            label = str(field.get("label") or "").lower()
            if "həcmi" in label and "sm" in label:
                cc = parse_int_field(field.get("value"))
                if cc:
                    return cc
    if liters is not None:
        return int(round(liters * 1000))
    return None


def normalize_modification(raw: dict[str, Any], category_name: str, category_icon: str | None) -> dict[str, Any] | None:
    if not raw:
        return None
    model = raw.get("model") or {}
    model_id = model.get("id")
    if model_id is None:
        return None

    fuel = raw.get("fuel_type") or {}
    gear = raw.get("gear") or {}
    transmission = raw.get("transmission") or {}
    generation = raw.get("generation") or {}
    category = raw.get("category") or {}

    liters = parse_liters(raw.get("engine_capacity"))
    sections = raw.get("sections") or []
    seats = extract_section_int(sections, "yerlərin sayı")
    doors = extract_section_int(sections, "qapıların sayı")
    engine_cc = extract_engine_cc(sections, liters)
    photos = raw.get("photos") or []
    thumbnails = raw.get("thumbnails") or []

    return {
        "id": str(raw.get("id") or ""),
        "optionName": raw.get("option_name") or "",
        "modelId": str(model_id),
        "modelName": model.get("name") or "",
        "generationId": str(generation.get("id") or ""),
        "generationName": generation.get("name") or "",
        "categoryId": str(category.get("id") or ""),
        "categoryName": category.get("name") or category_name,
        "categoryIcon": category_icon,
        "fuelTypeId": str(fuel.get("id") or ""),
        "fuelTypeName": fuel.get("name") or "",
        "gearId": str(gear.get("id") or "") if gear.get("id") is not None else None,
        "gearName": gear.get("name") or None,
        "transmissionId": str(transmission.get("id") or "") if transmission.get("id") is not None else None,
        "transmissionName": transmission.get("name") or None,
        "engineCapacityLiters": liters,
        "engineVolumeCc": engine_cc,
        "powerHp": parse_power_hp(raw.get("power")),
        "seats": seats,
        "doors": doors,
        "photoUrl": photos[0] if photos else (thumbnails[0] if thumbnails else None),
        "thumbnailUrl": thumbnails[0] if thumbnails else None,
    }


def build_make_shard(
    make_id: str,
    make_name: str,
    raw_generations: list[dict[str, Any]],
    model_names: dict[str, str],
) -> dict[str, Any]:
    """Group generations by model id."""
    models: dict[str, dict[str, Any]] = {}

    for gen in raw_generations:
        gen_id = str(gen.get("id") or "")
        gen_name = gen.get("name") or ""
        years_label = gen.get("years") or ""
        year_from, year_to = parse_years_label(years_label)

        for cat in gen.get("categories") or []:
            mod = normalize_modification(
                cat.get("modification") or {},
                cat.get("name") or "",
                cat.get("icon"),
            )
            if not mod:
                continue

            model_id = mod["modelId"]
            if model_id not in models:
                models[model_id] = {
                    "modelId": model_id,
                    "modelName": model_names.get(model_id) or mod["modelName"],
                    "generations": {},
                }

            gen_key = f"{gen_id}:{years_label}"
            gen_bucket = models[model_id]["generations"].setdefault(
                gen_key,
                {
                    "id": gen_id,
                    "name": gen_name,
                    "yearsLabel": years_label,
                    "yearFrom": year_from,
                    "yearTo": year_to,
                    "photoUrl": mod.get("photoUrl"),
                    "thumbnailUrl": mod.get("thumbnailUrl"),
                    "categories": {},
                },
            )

            if not gen_bucket.get("photoUrl") and mod.get("photoUrl"):
                gen_bucket["photoUrl"] = mod["photoUrl"]
                gen_bucket["thumbnailUrl"] = mod.get("thumbnailUrl")

            cat_id = mod["categoryId"] or mod["categoryName"]
            cat_bucket = gen_bucket["categories"].setdefault(
                cat_id,
                {
                    "id": mod["categoryId"],
                    "name": mod["categoryName"],
                    "icon": mod.get("categoryIcon"),
                    "modifications": [],
                },
            )

            mod_key = mod["id"]
            existing_ids = {m["id"] for m in cat_bucket["modifications"]}
            if mod_key and mod_key not in existing_ids:
                cat_bucket["modifications"].append(mod)

    # Convert nested dicts to lists
    result_models: list[dict[str, Any]] = []
    for model_id, model_data in sorted(models.items(), key=lambda x: x[1]["modelName"].lower()):
        generations = []
        for gen_data in model_data["generations"].values():
            categories = list(gen_data["categories"].values())
            categories.sort(key=lambda c: c["name"])
            gen_data["categories"] = categories
            generations.append(gen_data)
        generations.sort(key=lambda g: (g.get("yearFrom") or 0, g.get("name") or ""))
        result_models.append({
            "modelId": model_data["modelId"],
            "modelName": model_data["modelName"],
            "generations": generations,
        })

    return {
        "version": 1,
        "source": "cars-catalog",
        "makeId": make_id,
        "makeName": make_name,
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "modelCount": len(result_models),
        "models": result_models,
    }


def load_checkpoint() -> set[str]:
    if not CHECKPOINT_FILE.exists():
        return set()
    try:
        with CHECKPOINT_FILE.open(encoding="utf-8") as f:
            data = json.load(f)
        return set(str(x) for x in data.get("completedMakeIds") or [])
    except (json.JSONDecodeError, OSError):
        return set()


def save_checkpoint(completed: set[str]) -> None:
    CHECKPOINT_FILE.parent.mkdir(parents=True, exist_ok=True)
    with CHECKPOINT_FILE.open("w", encoding="utf-8") as f:
        json.dump(
            {
                "completedMakeIds": sorted(completed),
                "updatedAt": datetime.now(timezone.utc).isoformat(),
            },
            f,
            ensure_ascii=False,
            indent=2,
        )
        f.write("\n")


def iter_makes(
    catalog: dict[str, Any],
    *,
    popular_only: bool,
    make_ids: list[str] | None,
) -> list[dict[str, Any]]:
    popular = set(catalog.get("popularMakeIds") or [])
    makes = catalog.get("makes") or []
    if make_ids:
        id_set = set(make_ids)
        return [m for m in makes if str(m["id"]) in id_set]
    if popular_only:
        return [m for m in makes if str(m["id"]) in popular]
    return makes


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch turbo.az autocatalog generation trees")
    parser.add_argument("--catalog", type=Path, default=DEFAULT_CATALOG)
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR)
    parser.add_argument("--popular-only", action="store_true")
    parser.add_argument("--make-id", action="append", dest="make_ids")
    parser.add_argument("--delay", type=float, default=0.4, help="Seconds between make requests")
    parser.add_argument("--resume", action="store_true", help="Skip makes already in checkpoint")
    parser.add_argument("--max-retries", type=int, default=3)
    args = parser.parse_args()

    if not args.catalog.exists():
        print(f"Catalog not found: {args.catalog}. Run catalog:fetch first.", file=sys.stderr)
        return 1

    catalog = load_catalog(args.catalog)
    makes = iter_makes(catalog, popular_only=args.popular_only, make_ids=args.make_ids)
    if not makes:
        print("No makes to fetch.", file=sys.stderr)
        return 1

    args.output_dir.mkdir(parents=True, exist_ok=True)
    completed = load_checkpoint() if args.resume else set()

    ok = 0
    skipped = 0
    failed: list[str] = []

    for i, make in enumerate(makes, start=1):
        make_id = str(make["id"])
        make_name = make["name"]

        if args.resume and make_id in completed:
            skipped += 1
            continue

        models = make.get("models") or []
        if not models:
            print(f"[{i}/{len(makes)}] {make_name} ({make_id}): no models, skip")
            completed.add(make_id)
            continue

        first_model_id = str(models[0]["id"])
        model_names = {str(m["id"]): m["name"] for m in models}

        raw_gens: list[dict[str, Any]] = []
        for attempt in range(1, args.max_retries + 1):
            try:
                html = fetch_generations_html(make_id, first_model_id)
                raw_gens = parse_generations_json(html)
                break
            except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError) as exc:
                if attempt == args.max_retries:
                    print(f"[{i}/{len(makes)}] {make_name} ({make_id}): FAILED {exc}", file=sys.stderr)
                    failed.append(make_id)
                else:
                    time.sleep(attempt * 1.5)

        if not raw_gens:
            if make_id not in failed:
                print(f"[{i}/{len(makes)}] {make_name} ({make_id}): empty generations")
            save_checkpoint(completed)
            if args.delay > 0:
                time.sleep(args.delay)
            continue

        shard = build_make_shard(make_id, make_name, raw_gens, model_names)
        out_path = args.output_dir / f"{make_id}.json"
        with out_path.open("w", encoding="utf-8") as f:
            json.dump(shard, f, ensure_ascii=False, indent=2)
            f.write("\n")

        completed.add(make_id)
        save_checkpoint(completed)
        ok += 1
        print(
            f"[{i}/{len(makes)}] {make_name} ({make_id}): "
            f"{shard['modelCount']} models, {len(raw_gens)} raw generations"
        )

        if args.delay > 0:
            time.sleep(args.delay)

    print(f"\nDone: {ok} written, {skipped} skipped, {len(failed)} failed")
    if failed:
        print(f"Failed make ids: {', '.join(failed)}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
