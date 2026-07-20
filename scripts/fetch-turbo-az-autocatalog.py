#!/usr/bin/env python3
"""
Fetch per-make generation/modification trees from turbo.az autocatalog SSR pages.

turbo.az embeds only ONE default modification per category in the base HTML.
Additional fuel/transmission variants require query params:
  fuel_type={id}&transmission={id}

Writes one JSON shard per make:
  backend/src/main/resources/data/vehicle-generations/{makeId}.json

Usage:
  python3 scripts/fetch-turbo-az-autocatalog.py
  python3 scripts/fetch-turbo-az-autocatalog.py --make-id 1
  python3 scripts/fetch-turbo-az-autocatalog.py --resume
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from itertools import product
from pathlib import Path
from typing import Any

DEFAULT_CATALOG = Path("backend/src/main/resources/data/vehicle-catalog.json")
DEFAULT_SPECS = Path("backend/src/main/resources/data/vehicle-model-specs.json")
DEFAULT_OUTPUT_DIR = Path("backend/src/main/resources/data/vehicle-generations")
CHECKPOINT_FILE = Path("backend/src/main/resources/data/vehicle-generations/.checkpoint.json")

# Popular makes in turbo.az UI order — Mercedes first for data quality checks.
POPULAR_MAKE_ORDER = ["4", "1", "23", "8", "3", "5", "41", "2", "29", "163", "7", "20"]

# Extra seed models per make (turbo.az autocatalog tree varies by seed model_id).
MAKE_MODEL_PREFIXES: dict[str, list[str]] = {
    "4": [
        "A ", "C ", "E ", "S ", "GLA", "GLB", "GLC", "GLE", "GLS", "GL ",
        "ML ", "G ", "CLS", "AMG GT", "EQ ", "Vito", "Sprinter", "V ", "CLA ",
    ],
    "1": ["Elantra", "Sonata", "Tucson", "Santa Fe", "Accent", "Terracan", "Creta", "Palisade"],
    "3": ["320", "520", "X5", "X3", "118", "218", "420", "530"],
    "23": ["Camry", "Corolla", "RAV4", "Land Cruiser", "Prius", "Highlander"],
    "8": ["Sportage", "Sorento", "Rio", "Cerato", "Optima", "K5"],
}
USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
)
AUTOCATALOG_URL = "https://turbo.az/autocatalog?make={make_id}&model={model_id}"


def load_catalog(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def catalog_fuel_ids(catalog: dict[str, Any]) -> list[str]:
    return [str(f["id"]) for f in catalog.get("fuelTypes") or []]


def catalog_transmission_ids(catalog: dict[str, Any]) -> list[str]:
    return [str(t["id"]) for t in catalog.get("transmissions") or []]


def fetch_autocatalog_html(
    make_id: str,
    model_id: str,
    params: dict[str, str] | None = None,
    *,
    max_retries: int = 4,
) -> str:
    qs = f"make={make_id}&model={model_id}"
    for key, value in (params or {}).items():
        if value:
            qs += f"&{key}={value}"
    url = f"https://turbo.az/autocatalog?{qs}"
    last_error: Exception | None = None

    for attempt in range(1, max_retries + 1):
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "text/html",
                "Referer": "https://turbo.az/autocatalog",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                return resp.read().decode("utf-8", errors="replace")
        except urllib.error.HTTPError as exc:
            last_error = exc
            if exc.code in {403, 429, 503} and attempt < max_retries:
                time.sleep(attempt * 2.5)
                continue
            raise
        except (urllib.error.URLError, TimeoutError, ConnectionResetError, ConnectionError, OSError) as exc:
            last_error = exc
            if attempt < max_retries:
                time.sleep(attempt * 2.0)
                continue
            raise

    if last_error:
        raise last_error
    raise RuntimeError("fetch_autocatalog_html failed without error")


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


def extract_model_ids(raw_generations: list[dict[str, Any]]) -> set[str]:
    ids: set[str] = set()
    for gen in raw_generations:
        for cat in gen.get("categories") or []:
            mod = normalize_modification(cat.get("modification") or {}, cat.get("name") or "", cat.get("icon"))
            if mod and mod.get("modelId"):
                ids.add(mod["modelId"])
    return ids


def load_spec_model_keys() -> set[str]:
    if not DEFAULT_SPECS.exists():
        return set()
    try:
        with DEFAULT_SPECS.open(encoding="utf-8") as f:
            return set((json.load(f).get("specs") or {}).keys())
    except (json.JSONDecodeError, OSError):
        return set()


def choose_seed_model_ids(
    make: dict[str, Any],
    *,
    spec_keys: set[str],
    max_seeds: int,
) -> list[str]:
    """Pick multiple catalog model ids — autocatalog HTML differs per seed model."""
    make_id = str(make["id"])
    catalog_models = make.get("models") or []
    by_id = {str(m["id"]): m["name"] for m in catalog_models}
    seeds: list[str] = []

    if catalog_models:
        seeds.append(str(catalog_models[0]["id"]))

    prefixes = MAKE_MODEL_PREFIXES.get(make_id, [])
    for prefix in prefixes:
        for model_id, name in by_id.items():
            if name.startswith(prefix) or name == prefix:
                seeds.append(model_id)

    for key in sorted(spec_keys):
        if not key.startswith(f"{make_id}:"):
            continue
        model_id = key.split(":", 1)[1]
        if model_id in by_id:
            seeds.append(model_id)

    return list(dict.fromkeys(seeds))[:max_seeds]


def fetch_raw_generations_for_make(
    make_id: str,
    seed_model_ids: list[str],
    *,
    delay: float,
    max_retries: int,
) -> list[dict[str, Any]]:
    merged: list[dict[str, Any]] = []
    known_models: set[str] = set()

    for i, seed_id in enumerate(seed_model_ids, start=1):
        raw: list[dict[str, Any]] = []
        for attempt in range(1, max_retries + 1):
            try:
                html = fetch_autocatalog_html(make_id, seed_id)
                raw = parse_generations_json(html)
                break
            except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError) as exc:
                if attempt == max_retries:
                    print(f"    seed {i}/{len(seed_model_ids)} model={seed_id}: FAILED {exc}", file=sys.stderr)
                else:
                    backoff = attempt * 3.0
                    if isinstance(exc, urllib.error.HTTPError) and exc.code in {403, 429}:
                        backoff = attempt * 10.0
                    time.sleep(backoff)

        if not raw:
            if delay > 0:
                time.sleep(delay)
            continue

        new_models = extract_model_ids(raw) - known_models
        if new_models or not known_models:
            merged.extend(raw)
            known_models |= extract_model_ids(raw)
            print(
                f"    seed {i}/{len(seed_model_ids)} model={seed_id}: "
                f"+{len(new_models)} models (total {len(known_models)})",
                flush=True,
            )
        elif len(seed_model_ids) > 1:
            print(f"    seed {i}/{len(seed_model_ids)} model={seed_id}: no new models, skip", flush=True)

        if delay > 0:
            time.sleep(delay)

    return merged


def extract_targets(raw_generations: list[dict[str, Any]]) -> set[tuple[str, str]]:
    targets: set[tuple[str, str]] = set()
    for gen in raw_generations:
        gen_id = str(gen.get("id") or "")
        for cat in gen.get("categories") or []:
            mod = normalize_modification(cat.get("modification") or {}, cat.get("name") or "", cat.get("icon"))
            if mod and mod.get("modelId") and gen_id:
                targets.add((mod["modelId"], gen_id))
    return targets


def discovery_param_combos(fuel_ids: list[str], trans_ids: list[str]) -> list[dict[str, str]]:
    combos: list[dict[str, str]] = [{}]
    combos.extend({"fuel_type": ft} for ft in fuel_ids)
    combos.extend({"fuel_type": ft, "transmission": tr} for ft, tr in product(fuel_ids, trans_ids))
    return combos


def discover_modifications_for_target(
    make_id: str,
    model_id: str,
    generation_id: str,
    fuel_ids: list[str],
    trans_ids: list[str],
    *,
    discover_delay: float,
    discover_workers: int,
) -> list[dict[str, Any]]:
    """Fetch all modification variants turbo.az exposes via fuel/transmission params."""
    seen: dict[str, dict[str, Any]] = {}
    lock = threading.Lock()
    combos = discovery_param_combos(fuel_ids, trans_ids)

    def fetch_combo(params: dict[str, str]) -> list[dict[str, Any]]:
        found: list[dict[str, Any]] = []
        try:
            html = fetch_autocatalog_html(
                make_id,
                model_id,
                {"generation_id": generation_id, **params},
            )
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ConnectionResetError, ConnectionError, OSError):
            return found

        for gen in parse_generations_json(html):
            if str(gen.get("id") or "") != generation_id:
                continue
            for cat in gen.get("categories") or []:
                mod = normalize_modification(cat.get("modification") or {}, cat.get("name") or "", cat.get("icon"))
                if not mod or mod.get("modelId") != model_id:
                    continue
                mod_id = mod.get("id")
                if mod_id:
                    found.append(mod)

        if discover_delay > 0:
            time.sleep(discover_delay)
        return found

    workers = max(1, discover_workers)
    with ThreadPoolExecutor(max_workers=workers) as executor:
        futures = [executor.submit(fetch_combo, params) for params in combos]
        for future in as_completed(futures):
            try:
                result = future.result()
            except Exception as exc:
                print(f"    discovery combo error (skipped): {exc}", file=sys.stderr, flush=True)
                continue
            for mod in result:
                mod_id = mod.get("id")
                if not mod_id:
                    continue
                with lock:
                    if mod_id not in seen:
                        seen[mod_id] = mod

    return list(seen.values())


def build_make_shard(
    make_id: str,
    make_name: str,
    raw_generations: list[dict[str, Any]],
    model_names: dict[str, str],
    discovered: dict[tuple[str, str], list[dict[str, Any]]],
) -> dict[str, Any]:
    models: dict[str, dict[str, Any]] = {}

    for gen in raw_generations:
        gen_id = str(gen.get("id") or "")
        gen_name = gen.get("name") or ""
        years_label = gen.get("years") or ""
        year_from, year_to = parse_years_label(years_label)

        for cat in gen.get("categories") or []:
            base_mod = normalize_modification(cat.get("modification") or {}, cat.get("name") or "", cat.get("icon"))
            if not base_mod:
                continue

            model_id = base_mod["modelId"]
            target_mods = discovered.get((model_id, gen_id)) or [base_mod]

            if model_id not in models:
                models[model_id] = {
                    "modelId": model_id,
                    "modelName": model_names.get(model_id) or base_mod["modelName"],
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
                    "photoUrl": base_mod.get("photoUrl"),
                    "thumbnailUrl": base_mod.get("thumbnailUrl"),
                    "categories": {},
                },
            )

            if not gen_bucket.get("photoUrl") and base_mod.get("photoUrl"):
                gen_bucket["photoUrl"] = base_mod["photoUrl"]
                gen_bucket["thumbnailUrl"] = base_mod.get("thumbnailUrl")

            cat_id = base_mod["categoryId"] or base_mod["categoryName"]
            cat_bucket = gen_bucket["categories"].setdefault(
                cat_id,
                {
                    "id": base_mod["categoryId"],
                    "name": base_mod["categoryName"],
                    "icon": base_mod.get("categoryIcon"),
                    "modifications": [],
                },
            )

            existing_ids = {m["id"] for m in cat_bucket["modifications"]}
            for mod in target_mods:
                if mod.get("categoryId") and mod["categoryId"] != cat_bucket["id"]:
                    continue
                if mod.get("categoryName") and mod["categoryName"] != cat_bucket["name"]:
                    continue
                mod_key = mod.get("id")
                if mod_key and mod_key not in existing_ids:
                    cat_bucket["modifications"].append(mod)
                    existing_ids.add(mod_key)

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


def shard_looks_complete(path: Path) -> bool:
    """True when an on-disk make shard has at least one model (usable for resume)."""
    try:
        with path.open(encoding="utf-8") as f:
            data = json.load(f)
        models = data.get("models") or []
        return isinstance(models, list) and len(models) > 0
    except (json.JSONDecodeError, OSError, TypeError):
        return False


def sync_checkpoint_from_shards(output_dir: Path, completed: set[str]) -> set[str]:
    """Backfill checkpoint from existing shards so resume does not re-fetch finished makes."""
    added = 0
    for path in output_dir.glob("*.json"):
        if path.name.startswith("."):
            continue
        make_id = path.stem
        if make_id in completed:
            continue
        if shard_looks_complete(path):
            completed.add(make_id)
            added += 1
    if added:
        save_checkpoint(completed)
        print(f"Synced checkpoint from shards: +{added} makes (now {len(completed)})", flush=True)
    return completed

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
        order = {mid: idx for idx, mid in enumerate(POPULAR_MAKE_ORDER)}
        popular_makes = [m for m in makes if str(m["id"]) in popular]
        popular_makes.sort(key=lambda m: order.get(str(m["id"]), 999))
        return popular_makes
    return makes


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch turbo.az autocatalog generation trees")
    parser.add_argument("--catalog", type=Path, default=DEFAULT_CATALOG)
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR)
    parser.add_argument("--popular-only", action="store_true")
    parser.add_argument("--make-id", action="append", dest="make_ids")
    parser.add_argument("--delay", type=float, default=0.4, help="Seconds between make requests")
    parser.add_argument(
        "--discover-delay",
        type=float,
        default=0.06,
        help="Seconds between modification discovery requests (per worker)",
    )
    parser.add_argument(
        "--discover-workers",
        type=int,
        default=2,
        help="Parallel workers for modification discovery per target",
    )
    parser.add_argument("--skip-discovery", action="store_true", help="Only store default modification per category")
    parser.add_argument("--resume", action="store_true", help="Skip makes already in checkpoint / on-disk shards")
    parser.add_argument("--force-refetch", action="store_true", help="Ignore checkpoint for selected makes")
    parser.add_argument(
        "--multi-seed",
        action="store_true",
        help="Fetch autocatalog with multiple model seeds per make (recommended for Mercedes)",
    )
    parser.add_argument(
        "--max-seeds",
        type=int,
        default=80,
        help="Max seed model ids per make when --multi-seed is set",
    )
    parser.add_argument("--max-retries", type=int, default=3)
    args = parser.parse_args()

    if not args.catalog.exists():
        print(f"Catalog not found: {args.catalog}. Run catalog:fetch first.", file=sys.stderr)
        return 1

    catalog = load_catalog(args.catalog)
    fuel_ids = catalog_fuel_ids(catalog)
    trans_ids = catalog_transmission_ids(catalog)
    makes = iter_makes(catalog, popular_only=args.popular_only, make_ids=args.make_ids)
    if not makes:
        print("No makes to fetch.", file=sys.stderr)
        return 1

    use_multi_seed = args.multi_seed or args.popular_only or bool(args.make_ids)
    spec_keys = load_spec_model_keys() if use_multi_seed else set()

    args.output_dir.mkdir(parents=True, exist_ok=True)
    completed = load_checkpoint() if args.resume and not args.force_refetch else set()
    # When resuming, trust existing shards so a lost/partial checkpoint
    # does not force days of duplicate work.
    if args.resume and not args.force_refetch:
        completed = sync_checkpoint_from_shards(args.output_dir, completed)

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
        if use_multi_seed:
            seed_ids = choose_seed_model_ids(make, spec_keys=spec_keys, max_seeds=args.max_seeds)
            print(
                f"[{i}/{len(makes)}] {make_name} ({make_id}): "
                f"fetching {len(seed_ids)} seed models...",
                flush=True,
            )
            raw_gens = fetch_raw_generations_for_make(
                make_id,
                seed_ids,
                delay=args.delay,
                max_retries=args.max_retries,
            )
        else:
            for attempt in range(1, args.max_retries + 1):
                try:
                    html = fetch_autocatalog_html(make_id, first_model_id)
                    raw_gens = parse_generations_json(html)
                    break
                except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError) as exc:
                    if attempt == args.max_retries:
                        print(f"[{i}/{len(makes)}] {make_name} ({make_id}): FAILED {exc}", file=sys.stderr)
                        failed.append(make_id)
                        if isinstance(exc, urllib.error.HTTPError) and exc.code in {403, 429}:
                            print("  rate limited — pausing 90s before next make", flush=True)
                            time.sleep(90)
                    else:
                        backoff = attempt * 3.0
                        if isinstance(exc, urllib.error.HTTPError) and exc.code in {403, 429}:
                            backoff = attempt * 10.0
                        time.sleep(backoff)

        if not raw_gens:
            if make_id not in failed:
                print(f"[{i}/{len(makes)}] {make_name} ({make_id}): empty generations", file=sys.stderr)
                if use_multi_seed:
                    failed.append(make_id)
            save_checkpoint(completed)
            if args.delay > 0:
                time.sleep(args.delay)
            continue

        discovered: dict[tuple[str, str], list[dict[str, Any]]] = {}
        if not args.skip_discovery:
            targets = extract_targets(raw_gens)
            print(f"[{i}/{len(makes)}] {make_name} ({make_id}): discovering mods for {len(targets)} model/generation pairs...")
            for j, (model_id, gen_id) in enumerate(sorted(targets), start=1):
                mods = discover_modifications_for_target(
                    make_id,
                    model_id,
                    gen_id,
                    fuel_ids,
                    trans_ids,
                    discover_delay=args.discover_delay,
                    discover_workers=args.discover_workers,
                )
                discovered[(model_id, gen_id)] = mods
                if j % 25 == 0:
                    print(f"  ... {j}/{len(targets)} targets")

        shard = build_make_shard(make_id, make_name, raw_gens, model_names, discovered)
        out_path = args.output_dir / f"{make_id}.json"
        with out_path.open("w", encoding="utf-8") as f:
            json.dump(shard, f, ensure_ascii=False, indent=2)
            f.write("\n")

        completed.add(make_id)
        save_checkpoint(completed)
        ok += 1
        mod_count = sum(
            len(c.get("modifications") or [])
            for m in shard["models"]
            for g in m.get("generations") or []
            for c in g.get("categories") or []
        )
        print(
            f"[{i}/{len(makes)}] {make_name} ({make_id}): "
            f"{shard['modelCount']} models, {len(raw_gens)} raw generations, {mod_count} modifications"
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
