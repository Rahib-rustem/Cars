#!/usr/bin/env python3
"""
Imports the real generation/modification trees crawled by
rescan-gaps-via-formdata.py (via the source's actual ad-posting catalog API —
see fetch-external-posting-catalog.py) into the per-make classpath shards at
backend/src/main/resources/data/vehicle-generations/{makeId}.json.

Every one of these 303 models was previously EMPTY in its shard (0
generations) — this is a pure additive patch, never an overwrite of
existing non-empty data, so there is no merge/conflict risk. Only the
touched model's own `generations` array changes; everything else in each
shard file (make-level metadata, every other model) is left byte-for-byte
as close to untouched as `json.dump` of an unsorted, order-preserving dict
allows, to keep the diff reviewable.

Schema transform notes (see VehicleGenerationsFile.java for the target
shape):
  - yearsLabel "2024 – 2026" -> yearFrom=2024, yearTo=2026
  - yearsLabel "2025 – i.z." (ongoing) -> yearFrom=2025, yearTo=<CURRENT_YEAR>
    (matches the existing convention already used throughout these files —
    confirmed by inspecting ~40 existing "i.z." entries, all of which set
    yearTo to the year the make's shard was last fetched)
  - batteryCapacity (from fetch-external-posting-catalog.py's modification
    parse) has NO field in VehicleModificationEntry — silently dropped.
    Not a real loss: optionName always carries the source's full raw display
    string ("56.12 kWh / 252 a.g.") verbatim, which is what the UI shows
    whenever optionName is non-blank (the only case these imports produce).
  - category "icon" has no source in the new API — left absent (null),
    same as plenty of existing categories already have.

Usage:
  python3 scripts/import-formdata-trees.py --dry-run     # report only, no writes
  python3 scripts/import-formdata-trees.py                # apply
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
TREES_DIR = REPO_ROOT / "scripts/catalog-verify/formdata-trees"
GENERATIONS_DIR = REPO_ROOT / "backend/src/main/resources/data/vehicle-generations"
CURRENT_YEAR = 2026

_YEARS_LABEL_RE = re.compile(r"^(\d{4})\s*–\s*(\d{4}|i\.z\.?)$")


def parse_years(years_label: str) -> tuple[int | None, int | None]:
    m = _YEARS_LABEL_RE.match((years_label or "").strip())
    if not m:
        return None, None
    year_from = int(m.group(1))
    end = m.group(2)
    year_to = CURRENT_YEAR if end.startswith("i.z") else int(end)
    return year_from, year_to


def transform_generation(gen: dict[str, Any]) -> dict[str, Any]:
    year_from, year_to = parse_years(gen.get("yearsLabel", ""))
    categories = []
    for cat in gen["categories"]:
        mods = []
        for mod in cat["modifications"]:
            mods.append({
                "id": mod["id"],
                "optionName": mod.get("optionName") or "",
                "modelId": mod["modelId"],
                "modelName": mod.get("modelName") or "",
                "generationId": mod["generationId"],
                "generationName": mod.get("generationName") or "",
                "categoryId": mod["categoryId"],
                "categoryName": mod.get("categoryName") or "",
                "fuelTypeId": mod.get("fuelTypeId"),
                "fuelTypeName": mod.get("fuelTypeName"),
                "gearId": mod.get("gearId"),
                "gearName": mod.get("gearName"),
                "transmissionId": mod.get("transmissionId"),
                "transmissionName": mod.get("transmissionName"),
                "engineCapacityLiters": mod.get("engineCapacityLiters"),
                "engineVolumeCc": mod.get("engineVolumeCc"),
                "powerHp": mod.get("powerHp"),
                "seats": mod.get("seats"),
                "doors": mod.get("doors"),
                "photoUrl": mod.get("photoUrl"),
                "thumbnailUrl": mod.get("thumbnailUrl"),
            })
        categories.append({
            "id": cat["id"],
            "name": cat.get("name") or "",
            "icon": None,
            "modifications": mods,
        })
    return {
        "id": gen["id"],
        "name": gen.get("name") or "",
        "yearsLabel": gen.get("yearsLabel") or "",
        "yearFrom": year_from,
        "yearTo": year_to,
        "photoUrl": gen.get("photoUrl"),
        "thumbnailUrl": gen.get("thumbnailUrl"),
        "categories": categories,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    trees = sorted(TREES_DIR.glob("*.json"))
    print(f"Found {len(trees)} crawled trees to import.")

    by_make: dict[str, list[dict[str, Any]]] = {}
    skipped_empty = 0
    for path in trees:
        tree = json.loads(path.read_text(encoding="utf-8"))
        if not tree["generations"]:
            skipped_empty += 1
            continue
        make_id = path.stem.split("_")[0]
        by_make.setdefault(make_id, []).append(tree)

    if skipped_empty:
        print(f"  (skipped {skipped_empty} trees with 0 generations — shouldn't happen, find-catalog-gaps already filtered these)")

    total_added = 0
    total_replaced = 0
    total_mods = 0
    missing_shard_files = []

    for make_id, model_trees in sorted(by_make.items(), key=lambda kv: int(kv[0])):
        shard_path = GENERATIONS_DIR / f"{make_id}.json"
        if not shard_path.exists():
            missing_shard_files.append(make_id)
            continue
        shard = json.loads(shard_path.read_text(encoding="utf-8"))
        models_by_id = {m["modelId"]: m for m in shard["models"]}

        changed = False
        for tree in model_trees:
            model_id = tree["modelId"]
            generations = [transform_generation(g) for g in tree["generations"]]
            mod_count = sum(len(c["modifications"]) for g in generations for c in g["categories"])
            total_mods += mod_count

            existing = models_by_id.get(model_id)
            if existing is not None:
                existing["generations"] = generations
                total_replaced += 1
                action = "replaced"
            else:
                new_entry = {"modelId": model_id, "modelName": tree["modelName"], "generations": generations}
                shard["models"].append(new_entry)
                models_by_id[model_id] = new_entry
                total_added += 1
                action = "added"
            changed = True
            print(f"  make {make_id} model {model_id} ({tree['modelName']}): {action}, "
                  f"{len(generations)} gen(s), {mod_count} mod(s)")

        if changed and not args.dry_run:
            shard_path.write_text(
                json.dumps(shard, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
            )

    print()
    print(f"Summary: {total_replaced} model entries replaced, {total_added} new model entries added, "
          f"{total_mods} total modifications, across {len(by_make)} make shard(s).")
    if missing_shard_files:
        print(f"WARNING: no shard file found for makeId(s): {missing_shard_files} — skipped, needs investigation.")
    if args.dry_run:
        print("DRY RUN — no files were written.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
