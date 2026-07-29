#!/usr/bin/env python3
"""
Seed REAL external source salons (Berlin Avto, Eurocar) with real logos/covers
and their real listings with photos.

Usage:
  set -a && source .env.local && set +a
  python3 scripts/seed-real-salons.py
"""

from __future__ import annotations

import importlib.util
import json
import os
import re
import subprocess
import sys
from decimal import Decimal
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "scripts" / "data" / "real-turbo"
TURBO_IMPORT = ROOT / "scripts" / "import-external-listings.py"


def load_turbo_module():
    spec = importlib.util.spec_from_file_location("import_turbo_az", TURBO_IMPORT)
    if spec is None or spec.loader is None:
        raise SystemExit(f"Cannot load {TURBO_IMPORT}")
    mod = importlib.util.module_from_spec(spec)
    sys.modules["import_turbo_az"] = mod
    spec.loader.exec_module(mod)
    return mod


turbo = load_turbo_module()


def activate_salon_sql(dealer_id: int, company: str) -> None:
    base = (
        company.lower()
        .replace("ə", "e")
        .replace("ı", "i")
        .replace("ö", "o")
        .replace("ü", "u")
        .replace("ş", "s")
        .replace("ç", "c")
        .replace("ğ", "g")
    )
    slug = re.sub(r"[^a-z0-9]+", "-", base).strip("-")
    slug = f"{slug}-{dealer_id}"
    sql = f"""
    UPDATE dealers SET
      salon_status = 'ACTIVE',
      verified = true,
      profile_change_status = 'NONE',
      pending_profile = NULL,
      slug = COALESCE(NULLIF(slug, ''), '{slug}'),
      verified_at = COALESCE(verified_at, NOW())
    WHERE id = {int(dealer_id)};
    """
    env = os.environ.copy()
    env["PGPASSWORD"] = os.getenv("DB_PASSWORD", "postgres")
    result = subprocess.run(
        [
            "psql",
            "-h",
            os.getenv("DB_HOST", "localhost"),
            "-U",
            os.getenv("DB_USERNAME", "postgres"),
            "-d",
            os.getenv("DB_NAME", "carsdb"),
            "-c",
            sql,
        ],
        env=env,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        raise RuntimeError(result.stderr or result.stdout)


class SeedApi(turbo.ApiClient):
    def create_dealer(self, body: dict[str, Any]) -> dict[str, Any]:
        _, raw = self._request("POST", "/api/admin/dealers", body=body)
        return json.loads(raw.decode("utf-8"))

    def update_dealer(self, dealer_id: int, body: dict[str, Any]) -> dict[str, Any]:
        _, raw = self._request("PUT", f"/api/admin/dealers/{dealer_id}", body=body)
        return json.loads(raw.decode("utf-8"))

    def list_dealers(self) -> list[dict[str, Any]]:
        _, raw = self._request("GET", "/api/admin/dealers?page=0&size=100")
        data = json.loads(raw.decode("utf-8"))
        return list(data.get("content") or [])

    def import_url(self, url: str) -> str:
        _, raw = self._request("POST", "/api/media/import-url", body={"url": url})
        data = json.loads(raw.decode("utf-8"))
        public = data.get("publicUrl") or data.get("url")
        if not public:
            raise RuntimeError(f"import-url failed: {data}")
        return public


def scraped_to_html(data: dict[str, Any]) -> str:
    """Build minimal HTML that import-external source.parse_listing understands."""
    meta = data.get("meta") or {}
    props = data.get("props") or {}
    if isinstance(props, list):
        props = {p["n"]: p["v"] for p in props if "n" in p and "v" in p}
    title = meta.get("og:title") or data.get("title") or ""
    desc = data.get("desc") or meta.get("og:description") or ""
    safe_desc = desc[:500].replace('"', "'")
    price = data.get("price") or ""
    if "product-price" in price:
        m = re.search(r"([\d\s]+)\s*₼", price)
        price_html = f'<span class="product-price__i--bold">{m.group(0) if m else "0 ₼"}</span>'
    else:
        price_html = f'<span class="product-price__i--bold">{price}</span>'

    prop_html = "".join(
        f'<div class="product-properties__i">'
        f'<span class="product-properties__i-name">{n}</span>'
        f'<span class="product-properties__i-value">{v}</span></div>'
        for n, v in props.items()
    )
    images = data.get("images") or data.get("imgs") or []
    if meta.get("og:image") and meta["og:image"] not in images:
        images = [meta["og:image"]] + list(images)
    img_html = "".join(f'<img src="{u}">' for u in images[:8])
    og_url = meta.get("og:url") or data.get("url") or ""
    og_image = meta.get("og:image") or (images[0] if images else "")
    return f"""
<html><head>
<meta property="og:title" content="{title}">
<meta property="og:url" content="{og_url}">
<meta property="og:description" content="{safe_desc}">
<meta property="og:image" content="{og_image}">
</head><body>
{price_html}
{prop_html}
{img_html}
</body></html>
"""


def car_id_of(created: dict[str, Any]) -> int | None:
    if created.get("id") is not None:
        return int(created["id"])
    if isinstance(created.get("car"), dict) and created["car"].get("id") is not None:
        return int(created["car"]["id"])
    return None


def ensure_salon(api: SeedApi, salon: dict[str, Any]) -> dict[str, Any]:
    existing = {(d.get("companyName") or "").strip().lower(): d for d in api.list_dealers()}
    key = salon["companyName"].strip().lower()
    if key in existing:
        dealer_id = int(existing[key]["id"])
        print(f"  salon exists #{dealer_id}: {salon['companyName']}")
    else:
        created = api.create_dealer(
            {
                "firstName": "Salon",
                "lastName": "Seed",
                "email": salon["email"],
                "password": "SalonSeed123!",
                "phone": salon["phone"],
                "companyName": salon["companyName"],
                "city": salon["city"],
                "address": salon["address"],
            }
        )
        dealer_id = int(created["id"])
        print(f"  created salon #{dealer_id}: {salon['companyName']}")

    try:
        logo = api.import_url(salon["logoUrl"])
        print(f"    logo imported")
    except Exception as exc:  # noqa: BLE001
        print(f"    logo import failed ({exc}); using remote URL")
        logo = salon["logoUrl"]
    try:
        cover = api.import_url(salon["coverUrl"])
        print(f"    cover imported")
    except Exception as exc:  # noqa: BLE001
        print(f"    cover import failed ({exc}); using remote URL")
        cover = salon["coverUrl"]

    api.update_dealer(
        dealer_id,
        {
            "description": salon["description"],
            "address": salon["address"],
            "city": salon["city"],
            "logoUrl": logo,
            "coverPhotoUrl": cover,
            "coverPhotoUrls": [cover],
            "salonPhone": salon["phone"],
            "offersFinancing": salon.get("offersFinancing", False),
            "offersTradeIn": salon.get("offersTradeIn", False),
            "offersWarranty": salon.get("offersWarranty", False),
            "offersTestDrive": salon.get("offersTestDrive", False),
            "enabled": True,
        },
    )
    activate_salon_sql(dealer_id, salon["companyName"])
    print("    activated with real logo/cover")
    return {"id": dealer_id, "companyName": salon["companyName"], "listingFiles": salon["listingFiles"]}


def import_salon_listings(
    api: SeedApi,
    dealer_id: int,
    files: list[str],
    *,
    delay: float,
    max_images: int,
    badge_flags: list[dict[str, Any]],
) -> None:
    for idx, name in enumerate(files):
        path = DATA / name
        if not path.exists():
            print(f"  missing {path}")
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        url = data.get("url") or f"https://turbo.az/autos/{path.stem}"
        html = scraped_to_html(data)
        print(f"\n  [{idx + 1}] {url}")
        try:
            listing = turbo.parse_listing(url, html, turbo.DEFAULT_USD_TO_AZN, max_images)
        except ValueError as exc:
            print(f"    skip parse: {exc}")
            continue
        print(f"    {listing.make} {listing.model} {listing.year} — {listing.price_azn} AZN")
        flags = badge_flags[idx % len(badge_flags)]
        try:
            photos = turbo.upload_images(api, listing, delay, listing.source_id)
            payload = turbo.listing_to_payload(listing, photos)
            payload["dealerId"] = dealer_id
            payload.update(flags)
            created = api.create_car(payload)
            cid = car_id_of(created)
            if cid is None:
                print(f"    no id: {created}")
                continue
            api.approve_car(cid)
            print(f"    approved #{cid}")
        except Exception as exc:  # noqa: BLE001
            print(f"    failed: {exc}", file=sys.stderr)


def main() -> int:
    email = os.getenv("CARS_ADMIN_EMAIL")
    password = os.getenv("CARS_ADMIN_PASSWORD")
    api_base = os.getenv("CARS_API_URL", "http://localhost:8080")
    if not email or not password:
        print("Set CARS_ADMIN_EMAIL / CARS_ADMIN_PASSWORD", file=sys.stderr)
        return 1

    salons_path = DATA / "salons.json"
    if not salons_path.exists():
        print(f"Missing {salons_path}", file=sys.stderr)
        return 1
    payload = json.loads(salons_path.read_text(encoding="utf-8"))
    salons_cfg = payload["salons"]

    api = SeedApi(api_base)
    print(f"Logging in as {email}...")
    api.login(email, password)

    print("\nCreating real external source salons...")
    created_salons: list[dict[str, Any]] = []
    for salon in salons_cfg:
        created_salons.append(ensure_salon(api, salon))

    berlin_flags = [
        {"creditAvailable": True, "creditRate": 12.0, "barterPossible": True},
        {"creditAvailable": True, "creditRate": 11.5, "barterPossible": False},
        {
            "creditAvailable": True,
            "creditRate": 13.0,
            "barterPossible": True,
            "vinVerified": True,
            "availableByOrder": True,
        },
    ]
    euro_flags = [
        {"creditAvailable": False, "barterPossible": True},
        {
            "creditAvailable": True,
            "creditRate": 14.9,
            "barterPossible": True,
            "isOfficial": True,
            "vinVerified": True,
        },
        {
            "creditAvailable": True,
            "creditRate": 10.0,
            "barterPossible": True,
            "availableByOrder": True,
            "isOfficial": True,
        },
    ]

    print("\nImporting Berlin Avto listings...")
    import_salon_listings(
        api,
        created_salons[0]["id"],
        created_salons[0]["listingFiles"],
        delay=0.8,
        max_images=5,
        badge_flags=berlin_flags,
    )
    print("\nImporting Eurocar listings...")
    import_salon_listings(
        api,
        created_salons[1]["id"],
        created_salons[1]["listingFiles"],
        delay=0.8,
        max_images=5,
        badge_flags=euro_flags,
    )

    print("\nDone. http://localhost:3000/dealers  |  http://localhost:3000/cars")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
