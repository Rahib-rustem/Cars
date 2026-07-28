#!/usr/bin/env python3
"""
Export @cars/shared info content → classpath JSON, apply to CMS Postgres, revalidate Next.js.

Usage (from repo root):
  npm run content:sync

Requires: Docker Postgres (npm run db:up), optional REVALIDATE_SECRET in .env.local for cache bust.
"""
from __future__ import annotations

import base64
import hashlib
import json
import os
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path
from shutil import which

ROOT = Path(__file__).resolve().parents[1]
SEED_ROOT = ROOT / "backend" / "src" / "main" / "resources" / "content-seed"
VALID_PAGE_IDS = {
    "about",
    "contact",
    "faq",
    "terms",
    "privacy",
    "cookies",
    "safety",
    "posting-rules",
    "dealers-help",
    "law",
    "order-recommendations",
}

PAGE_PATHS = {
    "about": "/haqqimizda",
    "contact": "/elaqe",
    "faq": "/komek/tez-tez-verilen-suallar",
    "terms": "/sehifeler/istifade-shertleri",
    "privacy": "/sehifeler/mexfilik",
    "cookies": "/huquqi/kukiler",
    "safety": "/komek/alici-tehlukesizliyi",
    "posting-rules": "/sehifeler/qaydalar",
    "dealers-help": "/komek/avtosalonlar",
    "law": "/sehifeler/qanunlar",
    "order-recommendations": "/sehifeler/sifarish-meslehetleri",
}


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


def run_export() -> None:
    print("→ Exporting packages/shared → content-seed JSON…")
    subprocess.run(["npm", "run", "content:export-seed"], cwd=ROOT, check=True)


def compute_fingerprint() -> str:
    payloads: dict[str, bytes] = {}
    for locale in ("az", "en", "ru"):
        locale_dir = SEED_ROOT / locale
        if not locale_dir.is_dir():
            continue
        for path in sorted(locale_dir.glob("*.json")):
            page_id = path.stem
            if page_id not in VALID_PAGE_IDS:
                continue
            payloads[f"{locale}/{page_id}"] = path.read_bytes()
    digest = hashlib.sha256()
    for key, body in sorted(payloads.items()):
        digest.update(key.encode("utf-8"))
        digest.update(b"\0")
        digest.update(body)
        digest.update(b"\0")
    return digest.hexdigest()


def psql_exec(sql: str) -> None:
    last_error = ""
    attempts: list[list[str]] = []

    if which("docker"):
        attempts.append(
            [
                "docker",
                "exec",
                "-i",
                "cars-postgres",
                "psql",
                "-U",
                "postgres",
                "-d",
                "carsdb",
                "-v",
                "ON_ERROR_STOP=1",
                "-c",
                sql,
            ]
        )

    host = os.getenv("DB_HOST", "localhost")
    port = os.getenv("DB_PORT", "5433")
    user = os.getenv("DB_USERNAME", "postgres")
    password = os.getenv("DB_PASSWORD", "postgres")
    dbname = os.getenv("DB_NAME", "carsdb")
    if which("psql"):
        env = os.environ.copy()
        env["PGPASSWORD"] = password
        attempts.append(
            [
                "psql",
                "-h",
                host,
                "-p",
                port,
                "-U",
                user,
                "-d",
                dbname,
                "-v",
                "ON_ERROR_STOP=1",
                "-c",
                sql,
            ]
        )

    for cmd in attempts:
        env = os.environ.copy()
        if "psql" in cmd[0]:
            env["PGPASSWORD"] = os.getenv("DB_PASSWORD", "postgres")
        result = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, env=env)
        if result.returncode == 0:
            return
        last_error = result.stderr or result.stdout

    raise RuntimeError(
        "Could not apply CMS SQL — start Postgres (npm run db:up) or set DB_* in .env.local.\n"
        + (last_error or "")
    )


def sync_db() -> int:
    updated = 0
    for locale in ("az", "en", "ru"):
        locale_dir = SEED_ROOT / locale
        if not locale_dir.is_dir():
            continue
        for path in sorted(locale_dir.glob("*.json")):
            page_id = path.stem
            if page_id not in VALID_PAGE_IDS:
                continue
            raw = path.read_bytes()
            json.loads(raw.decode("utf-8"))
            payload_b64 = base64.b64encode(raw).decode("ascii")
            sql = f"""
INSERT INTO content_pages (page_id, locale, status, content_json, published_at, created_at, updated_at)
VALUES (
  '{page_id}',
  '{locale}',
  'PUBLISHED',
  convert_from(decode('{payload_b64}', 'base64'), 'UTF8')::jsonb,
  NOW(),
  NOW(),
  NOW()
)
ON CONFLICT (page_id, locale) DO UPDATE SET
  content_json = EXCLUDED.content_json,
  status = 'PUBLISHED',
  published_at = COALESCE(content_pages.published_at, NOW()),
  updated_at = NOW();
"""
            psql_exec(sql)
            updated += 1
            print(f"  ✓ {locale}/{page_id}")

    fingerprint = compute_fingerprint()
    psql_exec(
        f"""
INSERT INTO platform_settings (key, value, description)
VALUES (
  'content.seed.applied_hash',
  '{fingerprint}',
  'SHA-256 of classpath content-seed last applied to CMS'
)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  updated_at = NOW();
"""
    )
    return updated


def revalidate_frontend() -> None:
    secret = os.getenv("REVALIDATE_SECRET", "").strip()
    frontend = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
    if not secret:
        print("⚠ REVALIDATE_SECRET not set — skipping Next.js cache revalidate")
        return
    paths = sorted(set(PAGE_PATHS.values()))
    query = "&".join(f"path={urllib.request.quote(p)}" for p in paths)
    url = f"{frontend}/api/revalidate?{query}"
    req = urllib.request.Request(
        url,
        data=b"{}",
        headers={
            "Authorization": f"Bearer {secret}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body = resp.read().decode("utf-8", errors="replace")
            print(f"→ Revalidated Next.js ({len(paths)} paths): {body[:200]}")
    except urllib.error.URLError as err:
        print(f"⚠ Frontend revalidate failed ({err}) — hard-refresh the page in browser")


def main() -> int:
    load_dotenv_local()
    run_export()
    print("→ Syncing content-seed → Postgres CMS…")
    count = sync_db()
    print(f"Done — {count} page×locale rows updated in DB")
    revalidate_frontend()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
