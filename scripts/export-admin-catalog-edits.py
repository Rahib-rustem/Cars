#!/usr/bin/env python3
"""
Write catalog changes made in the admin panel back into the versioned JSON catalog
(backend/src/main/resources/data/vehicle-catalog.json + vehicle-generations/<make>.json).

The JSON is the complete, versioned catalog and the DB is synced from it
(scripts/resync-catalog-db.py). Admin panel writes land only in the DB; without this export the
JSON would fall behind and a fresh environment would lose them.

What counts as an admin change (V104/V107):
  - edited:  updated_at later than source_synced_at (or created_at when never synced)
  - created: source id "a<dbId>" (the admin service assigns it) and never synced
  - deleted: a row in vehicle_catalog_deletions with exported_at NULL
Covered: makes, model groups, models, generations, modifications, body categories, reference
options (fuel/transmission/drive/colour/market/extra/seats).

After the JSON is written, the exported rows are marked (source_synced_at = updated_at,
deletions exported_at = now()) in one transaction, so the next run starts clean.

Usage:
  python3 scripts/export-admin-catalog-edits.py            # dry run → prints what would change
  python3 scripts/export-admin-catalog-edits.py --apply    # write JSON + mark rows exported
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import os
import sys
import tarfile
from datetime import datetime
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DATA = Path(os.getenv("CATALOG_DATA_DIR", str(ROOT / "backend/src/main/resources/data")))
SHARDS = DATA / "vehicle-generations"
CATALOG = DATA / "vehicle-catalog.json"
BACKUPS = Path.home() / "avtoline-backups"

_spec = importlib.util.spec_from_file_location("resync", ROOT / "scripts/resync-catalog-db.py")
resync = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(resync)
query, execute_file, q = resync.query, resync.execute_file, resync.q

OPTION_LISTS = {"FUEL_TYPE": "fuelTypes", "TRANSMISSION": "transmissions", "GEAR": "gears", "COLOR": "colors",
                "MARKET": "markets", "EXTRA": "extras", "SEAT_OPTION": "seats"}
DIRTY = ("(t.updated_at > COALESCE(t.source_synced_at, t.created_at) + interval '2 seconds' "
         "OR (t.legacy_source_id LIKE 'a%' AND t.source_synced_at IS NULL))")


def num(v: Any) -> Any:
    if v is None:
        return None
    try:
        f = float(v)
        return int(f) if f.is_integer() and "." not in str(v) else f
    except ValueError:
        return v


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()

    cols = {r["column_name"] for r in query(
        "select column_name from information_schema.columns where table_name='vehicle_makes'")}
    if "source_synced_at" not in cols:
        print("V107 not applied yet — start the backend once so Flyway runs it.", file=sys.stderr)
        return 2

    makes = query(f"select t.id, t.legacy_source_id, t.name, t.logo_url from vehicle_makes t where {DIRTY}")
    groups = query(f"select t.id, t.legacy_source_id, t.name, t.popular, t.sort_order, mk.legacy_source_id make_id "
                   f"from vehicle_model_groups t join vehicle_makes mk on mk.id = t.make_id where {DIRTY}")
    models = query(f"select t.id, t.legacy_source_id, t.name, t.popular, t.sort_order, mk.legacy_source_id make_id, "
                   f"mk.name make_name, g.legacy_source_id group_id from vehicle_models t "
                   f"join vehicle_makes mk on mk.id = t.make_id left join vehicle_model_groups g on g.id = t.model_group_id "
                   f"where {DIRTY}")
    gens = query(f"select t.id, t.legacy_source_id, t.public_id, t.name, t.years_label, t.year_from, t.year_to, "
                 f"t.photo_url, t.thumbnail_url, m.legacy_source_id model_id, m.name model_name, mk.legacy_source_id make_id "
                 f"from vehicle_generations t join vehicle_models m on m.id = t.model_id "
                 f"join vehicle_makes mk on mk.id = m.make_id where {DIRTY}")
    mods = query(f"select t.id, t.legacy_source_id, t.option_name, t.generation_name_snapshot, t.engine_capacity_liters, "
                 f"t.engine_volume_cc, t.power_hp, t.seats, t.doors, t.photo_url, t.thumbnail_url, "
                 f"c.legacy_source_id category_id, c.name category_name, c.icon_url category_icon, "
                 f"f.legacy_source_id fuel_id, f.name fuel_name, gr.legacy_source_id gear_id, gr.name gear_name, "
                 f"tr.legacy_source_id trans_id, tr.name trans_name, "
                 f"g.legacy_source_id gen_id, g.name gen_name, g.years_label gen_years, "
                 f"m.legacy_source_id model_id, m.name model_name, mk.legacy_source_id make_id "
                 f"from vehicle_modifications t join vehicle_generations g on g.id = t.generation_id "
                 f"join vehicle_models m on m.id = g.model_id join vehicle_makes mk on mk.id = m.make_id "
                 f"left join vehicle_categories c on c.id = t.category_id "
                 f"left join vehicle_reference_options f on f.id = t.fuel_type_option_id "
                 f"left join vehicle_reference_options gr on gr.id = t.gear_option_id "
                 f"left join vehicle_reference_options tr on tr.id = t.transmission_option_id where {DIRTY}")
    cats = query(f"select t.id, t.legacy_source_id, t.name from vehicle_categories t where {DIRTY}")
    opts = query(f"select t.id, t.legacy_source_id, t.option_type, t.name, t.hex, t.dependent_fields "
                 f"from vehicle_reference_options t where {DIRTY}")
    deletions = query("select * from vehicle_catalog_deletions where exported_at is null order by id")

    total = sum(map(len, (makes, groups, models, gens, mods, cats, opts, deletions)))
    print(f"admin changes: makes {len(makes)}, groups {len(groups)}, models {len(models)}, generations {len(gens)}, "
          f"modifications {len(mods)}, categories {len(cats)}, options {len(opts)}, deletions {len(deletions)}")
    if not total:
        print("nothing to export — the JSON already has every admin change")
        return 0

    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    shards: dict[str, dict[str, Any]] = {}
    removed_shards: list[str] = []
    log: list[str] = []

    def make_entry(make_id: str, name: str | None = None) -> dict[str, Any]:
        mk = next((m for m in catalog["makes"] if str(m["id"]) == make_id), None)
        if mk is None:
            mk = {"id": make_id, "name": name, "logoUrl": None, "adCount": 0, "models": [], "modelGroups": []}
            catalog["makes"].append(mk)
            log.append(f"+ marka {name} ({make_id})")
        return mk

    def shard(make_id: str, make_name: str | None = None) -> dict[str, Any]:
        if make_id not in shards:
            path = SHARDS / f"{make_id}.json"
            shards[make_id] = (json.loads(path.read_text(encoding="utf-8")) if path.exists() else
                               {"version": 1, "source": "cars-catalog", "makeId": make_id, "makeName": make_name,
                                "fetchedAt": datetime.now().isoformat(), "modelCount": 0, "models": []})
        return shards[make_id]

    def shard_model(make_id: str, model_id: str, model_name: str | None = None) -> dict[str, Any]:
        sh = shard(make_id)
        m = next((x for x in sh["models"] if str(x["modelId"]) == model_id), None)
        if m is None:
            m = {"modelId": model_id, "modelName": model_name, "generations": []}
            sh["models"].append(m)
        return m

    def find_gen(model: dict[str, Any], gen_id: str, name: str | None, years: str | None) -> dict[str, Any] | None:
        cands = [g for g in model["generations"] if str(g["id"]) == gen_id]
        # same source id can belong to two generations (K2): narrow by name + years, then each
        for test in (lambda g: g.get("name") == name and g.get("yearsLabel") == years,
                     lambda g: g.get("name") == name, lambda g: g.get("yearsLabel") == years, lambda g: True):
            hit = [g for g in cands if test(g)]
            if len(hit) == 1:
                return hit[0]
        return None

    # ── makes / groups / models (vehicle-catalog.json + shard model names) ──
    for r in makes:
        mk = make_entry(r["legacy_source_id"], r["name"])
        mk["name"], mk["logoUrl"] = r["name"], r["logo_url"]
        log.append(f"~ marka {r['name']} ({r['legacy_source_id']})")
    for r in groups:
        mk = make_entry(r["make_id"])
        grp = next((g for g in mk.setdefault("modelGroups", []) if str(g.get("id")) == r["legacy_source_id"]), None)
        if grp is None:
            grp = {"id": r["legacy_source_id"], "models": []}
            mk["modelGroups"].append(grp)
        grp.update(name=r["name"], popular=r["popular"] == "t", sortOrder=int(r["sort_order"] or 0))
        log.append(f"~ qrup {mk['name']} / {r['name']}")
    for r in models:
        mk = make_entry(r["make_id"], r["make_name"])
        entry = next((m for m in mk.setdefault("models", []) if str(m["id"]) == r["legacy_source_id"]), None)
        if entry is None:
            mk["models"].append({"id": r["legacy_source_id"], "name": r["name"]})
        else:
            entry["name"] = r["name"]
        member = {"id": r["legacy_source_id"], "name": r["name"]}
        if r["popular"] == "t":
            member.update(popular=True, sortOrder=int(r["sort_order"] or 0))
        for g in mk.get("modelGroups") or []:
            g["models"] = [m for m in g.get("models") or [] if str(m["id"]) != r["legacy_source_id"]]
        target = next((g for g in mk.get("modelGroups") or [] if r["group_id"] and str(g.get("id")) == r["group_id"]), None)
        if target is None:
            target = next((g for g in mk.get("modelGroups") or [] if g.get("id") is None), None)
        if target is not None:
            target["models"].append(member)
        sm = shard_model(r["make_id"], r["legacy_source_id"], r["name"])
        sm["modelName"] = r["name"]
        log.append(f"~ model {r['make_name']} {r['name']} ({r['legacy_source_id']})")

    # ── generations ──
    for r in gens:
        model = shard_model(r["make_id"], r["model_id"], r["model_name"])
        g = find_gen(model, r["legacy_source_id"], r["name"], r["years_label"])
        if g is None:
            g = {"id": r["legacy_source_id"], "categories": []}
            model["generations"].append(g)
            log.append(f"+ nəsil {r['model_name']} {r['name']} ({r['years_label']})")
        else:
            log.append(f"~ nəsil {r['model_name']} {r['name']} ({r['years_label']})")
        g.update(name=r["name"], yearsLabel=r["years_label"], yearFrom=num(r["year_from"]), yearTo=num(r["year_to"]),
                 photoUrl=r["photo_url"], thumbnailUrl=r["thumbnail_url"])

    # ── modifications ──
    for r in mods:
        sh = shard(r["make_id"])
        for m in sh["models"]:  # take it out of wherever it is now (it may have moved)
            for g in m["generations"]:
                for c in g.get("categories") or []:
                    c["modifications"] = [x for x in c.get("modifications") or [] if str(x.get("id")) != r["legacy_source_id"]]
        model = shard_model(r["make_id"], r["model_id"], r["model_name"])
        g = find_gen(model, r["gen_id"], r["gen_name"], r["gen_years"])
        if g is None:
            g = {"id": r["gen_id"], "name": r["gen_name"], "yearsLabel": r["gen_years"], "categories": []}
            model["generations"].append(g)
        cat = next((c for c in g.setdefault("categories", []) if str(c.get("id")) == str(r["category_id"])), None)
        if cat is None:
            cat = {"id": r["category_id"], "name": r["category_name"], "icon": r["category_icon"], "modifications": []}
            g["categories"].append(cat)
        cat["modifications"].append({
            "id": r["legacy_source_id"], "optionName": r["option_name"] or "", "modelId": r["model_id"],
            "modelName": r["model_name"], "generationId": r["gen_id"],
            # the snapshot as stored (may be empty — the API then shows the generation's name);
            # filling it in here made the next resync "fix" the DB row (export → resync must be a no-op)
            "generationName": r["generation_name_snapshot"], "categoryId": r["category_id"],
            "categoryName": r["category_name"], "categoryIcon": r["category_icon"],
            "fuelTypeId": r["fuel_id"], "fuelTypeName": r["fuel_name"], "gearId": r["gear_id"], "gearName": r["gear_name"],
            "transmissionId": r["trans_id"], "transmissionName": r["trans_name"],
            "engineCapacityLiters": num(r["engine_capacity_liters"]), "engineVolumeCc": num(r["engine_volume_cc"]),
            "powerHp": num(r["power_hp"]), "seats": num(r["seats"]), "doors": num(r["doors"]),
            "photoUrl": r["photo_url"], "thumbnailUrl": r["thumbnail_url"],
        })
        log.append(f"~ modifikasiya {r['model_name']} {r['gen_name']}: {r['option_name'] or r['legacy_source_id']}")

    # ── body categories / reference options ──
    for r in cats:
        lst = catalog.setdefault("categories", [])
        e = next((c for c in lst if str(c["id"]) == r["legacy_source_id"]), None)
        if e is None:
            lst.append({"id": r["legacy_source_id"], "name": r["name"]})
        else:
            e["name"] = r["name"]
        log.append(f"~ ban növü {r['name']}")
    for r in opts:
        key = OPTION_LISTS.get(r["option_type"])
        if not key:
            continue
        lst = catalog.setdefault(key, [])
        e = next((c for c in lst if str(c["id"]) == r["legacy_source_id"]), None)
        if e is None:
            e = {"id": r["legacy_source_id"]}
            lst.append(e)
        e["name"] = r["name"]
        if r["option_type"] == "COLOR":
            e["hex"] = r["hex"]
        if r["option_type"] == "FUEL_TYPE" and r["dependent_fields"]:
            e["dependentFields"] = json.loads(r["dependent_fields"])
        log.append(f"~ seçim {r['option_type']} {r['name']}")

    # ── deletions ──
    for d in deletions:
        kind, lid = d["entity"], d["legacy_source_id"]
        if kind == "MAKE":
            catalog["makes"] = [m for m in catalog["makes"] if str(m["id"]) != lid]
            catalog["popularMakeIds"] = [x for x in catalog.get("popularMakeIds") or [] if str(x) != lid]
            shards.pop(lid, None)
            if (SHARDS / f"{lid}.json").exists():
                removed_shards.append(lid)
        elif kind == "MODEL_GROUP":
            mk = make_entry(d["make_legacy_id"])
            mk["modelGroups"] = [g for g in mk.get("modelGroups") or [] if str(g.get("id")) != lid]
        elif kind == "MODEL":
            mk = make_entry(d["make_legacy_id"])
            mk["models"] = [m for m in mk.get("models") or [] if str(m["id"]) != lid]
            for g in mk.get("modelGroups") or []:
                g["models"] = [m for m in g.get("models") or [] if str(m["id"]) != lid]
            sh = shard(d["make_legacy_id"])
            sh["models"] = [m for m in sh["models"] if str(m["modelId"]) != lid]
        elif kind == "GENERATION":
            model = shard_model(d["make_legacy_id"], d["model_legacy_id"])
            g = find_gen(model, lid, d["name"], d["years_label"])
            if g is not None:
                model["generations"].remove(g)
        elif kind == "MODIFICATION":
            model = shard_model(d["make_legacy_id"], d["model_legacy_id"])
            for g in model["generations"]:
                for c in g.get("categories") or []:
                    c["modifications"] = [x for x in c.get("modifications") or [] if str(x.get("id")) != lid]
        elif kind == "CATEGORY":
            catalog["categories"] = [c for c in catalog.get("categories") or [] if str(c["id"]) != lid]
        elif kind == "REFERENCE_OPTION" and OPTION_LISTS.get(d["option_type"] or ""):
            key = OPTION_LISTS[d["option_type"]]
            catalog[key] = [c for c in catalog.get(key) or [] if str(c["id"]) != lid]
        log.append(f"- {kind.lower()} {d['name']} ({lid})")

    for line in log:
        print("  " + line)
    if not args.apply:
        print("dry run — nothing written (use --apply)")
        return 0

    BACKUPS.mkdir(exist_ok=True)
    backup = BACKUPS / f"catalog-json-before-admin-export-{datetime.now():%Y%m%d-%H%M%S}.tar.gz"
    with tarfile.open(backup, "w:gz") as tar:
        tar.add(CATALOG, arcname=CATALOG.name)
        for mid in set(shards) | set(removed_shards):
            if (SHARDS / f"{mid}.json").exists():
                tar.add(SHARDS / f"{mid}.json", arcname=f"vehicle-generations/{mid}.json")
    CATALOG.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for mid, sh in shards.items():
        sh["modelCount"] = len(sh["models"])
        (SHARDS / f"{mid}.json").write_text(json.dumps(sh, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for mid in removed_shards:
        (SHARDS / f"{mid}.json").unlink()

    marks = []
    for table, rows in (("vehicle_makes", makes), ("vehicle_model_groups", groups), ("vehicle_models", models),
                        ("vehicle_generations", gens), ("vehicle_modifications", mods),
                        ("vehicle_categories", cats), ("vehicle_reference_options", opts)):
        if rows:
            ids = ", ".join(r["id"] for r in rows)
            marks.append(f"UPDATE {table} SET source_synced_at = updated_at WHERE id IN ({ids});")
    if deletions:
        marks.append("UPDATE vehicle_catalog_deletions SET exported_at = now() WHERE id IN ("
                     + ", ".join(d["id"] for d in deletions) + ");")
    execute_file("\n".join(marks) + "\n")
    print(f"exported {total} change(s) into the JSON; backup {backup}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
