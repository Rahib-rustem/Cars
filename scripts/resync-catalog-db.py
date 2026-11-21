#!/usr/bin/env python3
"""
K1 — bring the DB-backed vehicle catalog in line with the classpath JSON (models, generations,
modifications). The API reads the DB first, so a JSON fix is invisible on the site until this runs.

Before: VehicleCatalogBackfillRunner was INSERT-only and off by default — corrected years, renamed
generations, moved modifications, new fields never reached the DB (52 makes / 225 models differed).
After: one idempotent run that
  - inserts missing models, generations and modifications;
  - updates differing fields (names, years, photos, a modification's generation/body/fuel/
    transmission/drive/cc/hp/seats/doors) — the JSON is the source-verified truth; a value the JSON
    empties (a spec written as null, a jsonb list/map it no longer has) is emptied in the DB too;
  - deletes a generation/modification only the DB has when the JSON covers its model, it came from
    the source (not an admin-added "a…" row), nobody edited it in the admin catalog, no listing
    references it and — for a generation — no modification is left under it; other DB-only rows
    stay and are listed (before 2026-11-21 nothing was deleted, so a generation the source renamed
    or dropped stayed on the site next to its replacement). Full runs only, not with --make-id;
  - never overwrites a row hand-edited in the admin catalog (updated_at later than the last sync,
    tracked in source_synced_at, V104) — those are listed instead;
  - keeps only the first of two generations sharing an id in one model (K2, DB unique key) and
    lists the other;
  - runs in ONE transaction; the backend notices the changed tables and reloads its catalog cache
    within ~1 min (VehicleCatalogDbChangeWatcher), immediately when Redis relays the signal.

Since 2026-11-09 the backend runs these same rules itself on startup (VehicleCatalogStartupResync,
once per JSON version) — deploying the jar is enough; this script stays for dry-run reports and for
a DB whose backend is not redeployed.

Listings reference generations/modifications by their source ids (cars.generation_id /
modification_id are strings), so updating a row in place never breaks a listing.

Usage:
  python3 scripts/resync-catalog-db.py                 # dry run → docs/catalog-parity/RESYNC-PLAN.md
  python3 scripts/resync-catalog-db.py --apply         # write (one transaction) + cache refresh
  python3 scripts/resync-catalog-db.py --make-id 23    # one make
DB: docker container cars-postgres if present, else psql with DB_HOST/DB_PORT/DB_NAME/DB_USERNAME/DB_PASSWORD.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import os
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
# CATALOG_DATA_DIR / CATALOG_DB_NAME point a test run at a copy instead of the real catalog + DB.
DATA = Path(os.getenv("CATALOG_DATA_DIR", str(ROOT / "backend/src/main/resources/data")))
SHARDS = DATA / "vehicle-generations"
CATALOG = DATA / "vehicle-catalog.json"
PLAN = ROOT / "docs/catalog-parity/RESYNC-PLAN.md"

GEN_FIELDS = ["name", "years_label", "year_from", "year_to", "photo_url", "thumbnail_url"]
MOD_FIELDS = ["generation_id", "category_id", "option_name", "generation_name_snapshot", "fuel_type_option_id",
              "gear_option_id", "transmission_option_id", "engine_capacity_liters", "engine_volume_cc", "power_hp",
              "seats", "doors", "photo_url", "thumbnail_url"]
# Specs the JSON writes as an explicit null when the source gives none (an absent key is not a value).
NULLABLE_SPECS = {"engine_capacity_liters": "engineCapacityLiters", "engine_volume_cc": "engineVolumeCc",
                  "power_hp": "powerHp", "seats": "seats", "doors": "doors"}
JSONB_FIELDS = {"offered_years", "years_label_by_category", "name_by_category", "shared_modifications", "seats_options"}
ADMIN_ID_PREFIX = "a"  # VehicleCatalogAdminService.ADMIN_ID_PREFIX
FIELD_AZ = {"name": "ad", "years_label": "illər", "year_from": "ilk il", "year_to": "son il", "photo_url": "şəkil",
            "thumbnail_url": "kiçik şəkil", "generation_id": "nəsil", "category_id": "ban", "option_name": "variant adı",
            "generation_name_snapshot": "nəsil adı (mod)", "fuel_type_option_id": "yanacaq",
            "gear_option_id": "ötürücü", "transmission_option_id": "qutu", "engine_capacity_liters": "litr",
            "engine_volume_cc": "cc", "power_hp": "at gücü", "seats": "yer", "doors": "qapı",
            "offered_years": "formada göstərildiyi illər", "seats_options": "yer variantları",
            "years_label_by_category": "bana görə illər", "name_by_category": "bana görə ad",
            "shared_modifications": "bacı nəsillə ortaq modifikasiyalar"}


# ── DB access ────────────────────────────────────────────────────────────────────────────────
def psql_cmd() -> tuple[list[str], dict[str, str]]:
    env = os.environ.copy()
    if shutil.which("docker") and subprocess.run(["docker", "inspect", "cars-postgres"], capture_output=True).returncode == 0:
        return ["docker", "exec", "-i", "cars-postgres", "psql", "-U", "postgres", "-d", os.getenv("CATALOG_DB_NAME", "carsdb"),
                "-v", "ON_ERROR_STOP=1", "-X", "-q"], env
    env["PGPASSWORD"] = os.getenv("DB_PASSWORD", "postgres")
    return ["psql", "-h", os.getenv("DB_HOST", "localhost"), "-p", os.getenv("DB_PORT", "5433"),
            "-U", os.getenv("DB_USERNAME", "postgres"), "-d", os.getenv("DB_NAME", "carsdb"),
            "-v", "ON_ERROR_STOP=1", "-X", "-q"], env


def query(sql: str) -> list[dict[str, str | None]]:
    cmd, env = psql_cmd()
    res = subprocess.run(cmd + ["-c", f"COPY ({sql}) TO STDOUT WITH CSV HEADER"],
                         capture_output=True, text=True, env=env)
    if res.returncode != 0:
        raise RuntimeError(f"query failed: {res.stderr.strip()}\n{sql}")
    return [{k: (v if v != "" else None) for k, v in row.items()} for row in csv.DictReader(io.StringIO(res.stdout))]


def execute_file(sql: str) -> None:
    cmd, env = psql_cmd()
    res = subprocess.run(cmd + ["-1", "-f", "-"], input=sql, capture_output=True, text=True, env=env)
    if res.returncode != 0:
        raise RuntimeError(f"apply failed — transaction rolled back, nothing written:\n{res.stderr.strip()}")


def jsonb_text(v: list[Any] | dict[str, Any]) -> str:
    """The text Postgres prints for a jsonb array ("[7, 8]") or object (keys shortest first, then
    bytewise — jsonb's own order) — so DB and JSON values compare equal."""
    def order(x: Any) -> Any:  # nested too: shared_modifications is a list of objects (V121)
        if isinstance(x, dict):
            return {k: order(x[k]) for k in sorted(x, key=lambda k: (len(k.encode()), k.encode()))}
        if isinstance(x, list):
            return [order(i) for i in x]
        return x
    return json.dumps(order(v), ensure_ascii=False, separators=(", ", ": "))


def q(v: Any) -> str:
    if v is None:
        return "NULL"
    if isinstance(v, (list, dict)):
        return "'" + jsonb_text(v).replace("'", "''") + "'::jsonb"
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


def norm(v: Any) -> str | None:
    """Compare DB text with JSON values: numbers as canonical strings, '' as NULL."""
    if v is None or v == "":
        return None
    if isinstance(v, (list, dict)):
        return jsonb_text(v)
    if isinstance(v, float):
        return f"{v:g}"
    s = str(v)
    try:
        return f"{float(s):g}" if "." in s else s
    except ValueError:
        return s


# ── desired state from JSON ──────────────────────────────────────────────────────────────────
def load_json(p: Path) -> Any:
    return json.loads(p.read_text(encoding="utf-8"))


def clears(field: str, src: dict[str, Any]) -> bool:
    """The JSON empties this field: a spec it writes as null (the source gives none — Ford mod 75354's
    volume), or a jsonb list/map it no longer has (labels that moved to a split-off variant)."""
    if field in JSONB_FIELDS:
        return True
    key = NULLABLE_SPECS.get(field)
    return key is not None and key in src and src[key] is None


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--make-id", action="append", dest="make_ids")
    # Kept so old commands still run: since 2026-11-21 every jsonb field (offered_years among them)
    # follows the JSON even when the JSON has none — see clears().
    ap.add_argument("--clear", action="append", default=[], choices=["offered_years"],
                    help="no-op: the JSON's empty values are always written now")
    args = ap.parse_args()

    cols = {r["column_name"] for r in query(
        "select column_name from information_schema.columns where table_name='vehicle_generations'")}
    has_synced = "source_synced_at" in cols
    if not has_synced:
        if args.apply:
            print("DB has no source_synced_at column yet — start the backend once so Flyway applies V104.", file=sys.stderr)
            return 2
        print("note: V104 not applied yet — dry run treats every row as never synced (created_at is the baseline)")
    synced = "source_synced_at" if has_synced else "NULL AS source_synced_at"
    has_public = "public_id" in cols
    # V108 (source form parity): generation offered_years, modification seats_options
    if "offered_years" in cols:
        GEN_FIELDS.append("offered_years")
        MOD_FIELDS.append("seats_options")
        MOD_FIELDS.append("offered_years")
    elif args.apply:
        print("DB has no offered_years column yet — start the backend once so Flyway applies V108.", file=sys.stderr)
        return 2
    else:
        print("note: V108 not applied yet — offered years / seat options are not compared")
    # V111: a generation's years label per body, where the source's form shows another one
    if "years_label_by_category" in cols:
        GEN_FIELDS.append("years_label_by_category")
    elif args.apply:
        print("DB has no years_label_by_category column yet — start the backend once so Flyway applies V111.", file=sys.stderr)
        return 2
    # V112: a generation's name per body, where the source's form shows another one
    if "name_by_category" in cols:
        GEN_FIELDS.append("name_by_category")
    elif args.apply:
        print("DB has no name_by_category column yet — start the backend once so Flyway applies V112.", file=sys.stderr)
        return 2
    # V121: modifications of a sibling generation (same source id) the source also lists under this one
    if "shared_modifications" in cols:
        GEN_FIELDS.append("shared_modifications")
    elif args.apply:
        print("DB has no shared_modifications column yet — start the backend once so Flyway applies V121.", file=sys.stderr)
        return 2

    catalog = load_json(CATALOG)
    makes_db = {r["legacy_source_id"]: r for r in query("select id, legacy_source_id, name from vehicle_makes")}
    models_db = {r["legacy_source_id"]: r for r in query(
        "select id, legacy_source_id, make_id, name, created_at, updated_at, " + synced + " from vehicle_models")}
    gens_db_rows = query("select g.id, g.model_id, g.legacy_source_id, g.name, g.years_label, g.year_from, g.year_to, "
                         "g.photo_url, g.thumbnail_url, g.created_at, g.updated_at, " + synced + ", "
                         + ("g.offered_years, " if "offered_years" in GEN_FIELDS else "")
                         + ("g.years_label_by_category, " if "years_label_by_category" in GEN_FIELDS else "")
                         + ("g.name_by_category, " if "name_by_category" in GEN_FIELDS else "")
                         + ("g.shared_modifications, " if "shared_modifications" in GEN_FIELDS else "")
                         + ("g.public_id" if has_public else "NULL AS public_id") + " from vehicle_generations g")
    gens_db_by_key: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for r in sorted(gens_db_rows, key=lambda r: int(r["id"])):
        gens_db_by_key.setdefault((r["model_id"], r["legacy_source_id"]), []).append(r)
    matched_gen_ids: set[str] = set()
    only_db_rows: list[dict[str, Any]] = []
    mods_db = {r["legacy_source_id"]: r for r in query(
        "select id, legacy_source_id, " + ", ".join(MOD_FIELDS) + ", created_at, updated_at, " + synced + " from vehicle_modifications")}
    cats_db = {r["legacy_source_id"]: r["id"] for r in query("select id, legacy_source_id from vehicle_categories")}
    opts_db = {(r["option_type"], r["legacy_source_id"]): r["id"] for r in query(
        "select id, option_type, legacy_source_id from vehicle_reference_options")}
    gen_db_by_id = {r["id"]: r for r in gens_db_rows}

    # Admin deletions not yet exported to the JSON (V107): the JSON still has those rows, and
    # re-inserting them would silently undo the admin's delete.
    pending_deleted: set[tuple[str, ...]] = set()
    if query("select 1 as x from information_schema.tables where table_name='vehicle_catalog_deletions'"):
        for d in query("select entity, legacy_source_id, model_legacy_id, name, years_label "
                       "from vehicle_catalog_deletions where exported_at is null"):
            if d["entity"] == "MODEL":
                pending_deleted.add(("MODEL", d["legacy_source_id"]))
            elif d["entity"] == "GENERATION":
                pending_deleted.add(("GENERATION", d["model_legacy_id"], d["legacy_source_id"],
                                     d["name"] or "", d["years_label"] or ""))
            elif d["entity"] == "MODIFICATION":
                pending_deleted.add(("MODIFICATION", d["legacy_source_id"]))

    def edited(row: dict[str, Any]) -> bool:
        base = row.get("source_synced_at") or row.get("created_at")
        return bool(row.get("updated_at") and base and row["updated_at"][:19] > base[:19])

    sql: list[str] = []
    plan: dict[str, list[str]] = {}
    later: dict[str, list[str]] = {}
    counts = {k: 0 for k in ("model+", "model~", "gen+", "gen~", "mod+", "mod~", "gen-", "mod-", "edited", "k2",
                             "dupmod", "only_db_gen", "only_db_mod", "unresolved")}
    now = "now()"

    def note(make: str, line: str, bucket: dict[str, list[str]] = plan) -> None:
        bucket.setdefault(make, []).append(line)

    model_names = {mo["id"]: mo["name"] for mk in catalog["makes"] for mo in mk.get("models") or []}
    model_names.update({mo["id"]: mo["name"] for mk in catalog["makes"] for g in mk.get("modelGroups") or []
                        for mo in g.get("models") or []})
    seen_mods: dict[str, str] = {}
    # Models the JSON covers (only their DB-only rows may be deleted) and where each DB modification
    # ends up — a generation keeps every modification still under it.
    covered_model_ids: set[str] = set()
    mod_generation = {k: r["generation_id"] for k, r in mods_db.items()}

    for shard_path in sorted(SHARDS.glob("[0-9]*.json"), key=lambda p: int(p.stem)):
        make_id = shard_path.stem
        if args.make_ids and make_id not in args.make_ids:
            continue
        shard = load_json(shard_path)
        make_name = shard.get("makeName") or make_id
        make_row = makes_db.get(make_id)
        if not make_row:
            note(make_name, f"⚠️ marka DB-də yoxdur (id {make_id}) — keçildi", later)
            counts["unresolved"] += 1
            continue

        for m in shard.get("models") or []:
            mid = str(m["modelId"])
            name = model_names.get(mid) or m.get("modelName")
            if ("MODEL", mid) in pending_deleted:
                note(make_name, f"🗑 model {name}: adminkada silinib, ixrac gözləyir — əlavə edilmədi", later)
                continue
            mrow = models_db.get(mid)
            if mrow is None:
                sql.append(f"INSERT INTO vehicle_models (legacy_source_id, make_id, name, source_synced_at) "
                           f"VALUES ({q(mid)}, {make_row['id']}, {q(name)}, {now});")
                counts["model+"] += 1
                note(make_name, f"➕ model {name}")
                model_ref = f"(SELECT id FROM vehicle_models WHERE legacy_source_id = {q(mid)})"
            else:
                model_ref = mrow["id"]
                covered_model_ids.add(mrow["id"])
                if name and mrow["name"] != name:
                    if edited(mrow):
                        counts["edited"] += 1
                        note(make_name, f"✋ model {mrow['name']}: adminkada dəyişdirilib, '{name}' yazılmadı", later)
                    else:
                        sql.append(f"UPDATE vehicle_models SET name = {q(name)}, updated_at = {now}, source_synced_at = {now} "
                                   f"WHERE id = {mrow['id']};")
                        counts["model~"] += 1
                        note(make_name, f"✏️ model ad: '{mrow['name']}' → '{name}'")

            # K2: the source reuses one generation id for two generations of a model. Match JSON
            # generations to DB rows per source id: same name first, then the rest in order (a
            # rename); a JSON generation left over is inserted — with its own public_id when the
            # source id is already taken in this model ("32-2024", V105).
            plan_gens: list[tuple[dict[str, Any], dict[str, Any] | None, str | None]] = []
            by_gid: dict[str, list[dict[str, Any]]] = {}
            for g in m.get("generations") or []:
                if str(g.get("id") or ""):
                    by_gid.setdefault(str(g["id"]), []).append(g)
            for gid, jgens in by_gid.items():
                rows = list(gens_db_by_key.get((mrow["id"], gid), [])) if mrow else []
                if len(jgens) > 1:
                    counts["k2"] += 1
                pairs: dict[int, dict[str, Any]] = {}
                # name + years first (the source even repeats id AND name across years — V106),
                # then name alone, then whatever is left in order (a rename)
                for same in (lambda r, g: (r["name"] or "") == (g.get("name") or "")
                             and (r["years_label"] or "") == (g.get("yearsLabel") or ""),
                             lambda r, g: (r["name"] or "") == (g.get("name") or "")):
                    for i, g in enumerate(jgens):
                        if i in pairs:
                            continue
                        hit = next((r for r in rows if same(r, g)), None)
                        if hit:
                            pairs[i] = hit
                            rows.remove(hit)
                for i, g in enumerate(jgens):
                    if i not in pairs and rows:
                        pairs[i] = rows.pop(0)
                for r in rows:
                    only_db_rows.append(r)
                taken = {r.get("public_id") or r["legacy_source_id"] for r in gens_db_by_key.get((mrow["id"], gid), [])} if mrow else set()
                for i, g in enumerate(jgens):
                    if i in pairs:
                        plan_gens.append((g, pairs[i], None))
                        continue
                    if gid not in taken:
                        pub = None
                        taken.add(gid)
                    else:
                        pub = base = f"{gid}-{g.get('yearFrom') or 2}"
                        n = 2
                        while pub in taken:
                            pub, n = f"{base}-{n}", n + 1
                        taken.add(pub)
                    plan_gens.append((g, None, pub))

            for g, grow, pub in plan_gens:
                gid = str(g["id"])
                if grow is None and ("GENERATION", mid, gid, g.get("name") or "", g.get("yearsLabel") or "") in pending_deleted:
                    note(make_name, f"🗑 {name} {g.get('name')}: adminkada silinib, ixrac gözləyir — əlavə edilmədi", later)
                    continue
                want = {"name": g.get("name"), "years_label": g.get("yearsLabel"), "year_from": g.get("yearFrom"),
                        "year_to": g.get("yearTo"), "photo_url": g.get("photoUrl"), "thumbnail_url": g.get("thumbnailUrl"),
                        "offered_years": g.get("offeredYears") or None,
                        "years_label_by_category": g.get("yearsLabelByCategory") or None,
                        "name_by_category": g.get("nameByCategory") or None,
                        "shared_modifications": g.get("sharedModifications") or None}
                if grow is not None:
                    matched_gen_ids.add(grow["id"])
                if grow is None:
                    cols_sql = ["legacy_source_id", "model_id"] + GEN_FIELDS + (["public_id"] if has_public else [])
                    vals_sql = [q(gid), str(model_ref)] + [q(want[f]) for f in GEN_FIELDS] + ([q(pub)] if has_public else [])
                    if pub and not has_public:
                        counts["unresolved"] += 1
                        note(make_name, f"⚠️ {name}: '{g.get('name')}' ikinci id {gid} — V105 yoxdur, keçildi", later)
                        continue
                    sql.append(f"INSERT INTO vehicle_generations ({', '.join(cols_sql)}, source_synced_at) "
                               f"VALUES ({', '.join(vals_sql)}, {now});")
                    counts["gen+"] += 1
                    note(make_name, f"➕ {name}: nəsil {g.get('name')} ({g.get('yearsLabel')})"
                                    + (f" — öz id-si {pub} (mənbə id {gid} təkrarlanır, K2)" if pub else ""))
                    gen_ref = (f"(SELECT id FROM vehicle_generations WHERE legacy_source_id = {q(gid)} AND model_id = "
                               f"{model_ref} AND COALESCE(name, '') = {q(g.get('name') or '')} "
                               f"AND COALESCE(years_label, '') = {q(g.get('yearsLabel') or '')})")
                else:
                    gen_ref = grow["id"]
                    diff = [f for f in GEN_FIELDS
                            if norm(grow[f]) != norm(want[f]) and (want[f] is not None or clears(f, g))]
                    if diff:
                        if edited(grow):
                            counts["edited"] += 1
                            note(make_name, f"✋ {name} {grow['name']}: adminkada dəyişdirilib — {', '.join(FIELD_AZ[f] for f in diff)} yazılmadı", later)
                        else:
                            sets = ", ".join(f"{f} = {q(want[f])}" for f in diff)
                            sql.append(f"UPDATE vehicle_generations SET {sets}, updated_at = {now}, source_synced_at = {now} "
                                       f"WHERE id = {grow['id']};")
                            counts["gen~"] += 1
                            note(make_name, f"✏️ {name} {grow['name']}: " + "; ".join(
                                f"{FIELD_AZ[f]} '{grow[f]}' → '{want[f]}'" for f in diff if f not in ("photo_url", "thumbnail_url"))
                                 + (" (+şəkil)" if {"photo_url", "thumbnail_url"} & set(diff) else ""))

                for c in g.get("categories") or []:
                    for mod in c.get("modifications") or []:
                        mod_id = str(mod.get("id") or "")
                        if not mod_id:
                            continue
                        if ("MODIFICATION", mod_id) in pending_deleted:
                            seen_mods[mod_id] = "silinib"
                            continue
                        if mod_id in seen_mods:
                            counts["dupmod"] += 1
                            note(make_name, f"🔁 modifikasiya {mod_id} JSON-da iki yerdə ({seen_mods[mod_id]} və {name}) — birinci saxlanır", later)
                            continue
                        seen_mods[mod_id] = f"{name} {g.get('name')}"
                        cat = cats_db.get(str(mod.get("categoryId"))) if mod.get("categoryId") else None
                        fuel = opts_db.get(("FUEL_TYPE", str(mod.get("fuelTypeId")))) if mod.get("fuelTypeId") else None
                        gear = opts_db.get(("GEAR", str(mod.get("gearId")))) if mod.get("gearId") else None
                        trans = opts_db.get(("TRANSMISSION", str(mod.get("transmissionId")))) if mod.get("transmissionId") else None
                        missing_ref = [n for n, key, val in (("ban", "categoryId", cat), ("yanacaq", "fuelTypeId", fuel),
                                                             ("ötürücü", "gearId", gear), ("qutu", "transmissionId", trans))
                                       if mod.get(key) and val is None]
                        if missing_ref:
                            counts["unresolved"] += 1
                            note(make_name, f"⚠️ {name} mod {mod_id}: DB-də {', '.join(missing_ref)} seçimi yoxdur — keçildi", later)
                            continue
                        want_m = {"generation_id": None, "category_id": cat, "option_name": mod.get("optionName"),
                                  "generation_name_snapshot": mod.get("generationName"), "fuel_type_option_id": fuel,
                                  "gear_option_id": gear, "transmission_option_id": trans,
                                  "engine_capacity_liters": mod.get("engineCapacityLiters"),
                                  "engine_volume_cc": mod.get("engineVolumeCc"), "power_hp": mod.get("powerHp"),
                                  "seats": mod.get("seats"), "doors": mod.get("doors"),
                                  "photo_url": mod.get("photoUrl"), "thumbnail_url": mod.get("thumbnailUrl"),
                                  "seats_options": mod.get("seatsOptions") or None,
                                  "offered_years": mod.get("offeredYears") or None}
                        label = f"{mod.get('categoryName')}/{mod.get('fuelTypeName')}/{mod.get('engineVolumeCc')}cc/{mod.get('powerHp')}hp"
                        mrow_m = mods_db.get(mod_id)
                        if mrow_m is None:
                            vals = [q(mod_id), str(gen_ref)] + [q(want_m[f]) for f in MOD_FIELDS[1:]]
                            sql.append("INSERT INTO vehicle_modifications (legacy_source_id, " + ", ".join(MOD_FIELDS) +
                                       ", source_synced_at) VALUES (" + ", ".join(vals) + f", {now});")
                            counts["mod+"] += 1
                            note(make_name, f"➕ {name} {g.get('name')}: modifikasiya {label}")
                            continue
                        diff = [f for f in MOD_FIELDS[1:]
                                if (want_m[f] is not None or clears(f, mod)) and norm(mrow_m[f]) != norm(want_m[f])]
                        moved = str(gen_ref) != str(mrow_m["generation_id"])
                        if not diff and not moved:
                            continue
                        if edited(mrow_m):
                            counts["edited"] += 1
                            note(make_name, f"✋ {name} mod {mod_id}: adminkada dəyişdirilib, yazılmadı", later)
                            continue
                        sets = [f"{f} = {q(want_m[f])}" for f in diff]
                        if moved:
                            old = gen_db_by_id.get(str(mrow_m["generation_id"]) or "", {})
                            sets.append(f"generation_id = {gen_ref}")
                            mod_generation[mod_id] = str(gen_ref)
                        sql.append(f"UPDATE vehicle_modifications SET {', '.join(sets)}, updated_at = {now}, "
                                   f"source_synced_at = {now} WHERE id = {mrow_m['id']};")
                        counts["mod~"] += 1
                        what = [f"{FIELD_AZ[f]} '{mrow_m[f]}' → '{want_m[f]}'" for f in diff
                                if f not in ("photo_url", "thumbnail_url", "category_id", "fuel_type_option_id",
                                             "gear_option_id", "transmission_option_id")]
                        what += [FIELD_AZ[f] for f in diff if f in ("category_id", "fuel_type_option_id", "gear_option_id",
                                                                     "transmission_option_id")]
                        if moved:
                            what.append(f"nəsil '{old.get('name')}' → '{g.get('name')}'")
                        if {"photo_url", "thumbnail_url"} & set(diff):
                            what.append("şəkil")
                        note(make_name, f"✏️ {name} mod {mod_id} ({label}): " + "; ".join(what))

    # Rows only the DB has: the source no longer lists them (renamed, split or dropped). Modifications
    # first, so a generation emptied here can go too. A --make-id run sees only part of the JSON, so
    # it deletes nothing.
    if not args.make_ids:
        models_by_db_id = {r["id"]: r for r in models_db.values()}
        make_names = {r["id"]: r["name"] or "" for r in makes_db.values()}
        listed_mods = {r["modification_id"] for r in query(
            "select distinct modification_id from cars where modification_id is not null")}
        # a listing names its generation by API id (public_id, else source id) inside its make + model
        listed_gens = {r["k"] for r in query("select distinct lower(make) || '|' || lower(model) || '|' || generation_id "
                                             "as k from cars where generation_id is not null")}

        def keep_reason(row: dict[str, Any], model_id: str | None, listed: bool) -> str | None:
            """"" — the JSON does not cover its model (not worth a report line); a reason — it stays;
            None — it may be deleted."""
            if model_id not in covered_model_ids:
                return ""
            if (row["legacy_source_id"] or "").startswith(ADMIN_ID_PREFIX):
                return "adminkada əlavə edilib"
            if edited(row):
                return "adminkada dəyişdirilib"
            return "elanda istifadə olunur" if listed else None

        for mod_id, r in sorted(mods_db.items()):
            if mod_id in seen_mods:
                continue
            grow = gen_db_by_id.get(r["generation_id"]) or {}
            mrow = models_by_db_id.get(grow.get("model_id")) or {}
            make = make_names.get(mrow.get("make_id"), "?")
            keep = keep_reason(r, grow.get("model_id"), mod_id in listed_mods)
            what = (f"{mrow.get('name')} {grow.get('name')} mod {mod_id} "
                    f"({norm(r['engine_volume_cc'])}cc/{norm(r['power_hp'])}hp)")
            if keep is None:
                sql.append(f"DELETE FROM vehicle_modifications WHERE id = {r['id']};")
                mod_generation.pop(mod_id, None)
                counts["mod-"] += 1
                note(make, f"➖ {what}: mənbədə yoxdur — silindi")
            else:
                counts["only_db_mod"] += 1
                if keep:
                    note(make, f"⏸ {what}: mənbədə yoxdur, {keep} — saxlanıldı", later)
        gens_with_mods = set(mod_generation.values())
        for r in gens_db_rows:
            if r["id"] in matched_gen_ids:
                continue
            mrow = models_by_db_id.get(r["model_id"]) or {}
            make = make_names.get(mrow.get("make_id"), "?")
            api_id = r.get("public_id") or r["legacy_source_id"]
            keep = keep_reason(r, r["model_id"],
                               f"{make.lower()}|{(mrow.get('name') or '').lower()}|{api_id}" in listed_gens)
            if keep is None and r["id"] in gens_with_mods:
                keep = "altında modifikasiya qalıb"
            what = f"{mrow.get('name')}: nəsil {r['name']} ({r['years_label']})"
            if keep is None:
                sql.append(f"DELETE FROM vehicle_generations WHERE id = {r['id']};")
                counts["gen-"] += 1
                note(make, f"➖ {what}: mənbədə yoxdur — silindi")
            else:
                counts["only_db_gen"] += 1
                note(make if keep else "— yalnız DB-də olan nəsillər",
                     f"⏸ {what}" + (f": mənbədə yoxdur, {keep} — saxlanıldı" if keep else ""), later)

    head = [
        "# K1 — JSON → DB sinxron planı",
        "",
        f"_{'Tətbiq planı' if args.apply else 'Quru yoxlama, DB-yə heç nə yazılmayıb'} — {datetime.now():%Y-%m-%d %H:%M}, "
        f"`scripts/resync-catalog-db.py`._",
        "",
        f"**Əlavə:** {counts['model+']} model, {counts['gen+']} nəsil, {counts['mod+']} modifikasiya · "
        f"**Düzəliş:** {counts['model~']} model, {counts['gen~']} nəsil, {counts['mod~']} modifikasiya · "
        f"**Silindi:** {counts['gen-']} nəsil, {counts['mod-']} modifikasiya · "
        f"**Toxunulmadı:** adminkada dəyişdirilmiş {counts['edited']}, K2 {counts['k2']}, JSON-da təkrar mod {counts['dupmod']}, "
        f"həll olunmayan istinad {counts['unresolved']} · **Yalnız DB-də (saxlanıldı):** {counts['only_db_gen']} nəsil, "
        f"{counts['only_db_mod']} modifikasiya",
        "",
        "➕ əlavə · ✏️ düzəliş · ➖ mənbədə yoxdur, silindi · ✋ adminkada əl ilə dəyişdirilib, toxunulmur · 🔁 təkrar id · "
        "⏸ yalnız DB-də, saxlanıldı · ⚠️ keçildi",
        "",
    ]
    body: list[str] = []
    for make in sorted(set(plan) | set(later)):
        body += [f"## {make}", ""] + plan.get(make, []) + later.get(make, []) + [""]
    # The dated "applied" record is written only after the transaction committed — a rolled-back
    # run used to leave a RESYNC-APPLIED file claiming it was applied (2026-10-23).
    PLAN.write_text("\n".join(head + body) + "\n", encoding="utf-8")
    print(json.dumps(counts), "→", PLAN)

    if args.apply and sql:
        execute_file("\n".join(sql) + "\n")
        print(f"applied {len(sql)} statements in one transaction")
        applied = PLAN.with_name(f"RESYNC-APPLIED-{datetime.now():%Y-%m-%d-%H%M}.md")
        applied.write_text("\n".join(head + body).replace("Tətbiq planı", "TƏTBİQ OLUNDU", 1) + "\n",
                           encoding="utf-8")
        print("record →", applied)
        if shutil.which("docker") and subprocess.run(["docker", "inspect", "cars-redis"], capture_output=True).returncode == 0:
            r = subprocess.run(["docker", "exec", "cars-redis", "redis-cli", "PUBLISH", "vehicle-catalog-changed", "changed"],
                               capture_output=True, text=True)
            print(f"cache refresh signal sent to {r.stdout.strip() or 0} backend(s) via Redis")
        print("backends also reload by themselves within ~1 min (VehicleCatalogDbChangeWatcher)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
