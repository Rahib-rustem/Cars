#!/usr/bin/env python3
"""
Create DIFFERENT turbo.az-style salons (not BAIC) and import real turbo.az listings.

Usage:
  python3 scripts/seed-diff-salons-turbo-listings.py --html-dir /tmp/turbo-listings
  python3 scripts/seed-diff-salons-turbo-listings.py --urls URL1 URL2 ...
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import os
import re
import subprocess
import sys
import urllib.parse
import urllib.request
from decimal import Decimal
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
TURBO_IMPORT = ROOT / "scripts" / "import-turbo-az.py"


def load_turbo_module():
    spec = importlib.util.spec_from_file_location("import_turbo_az", TURBO_IMPORT)
    if spec is None or spec.loader is None:
        raise SystemExit(f"Cannot load {TURBO_IMPORT}")
    mod = importlib.util.module_from_spec(spec)
    sys.modules["import_turbo_az"] = mod
    spec.loader.exec_module(mod)
    return mod


turbo = load_turbo_module()

SALONS = [
    {
        "companyName": "Okean Avto",
        "city": "Bakı",
        "address": "Bakı ş., Xətai r., Babək pr., 21",
        "description": "Okean Avto — daxili kredit, barter və geniş seçim (turbo.az seed).",
        "phone": "+994501110001",
        "email": "seed.okean.avto@avtoline.az.local",
        "logoColor": "0D8ABC",
        "coverColor": "085a7a",
        "offersFinancing": True,
        "offersTradeIn": True,
        "offersWarranty": True,
    },
    {
        "companyName": "123 Avto",
        "city": "Bakı",
        "address": "Binəqədi-Novxanı şossesi",
        "description": "123 Avto — Novxanı bağlı avtosalon (turbo.az seed).",
        "phone": "+994501110002",
        "email": "seed.123.avto@avtoline.az.local",
        "logoColor": "C2410C",
        "coverColor": "9A3412",
        "offersFinancing": True,
        "offersTradeIn": True,
        "offersTestDrive": True,
    },
]


def avatar_url(name: str, bg: str, size: int = 256) -> str:
    q = urllib.parse.urlencode(
        {"name": name[:24], "background": bg, "color": "fff", "size": str(size), "bold": "true"}
    )
    return f"https://ui-avatars.com/api/?{q}"


def cover_url(bg: str) -> str:
    return f"https://singlecolorimage.com/get/{bg}/1200x500"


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


def ensure_salons(api: SeedApi) -> list[dict[str, Any]]:
    existing = {(d.get("companyName") or "").strip().lower(): d for d in api.list_dealers()}
    out: list[dict[str, Any]] = []
    for salon in SALONS:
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
            logo = api.import_url(avatar_url(salon["companyName"], salon["logoColor"]))
        except Exception as exc:  # noqa: BLE001
            print(f"    logo import failed ({exc}); using remote avatar URL")
            logo = avatar_url(salon["companyName"], salon["logoColor"])
        try:
            cover = api.import_url(cover_url(salon["coverColor"]))
        except Exception as exc:  # noqa: BLE001
            print(f"    cover import failed ({exc}); using color URL")
            cover = cover_url(salon["coverColor"])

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
        out.append({"id": dealer_id, "companyName": salon["companyName"]})
        print("    activated with unique logo/cover")
    return out


def load_html_snapshots(html_dir: Path) -> list[tuple[str, str]]:
    pairs: list[tuple[str, str]] = []
    for path in sorted(html_dir.glob("*.html")):
        html = path.read_text(encoding="utf-8", errors="replace")
        m = re.search(r'property="og:url" content="([^"]+)"', html, re.I)
        url = m.group(1) if m else f"https://turbo.az/autos/{path.stem}"
        pairs.append((url, html))
    return pairs


def car_id_of(created: dict[str, Any]) -> int | None:
    if created.get("id") is not None:
        return int(created["id"])
    if isinstance(created.get("car"), dict) and created["car"].get("id") is not None:
        return int(created["car"]["id"])
    return None


def import_listings(
    api: SeedApi,
    salons: list[dict[str, Any]],
    items: list[tuple[str, str]],
    *,
    delay: float,
    max_images: int,
    usd_to_azn: Decimal,
) -> None:
    if len(items) < 6:
        print(f"Warning: only {len(items)} listings; need 6 for full badge matrix", file=sys.stderr)
    if len(salons) < 2:
        raise SystemExit("Need 2 salons")

    assignments: list[dict[str, Any]] = [
        {"dealerId": salons[0]["id"], "creditAvailable": True, "creditRate": 12.0, "barterPossible": False},
        {"dealerId": salons[0]["id"], "creditAvailable": True, "creditRate": 11.5, "barterPossible": True},
        {"dealerId": salons[1]["id"], "creditAvailable": False, "barterPossible": True},
        {"dealerId": salons[1]["id"], "creditAvailable": True, "creditRate": 13.0, "barterPossible": True},
        {
            "dealerId": None,
            "isOfficial": True,
            "hasShowroom": True,
            "vinVerified": True,
            "availableByOrder": True,
            "creditAvailable": True,
            "creditRate": 14.9,
            "barterPossible": True,
        },
        {
            "dealerId": None,
            "isOfficial": True,
            "vinVerified": True,
            "availableByOrder": True,
            "creditAvailable": True,
            "creditRate": 10.0,
            "barterPossible": True,
        },
    ]

    for idx, ((url, html), flags) in enumerate(zip(items, assignments)):
        print(f"\n[{idx + 1}] {url}")
        try:
            listing = turbo.parse_listing(url, html, usd_to_azn, max_images)
        except ValueError as exc:
            print(f"  skip parse: {exc}")
            continue
        print(f"  {listing.make} {listing.model} {listing.year} — {listing.price_azn} AZN")
        try:
            photos = turbo.upload_images(api, listing, delay, listing.turbo_id)
            payload = turbo.listing_to_payload(listing, photos)
            payload.update({k: v for k, v in flags.items() if v is not None})
            created = api.create_car(payload)
            cid = car_id_of(created)
            if cid is None:
                print(f"  no id: {created}")
                continue
            api.approve_car(cid)
            print(f"  approved #{cid} dealer={flags.get('dealerId')}")
        except Exception as exc:  # noqa: BLE001
            print(f"  failed: {exc}", file=sys.stderr)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api-base", default=os.getenv("CARS_API_URL", "http://localhost:8080"))
    parser.add_argument("--email", default=os.getenv("CARS_ADMIN_EMAIL"))
    parser.add_argument("--password", default=os.getenv("CARS_ADMIN_PASSWORD"))
    parser.add_argument("--html-dir", type=Path)
    parser.add_argument("--urls", nargs="*", default=[])
    parser.add_argument("--delay", type=float, default=1.2)
    parser.add_argument("--max-images", type=int, default=5)
    parser.add_argument("--salons-only", action="store_true")
    args = parser.parse_args()

    if not args.email or not args.password:
        print("Set CARS_ADMIN_EMAIL / CARS_ADMIN_PASSWORD", file=sys.stderr)
        return 1

    # ApiClient._request returns (status, bytes) — SeedApi wrappers decode JSON
    api = SeedApi(args.api_base)
    print(f"Logging in as {args.email}...")
    api.login(args.email, args.password)

    print("\nEnsuring distinct salons (Okean Avto, 123 Avto) — not BAIC...")
    salons = ensure_salons(api)
    if args.salons_only:
        return 0

    items: list[tuple[str, str]] = []
    if args.html_dir:
        items = load_html_snapshots(args.html_dir)
        print(f"Loaded {len(items)} HTML snapshots from {args.html_dir}")
    elif args.urls:
        for url in args.urls[:6]:
            print(f"Fetching {url}...")
            try:
                html = turbo.fetch_html(url, args.delay)
                items.append((url, html))
            except Exception as exc:  # noqa: BLE001
                print(f"  fetch failed: {exc}")
    else:
        print("Provide --html-dir or --urls", file=sys.stderr)
        return 1

    import_listings(
        api,
        salons,
        items,
        delay=args.delay,
        max_images=args.max_images,
        usd_to_azn=turbo.DEFAULT_USD_TO_AZN,
    )
    print("\nDone. http://localhost:3000/cars  |  http://localhost:3000/dealers")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
