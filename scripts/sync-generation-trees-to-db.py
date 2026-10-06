#!/usr/bin/env python3
"""
Pushes the models newly added to vehicle-generations/{makeId}.json (by
import-formdata-trees.py, from the real ad-posting catalog API — see
fetch-external-posting-catalog.py) into the DB-backed catalog tables:
vehicle_makes, vehicle_models, vehicle_categories, vehicle_reference_options,
vehicle_generations, vehicle_modifications.

Scope: ONLY the models this session actually added — found by diffing each
modified vehicle-generations/*.json shard against its committed (HEAD)
version, so this never touches the other ~5,400 models already in the
classpath JSON that happen to still be DB-empty too (that's a separate,
much larger backfill — not what this script is for).

INSERT-only everywhere (ON CONFLICT DO NOTHING), same philosophy as
sync-external-catalog.py: never updates or deletes a row an admin may have
already hand-edited.

Usage:
  python3 scripts/sync-generation-trees-to-db.py --dry-run   # print SQL, no DB writes
  python3 scripts/sync-generation-trees-to-db.py             # apply
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
GENERATIONS_DIR = ROOT / "backend/src/main/resources/data/vehicle-generations"
CATALOG_PATH = ROOT / "backend/src/main/resources/data/vehicle-catalog.json"

sys.path.insert(0, str(ROOT / "scripts"))
import importlib.util

_spec = importlib.util.spec_from_file_location("sync_external_catalog", ROOT / "scripts/sync-external-catalog.py")
_sync_module = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_sync_module)
psql_exec = _sync_module.psql_exec
q = _sync_module.q
load_dotenv_local = _sync_module.load_dotenv_local


def git_show(path: Path) -> dict[str, Any] | None:
    rel = path.relative_to(ROOT)
    result = subprocess.run(
        ["git", "show", f"HEAD:{rel}"], cwd=ROOT, capture_output=True, text=True
    )
    if result.returncode != 0:
        return None
    return json.loads(result.stdout)


def find_newly_added_models() -> list[tuple[str, dict[str, Any]]]:
    """(makeId, modelEntry) for every model present now but absent at HEAD,
    in any modified vehicle-generations/{makeId}.json shard."""
    result = subprocess.run(
        ["git", "diff", "--name-only", "HEAD", "--", str(GENERATIONS_DIR)],
        cwd=ROOT, capture_output=True, text=True,
    )
    changed_files = [
        ROOT / line for line in result.stdout.splitlines()
        if line.strip() and not line.endswith(".checkpoint.json")
    ]

    added: list[tuple[str, dict[str, Any]]] = []
    for path in changed_files:
        make_id = path.stem
        current = json.loads(path.read_text(encoding="utf-8"))
        previous = git_show(path)
        previous_ids = {m["modelId"] for m in previous["models"]} if previous else set()
        for model in current["models"]:
            if model["modelId"] not in previous_ids:
                added.append((make_id, model))
    return added


def load_catalog_index() -> tuple[dict[str, dict], dict[str, str]]:
    """makeId -> make dict (for name), modelId -> modelName, from vehicle-catalog.json."""
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    makes_by_id = {m["id"]: m for m in catalog["makes"]}
    model_names: dict[str, str] = {}
    for make in catalog["makes"]:
        for m in make.get("models") or []:
            model_names[m["id"]] = m["name"]
        for g in make.get("modelGroups") or []:
            for m in g.get("models") or []:
                model_names[m["id"]] = m["name"]
    return makes_by_id, model_names


def build_statements(added: list[tuple[str, dict[str, Any]]]) -> list[str]:
    makes_by_id, model_names = load_catalog_index()
    statements: list[str] = []

    seen_makes: set[str] = set()
    seen_categories: set[str] = set()
    seen_options: set[tuple[str, str]] = set()

    for make_id, model in added:
        if make_id not in seen_makes:
            seen_makes.add(make_id)
            make = makes_by_id.get(make_id)
            make_name = make["name"] if make else make_id
            statements.append(
                f"INSERT INTO vehicle_makes (legacy_source_id, name)\n"
                f"VALUES ({q(make_id)}, {q(make_name)})\n"
                f"ON CONFLICT (legacy_source_id) DO NOTHING;"
            )

        model_id = model["modelId"]
        model_name = model.get("modelName") or model_names.get(model_id) or model_id
        statements.append(
            f"INSERT INTO vehicle_models (legacy_source_id, make_id, name)\n"
            f"SELECT {q(model_id)}, mk.id, {q(model_name)}\n"
            f"FROM vehicle_makes mk WHERE mk.legacy_source_id = {q(make_id)}\n"
            f"ON CONFLICT (legacy_source_id) DO NOTHING;"
        )

        for gen in model.get("generations") or []:
            statements.append(
                f"INSERT INTO vehicle_generations "
                f"(legacy_source_id, model_id, name, years_label, year_from, year_to, photo_url, thumbnail_url)\n"
                f"SELECT {q(gen['id'])}, mo.id, {q(gen.get('name'))}, {q(gen.get('yearsLabel'))}, "
                f"{gen.get('yearFrom') if gen.get('yearFrom') is not None else 'NULL'}, "
                f"{gen.get('yearTo') if gen.get('yearTo') is not None else 'NULL'}, "
                f"{q(gen.get('photoUrl'))}, {q(gen.get('thumbnailUrl'))}\n"
                f"FROM vehicle_models mo WHERE mo.legacy_source_id = {q(model_id)}\n"
                f"ON CONFLICT (model_id, legacy_source_id) DO NOTHING;"
            )

            for cat in gen.get("categories") or []:
                cat_id = cat["id"]
                if cat_id not in seen_categories:
                    seen_categories.add(cat_id)
                    statements.append(
                        f"INSERT INTO vehicle_categories (legacy_source_id, name)\n"
                        f"VALUES ({q(cat_id)}, {q(cat.get('name'))})\n"
                        f"ON CONFLICT (legacy_source_id) DO NOTHING;"
                    )

                for mod in cat.get("modifications") or []:
                    for opt_type, opt_id, opt_name in (
                        ("FUEL_TYPE", mod.get("fuelTypeId"), mod.get("fuelTypeName")),
                        ("GEAR", mod.get("gearId"), mod.get("gearName")),
                        ("TRANSMISSION", mod.get("transmissionId"), mod.get("transmissionName")),
                    ):
                        if not opt_id:
                            continue
                        key = (opt_type, opt_id)
                        if key in seen_options:
                            continue
                        seen_options.add(key)
                        statements.append(
                            f"INSERT INTO vehicle_reference_options (legacy_source_id, option_type, name)\n"
                            f"VALUES ({q(opt_id)}, {q(opt_type)}, {q(opt_name)})\n"
                            f"ON CONFLICT (option_type, legacy_source_id) DO NOTHING;"
                        )

                    fuel_join = (
                        f"(SELECT id FROM vehicle_reference_options WHERE option_type = 'FUEL_TYPE' AND legacy_source_id = {q(mod.get('fuelTypeId'))})"
                        if mod.get("fuelTypeId") else "NULL"
                    )
                    gear_join = (
                        f"(SELECT id FROM vehicle_reference_options WHERE option_type = 'GEAR' AND legacy_source_id = {q(mod.get('gearId'))})"
                        if mod.get("gearId") else "NULL"
                    )
                    trans_join = (
                        f"(SELECT id FROM vehicle_reference_options WHERE option_type = 'TRANSMISSION' AND legacy_source_id = {q(mod.get('transmissionId'))})"
                        if mod.get("transmissionId") else "NULL"
                    )
                    statements.append(
                        f"INSERT INTO vehicle_modifications "
                        f"(legacy_source_id, generation_id, category_id, option_name, generation_name_snapshot, "
                        f"fuel_type_option_id, gear_option_id, transmission_option_id, "
                        f"engine_capacity_liters, engine_volume_cc, power_hp, seats, doors, photo_url, thumbnail_url)\n"
                        f"SELECT {q(mod['id'])}, ge.id, ca.id, {q(mod.get('optionName'))}, {q(mod.get('generationName'))},\n"
                        f"  {fuel_join}, {gear_join}, {trans_join},\n"
                        f"  {mod.get('engineCapacityLiters') if mod.get('engineCapacityLiters') is not None else 'NULL'}, "
                        f"{mod.get('engineVolumeCc') if mod.get('engineVolumeCc') is not None else 'NULL'}, "
                        f"{mod.get('powerHp') if mod.get('powerHp') is not None else 'NULL'}, "
                        f"{mod.get('seats') if mod.get('seats') is not None else 'NULL'}, "
                        f"{mod.get('doors') if mod.get('doors') is not None else 'NULL'}, "
                        f"{q(mod.get('photoUrl'))}, {q(mod.get('thumbnailUrl'))}\n"
                        f"FROM vehicle_generations ge\n"
                        f"JOIN vehicle_models mo2 ON mo2.id = ge.model_id AND mo2.legacy_source_id = {q(model_id)}\n"
                        f"JOIN vehicle_categories ca ON ca.legacy_source_id = {q(cat_id)}\n"
                        f"WHERE ge.legacy_source_id = {q(gen['id'])}\n"
                        f"ON CONFLICT DO NOTHING;"
                    )

    return statements


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    load_dotenv_local()

    added = find_newly_added_models()
    print(f"Found {len(added)} newly added models (diffed against HEAD) to sync into the DB.")

    statements = build_statements(added)
    print(f"Built {len(statements)} SQL statements.")

    if args.dry_run:
        print("\n--- sample (first 20) ---")
        for s in statements[:20]:
            print(s)
            print()
        print(f"... {len(statements) - 20} more" if len(statements) > 20 else "")
        print("DRY RUN — nothing written to the DB.")
        return 0

    chunk_size = 200
    for i in range(0, len(statements), chunk_size):
        psql_exec("\n".join(statements[i:i + chunk_size]))
        print(f"  applied {min(i + chunk_size, len(statements))}/{len(statements)}")

    print(f"✓ DB sync bitdi: {len(added)} model, {len(statements)} INSERT ifadəsi tətbiq olundu.")
    print("Keşi yeniləmək üçün backend-i restart edin və ya POST /api/admin/vehicle-catalog/refresh-cache çağırın.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
