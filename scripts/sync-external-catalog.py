#!/usr/bin/env python3
"""
Diff (and optionally sync) the local vehicle catalog against external source.

Costs exactly ONE polite HTTP request — /api/v2/properties?property=make embeds
every make with its model groups and models, so the whole make+model comparison
needs no crawling and carries no block risk.

Usage (from repo root):
  npm run catalog:check          # diff only; exit 1 when drift is found (cron/CI friendly)
  npm run catalog:sync           # diff + refresh vehicle-catalog.json + insert new rows into DB

Sync updates two places:
  1. backend/src/main/resources/data/vehicle-catalog.json  (via fetch-external-catalog.py)
  2. Postgres vehicle_makes / vehicle_model_groups / vehicle_models — INSERTs only:
     rows the admin already edited are never touched, deletions on the external source side are
     never propagated (existing listings may reference them).

After a DB sync the running backend still serves its in-memory snapshot; refresh it
without a restart via POST /api/admin/vehicle-catalog/refresh-cache (admin panel
does this automatically on any catalog write).

Generations/modifications for brand-new models are NOT fetched here — they arrive
via the autocatalog pipeline (catalog-fetch-generations-pipeline.py) or manually
through the admin panel. New models remain picker-visible through their model group.

Requires for --sync: Docker Postgres (npm run db:up) or DB_* in .env.local.
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import urllib.request
from pathlib import Path
from shutil import which

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "backend" / "src" / "main" / "resources" / "data" / "vehicle-catalog.json"
PROPERTIES_URL = "https://turbo.az/api/v2/properties?property=make"
USER_AGENT = "CarsAzCatalogFetcher/1.0 (+local dev; respects external source ToS)"


def load_dotenv_local() -> None:
    env_path = ROOT / ".env.local"
    if not env_path.is_file():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def fetch_live() -> dict:
    req = urllib.request.Request(PROPERTIES_URL, headers={
        "User-Agent": USER_AGENT,
        "Accept": "application/json",
        "Referer": "https://turbo.az/autos",
    })
    with urllib.request.urlopen(req, timeout=120) as resp:
        return json.loads(resp.read().decode("utf-8"))


def local_models_of(make: dict) -> dict[str, str]:
    models = {m["id"]: m["name"] for m in make.get("models") or []}
    for g in make.get("modelGroups") or []:
        for m in g.get("models") or []:
            models[m["id"]] = m["name"]
    return models


def live_models_of(raw_make: dict) -> dict[str, str]:
    out: dict[str, str] = {}
    for raw_group in raw_make.get("models") or []:
        for model in raw_group.get("models") or []:
            if model.get("kind") == "cars":
                out[str(model["id"])] = model["name"]
    return out


def diff() -> tuple[bool, dict]:
    local = json.loads(CATALOG.read_text(encoding="utf-8"))
    local_makes = {m["id"]: m for m in local["makes"]}

    payload = fetch_live()
    live_makes: dict[str, dict] = {}
    for raw in payload.get("makes") or []:
        models = live_models_of(raw)
        if models:
            live_makes[str(raw["id"])] = {"name": raw["name"], "models": models}

    missing_makes = {mid: v for mid, v in live_makes.items() if mid not in local_makes}
    removed_makes = {mid: local_makes[mid]["name"] for mid in local_makes if mid not in live_makes}

    missing_models: dict[str, dict[str, str]] = {}
    removed_models: dict[str, dict[str, str]] = {}
    for mid in set(live_makes) & set(local_makes):
        lv, lc = live_makes[mid]["models"], local_models_of(local_makes[mid])
        m_missing = {k: v for k, v in lv.items() if k not in lc}
        m_removed = {k: v for k, v in lc.items() if k not in lv}
        if m_missing:
            missing_models[local_makes[mid]["name"]] = m_missing
        if m_removed:
            removed_models[local_makes[mid]["name"]] = m_removed

    n_missing = sum(len(v) for v in missing_models.values())
    n_removed = sum(len(v) for v in removed_models.values())
    n_live = sum(len(v["models"]) for v in live_makes.values())
    n_local = sum(len(local_models_of(m)) for m in local_makes.values())

    print(f"external source: {len(live_makes)} marka / {n_live} model  |  lokal: {len(local_makes)} marka / {n_local} model")
    print(f"  çatışmayan marka: {len(missing_makes)}, model: {n_missing}")
    for mid, v in list(missing_makes.items())[:20]:
        print(f"    + marka {mid}: {v['name']} ({len(v['models'])} model)")
    for make_name, models in list(missing_models.items())[:20]:
        items = ", ".join(f"{v}({k})" for k, v in list(models.items())[:8])
        print(f"    + {make_name}: {items}" + (" …" if len(models) > 8 else ""))
    print(f"  xarici mənbədən silinmiş (lokalda saxlanılır): marka {len(removed_makes)}, model {n_removed}")

    drift = bool(missing_makes or missing_models)
    return drift, {"missing_makes": missing_makes, "missing_models": missing_models}


def psql_exec(sql: str) -> None:
    last_error = ""
    attempts: list[list[str]] = []
    if which("docker"):
        attempts.append(["docker", "exec", "-i", "cars-postgres", "psql", "-U", "postgres",
                         "-d", "carsdb", "-v", "ON_ERROR_STOP=1", "-c", sql])
    if which("psql"):
        attempts.append(["psql", "-h", os.getenv("DB_HOST", "localhost"),
                         "-p", os.getenv("DB_PORT", "5433"),
                         "-U", os.getenv("DB_USERNAME", "postgres"),
                         "-d", os.getenv("DB_NAME", "carsdb"),
                         "-v", "ON_ERROR_STOP=1", "-c", sql])
    for cmd in attempts:
        env = os.environ.copy()
        env["PGPASSWORD"] = os.getenv("DB_PASSWORD", "postgres")
        result = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, env=env)
        if result.returncode == 0:
            return
        last_error = result.stderr or result.stdout
    raise RuntimeError("Postgres-ə yazmaq alınmadı — npm run db:up işlədin və ya .env.local-da DB_* verin.\n" + last_error)


def q(value: str | None) -> str:
    if value is None:
        return "NULL"
    return "'" + value.replace("'", "''") + "'"


def sync_db() -> None:
    """INSERT missing makes/groups/models from the freshly fetched JSON. Never updates or deletes."""
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    popular = set(catalog.get("popularMakeIds") or [])
    statements: list[str] = []
    for make in catalog["makes"]:
        statements.append(
            f"INSERT INTO vehicle_makes (legacy_source_id, name, logo_url, ad_count, popular)\n"
            f"VALUES ({q(make['id'])}, {q(make['name'])}, {q(make.get('logoUrl'))}, "
            f"{make.get('adCount') or 0}, {'TRUE' if make['id'] in popular else 'FALSE'})\n"
            f"ON CONFLICT (legacy_source_id) DO NOTHING;"
        )
        for group in make.get("modelGroups") or []:
            if not group.get("id"):
                continue
            statements.append(
                f"INSERT INTO vehicle_model_groups (legacy_source_id, make_id, name)\n"
                f"SELECT {q(group['id'])}, mk.id, {q(group.get('name') or group['id'])}\n"
                f"FROM vehicle_makes mk WHERE mk.legacy_source_id = {q(make['id'])}\n"
                f"ON CONFLICT (legacy_source_id) DO NOTHING;"
            )
        for model in local_models_iter(make):
            group_id = model.get("_groupId")
            group_join = (
                f"(SELECT id FROM vehicle_model_groups WHERE legacy_source_id = {q(group_id)})"
                if group_id else "NULL"
            )
            statements.append(
                f"INSERT INTO vehicle_models (legacy_source_id, make_id, model_group_id, name)\n"
                f"SELECT {q(model['id'])}, mk.id, {group_join}, {q(model['name'])}\n"
                f"FROM vehicle_makes mk WHERE mk.legacy_source_id = {q(make['id'])}\n"
                f"ON CONFLICT (legacy_source_id) DO NOTHING;"
            )
    # Batch into chunks so psql calls stay manageable
    chunk_size = 400
    for i in range(0, len(statements), chunk_size):
        psql_exec("\n".join(statements[i:i + chunk_size]))
    print(f"→ DB sync: {len(statements)} upsert ifadəsi tətbiq olundu (yalnız çatışmayanlar INSERT edilir)")


def sanitize_logos(previous: dict) -> None:
    """
    fetch-external-catalog.py brings back raw external-source logo URLs, but our logos
    are self-hosted (catalog/logos/… keys, see migrate-catalog-media.py). Restore the
    previous self-hosted URL for every existing make and blank out competitor URLs for
    brand-new makes — an external-source domain must never reach the JSON, DB or public API.
    New makes' logos are then fetched to our storage via: npm run catalog:migrate-media:logos
    """
    own_logos = {m["id"]: m.get("logoUrl") for m in previous.get("makes") or []
                 if m.get("logoUrl") and "azstatic" not in m["logoUrl"]}
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    restored = blanked = 0
    for make in catalog["makes"]:
        own = own_logos.get(make["id"])
        if own:
            if make.get("logoUrl") != own:
                restored += 1
            make["logoUrl"] = own
        elif "azstatic" in (make.get("logoUrl") or ""):
            make["logoUrl"] = None
            blanked += 1
    CATALOG.write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"→ Loqolar qorundu: {restored} öz-hosted bərpa olundu, {blanked} yeni marka loqosu "
          f"boşaldıldı (npm run catalog:migrate-media:logos ilə öz serverə köçürün)")


def local_models_iter(make: dict):
    for m in make.get("models") or []:
        yield {**m, "_groupId": None}
    for g in make.get("modelGroups") or []:
        for m in g.get("models") or []:
            yield {**m, "_groupId": g.get("id")}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sync", action="store_true",
                        help="drift tapılanda vehicle-catalog.json-u yenilə və yeniləri DB-yə yaz")
    args = parser.parse_args()

    load_dotenv_local()

    print("→ external source ilə müqayisə (1 sorğu)…")
    drift, _ = diff()

    if not drift:
        print("✓ Drift yoxdur — kataloq external source ilə sinxrondur")
        return 0

    if not args.sync:
        print("✗ Drift tapıldı — sinxronlaşdırmaq üçün: npm run catalog:sync")
        return 1

    print("→ vehicle-catalog.json yenilənir (fetch-external-catalog.py)…")
    previous = json.loads(CATALOG.read_text(encoding="utf-8"))
    subprocess.run([sys.executable, str(ROOT / "scripts" / "fetch-external-catalog.py")],
                   cwd=ROOT, check=True)
    sanitize_logos(previous)
    print("→ Yeni sətirlər Postgres-ə yazılır…")
    sync_db()
    print("✓ Sync bitdi. Keşi yeniləmək üçün backend-i restart edin və ya "
          "POST /api/admin/vehicle-catalog/refresh-cache çağırın.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
