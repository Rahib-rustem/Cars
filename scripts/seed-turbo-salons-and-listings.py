#!/usr/bin/env python3
"""
Seed turbo.az-style salons + badge test listings into local Avtoline (dev only).

Sources salon metadata from scripts/data/turbo-salons-seed.json
(collected from https://turbo.az/avtosalonlar for local QA).

Usage:
  export CARS_ADMIN_EMAIL=...
  export CARS_ADMIN_PASSWORD=...
  python3 scripts/seed-turbo-salons-and-listings.py

  # Only create/activate salons
  python3 scripts/seed-turbo-salons-and-listings.py --salons-only --limit 5

  # Only create badge listings (uses existing ACTIVE salons)
  python3 scripts/seed-turbo-salons-and-listings.py --listings-only
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

USER_AGENT = "CarsAzDevImporter/1.0 (+local salon seed)"
DEFAULT_API_BASE = "http://localhost:8080"
ROOT = Path(__file__).resolve().parents[1]
SEED_JSON = ROOT / "scripts" / "data" / "turbo-salons-seed.json"
DEFAULT_PASSWORD = "SalonSeed123!"

# Reuse existing media already in our bucket (no turbo image download needed)
PLACEHOLDER_LOGO = (
    "https://cars-media-dev.s3.eu-north-1.amazonaws.com/"
    "uploads/22/photos/1c6d9d0c-dd16-47be-ba40-cbff773c48cd.png"
)
PLACEHOLDER_COVER = (
    "https://cars-media-dev.s3.eu-north-1.amazonaws.com/"
    "uploads/22/photos/8dca0a1c-a05c-4044-ab3e-6a0c43d1c071.jpg"
)
PLACEHOLDER_PHOTOS = [
    "https://cars-media-dev.s3.eu-north-1.amazonaws.com/uploads/7/photos/d2c0fc37-0da1-481e-8070-f14329f13680.jpg",
    "https://cars-media-dev.s3.eu-north-1.amazonaws.com/uploads/7/photos/9efd1b1a-f80c-4518-98f2-cf4dfae5d1af.jpg",
    "https://cars-media-dev.s3.eu-north-1.amazonaws.com/uploads/7/photos/b1c13825-72b3-43c4-bb64-95ac7b1d13fc.jpg",
]


class ApiClient:
    def __init__(self, base_url: str, token: str | None = None) -> None:
        self.base_url = base_url.rstrip("/")
        self.token = token

    def _request(
        self,
        method: str,
        path: str,
        *,
        body: dict[str, Any] | None = None,
        auth: bool = True,
    ) -> tuple[int, Any]:
        url = f"{self.base_url}{path}"
        headers = {"User-Agent": USER_AGENT, "Accept": "application/json"}
        if auth and self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        data = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                raw = resp.read()
                return resp.status, json.loads(raw.decode("utf-8")) if raw else None
        except urllib.error.HTTPError as exc:
            payload = exc.read().decode("utf-8", errors="replace")[:800]
            raise RuntimeError(f"{method} {path} failed ({exc.code}): {payload}") from exc

    def login(self, email: str, password: str) -> None:
        _, data = self._request(
            "POST",
            "/api/auth/login",
            body={"email": email, "password": password},
            auth=False,
        )
        token = data.get("token")
        if not token:
            raise RuntimeError(f"Login failed: {data}")
        if data.get("role") != "ADMIN":
            raise RuntimeError(f"Need ADMIN account, got {data.get('role')}")
        self.token = token

    def list_dealers(self, size: int = 100) -> list[dict[str, Any]]:
        _, data = self._request("GET", f"/api/admin/dealers?page=0&size={size}")
        return list(data.get("content") or [])

    def create_dealer(self, body: dict[str, Any]) -> dict[str, Any]:
        _, data = self._request("POST", "/api/admin/dealers", body=body)
        return data

    def update_dealer(self, dealer_id: int, body: dict[str, Any]) -> dict[str, Any]:
        _, data = self._request("PUT", f"/api/admin/dealers/{dealer_id}", body=body)
        return data

    def create_car(self, body: dict[str, Any]) -> dict[str, Any]:
        _, data = self._request("POST", "/api/admin/cars", body=body)
        return data

    def approve_car(self, car_id: int) -> dict[str, Any]:
        _, data = self._request("PATCH", f"/api/admin/cars/{car_id}/approve")
        return data


def slugify(value: str) -> str:
    value = value.lower().strip()
    value = (
        value.replace("ə", "e")
        .replace("ı", "i")
        .replace("ö", "o")
        .replace("ü", "u")
        .replace("ş", "s")
        .replace("ç", "c")
        .replace("ğ", "g")
    )
    value = re.sub(r"[^a-z0-9]+", "-", value)
    return value.strip("-")[:60] or "salon"


def email_for(company: str, index: int) -> str:
    base = slugify(company).replace("-", "")[:20] or f"salon{index}"
    return f"seed.{base}.{index}@avtoline.az.local"


def phone_for(index: int) -> str:
    return f"+99450111{index:04d}"


def activate_salon_sql(dealer_id: int, company: str) -> None:
    """Force ACTIVE salon for badge/catalog testing (admin has no activate endpoint)."""
    slug = f"{slugify(company)}-{dealer_id}"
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
    cmd = [
        "psql",
        "-h",
        os.getenv("DB_HOST", "localhost"),
        "-U",
        os.getenv("DB_USERNAME", "postgres"),
        "-d",
        os.getenv("DB_NAME", "carsdb"),
        "-c",
        sql,
    ]
    env = os.environ.copy()
    env["PGPASSWORD"] = os.getenv("DB_PASSWORD", "postgres")
    result = subprocess.run(cmd, env=env, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"psql activate failed: {result.stderr or result.stdout}")


def load_seed(limit: int) -> list[dict[str, Any]]:
    if not SEED_JSON.exists():
        raise SystemExit(f"Missing seed file: {SEED_JSON}")
    data = json.loads(SEED_JSON.read_text(encoding="utf-8"))
    if not isinstance(data, list) or not data:
        raise SystemExit("Seed JSON must be a non-empty list")
    return data[:limit]


def find_existing(dealers: list[dict[str, Any]], company: str) -> dict[str, Any] | None:
    target = company.strip().lower()
    for d in dealers:
        if (d.get("companyName") or "").strip().lower() == target:
            return d
    return None


def seed_salons(api: ApiClient, salons: list[dict[str, Any]]) -> list[dict[str, Any]]:
    existing = api.list_dealers(200)
    created: list[dict[str, Any]] = []
    for i, salon in enumerate(salons, start=1):
        company = salon["companyName"]
        found = find_existing(existing, company)
        if found:
            print(f"  exists #{found['id']}: {company}")
            dealer_id = int(found["id"])
        else:
            body = {
                "firstName": "Salon",
                "lastName": "Seed",
                "email": email_for(company, i),
                "password": DEFAULT_PASSWORD,
                "phone": phone_for(i),
                "companyName": company,
                "city": salon.get("city") or "Bakı",
                "address": salon.get("address") or "Bakı",
            }
            created_dealer = api.create_dealer(body)
            dealer_id = int(created_dealer["id"])
            print(f"  created #{dealer_id}: {company}")
            time.sleep(0.2)

        api.update_dealer(
            dealer_id,
            {
                "description": salon.get("description") or f"{company} avtosalonu",
                "address": salon.get("address") or "Bakı",
                "city": salon.get("city") or "Bakı",
                "logoUrl": PLACEHOLDER_LOGO,
                "coverPhotoUrl": PLACEHOLDER_COVER,
                "coverPhotoUrls": [PLACEHOLDER_COVER],
                "salonPhone": phone_for(i),
                "offersFinancing": bool(salon.get("offersFinancing", True)),
                "offersTradeIn": bool(salon.get("offersTradeIn", False)),
                "offersWarranty": bool(salon.get("offersWarranty", False)),
                "offersTestDrive": bool(salon.get("offersTestDrive", False)),
                "enabled": True,
            },
        )
        activate_salon_sql(dealer_id, company)
        created.append({"id": dealer_id, "companyName": company})
        print(f"    activated ACTIVE salon")
    return created


def car_id_of(created: dict[str, Any]) -> int | None:
    if created.get("id") is not None:
        return int(created["id"])
    if created.get("carId") is not None:
        return int(created["carId"])
    car = created.get("car")
    if isinstance(car, dict) and car.get("id") is not None:
        return int(car["id"])
    return None


def seed_listings(api: ApiClient, salons: list[dict[str, Any]]) -> None:
    if len(salons) < 1:
        raise SystemExit("Need at least 1 ACTIVE salon for listings")

    salon_a = salons[0]
    salon_b = salons[1] if len(salons) > 1 else salons[0]

    specs: list[dict[str, Any]] = [
        # Salon A — 2 listings (Salon badge via ACTIVE dealer)
        {
            "label": f"salon:{salon_a['companyName']} #1",
            "dealerId": salon_a["id"],
            "make": "Toyota",
            "model": "Camry",
            "year": 2022,
            "price": 42500,
            "mileage": 28000,
            "color": "Ağ",
            "fuelType": "HYBRID",
            "transmission": "AUTOMATIC",
            "condition": "USED",
            "location": "Bakı",
            "description": "Test elanı — aktiv salon badge üçün.",
            "creditAvailable": True,
            "creditRate": 12.5,
            "barterPossible": False,
        },
        {
            "label": f"salon:{salon_a['companyName']} #2",
            "dealerId": salon_a["id"],
            "make": "Hyundai",
            "model": "Tucson",
            "year": 2023,
            "price": 38900,
            "mileage": 15000,
            "color": "Boz",
            "fuelType": "GASOLINE",
            "transmission": "AUTOMATIC",
            "condition": "USED",
            "location": "Bakı",
            "description": "Test elanı — salon badge + kredit.",
            "creditAvailable": True,
            "creditRate": 11.0,
            "barterPossible": True,
        },
        # Salon B — 1 listing
        {
            "label": f"salon:{salon_b['companyName']} #1",
            "dealerId": salon_b["id"],
            "make": "Kia",
            "model": "Sportage",
            "year": 2024,
            "price": 45500,
            "mileage": 8000,
            "color": "Qara",
            "fuelType": "GASOLINE",
            "transmission": "AUTOMATIC",
            "condition": "USED",
            "location": "Bakı",
            "description": "İkinci salondan test elanı.",
            "creditAvailable": False,
            "barterPossible": True,
        },
        # Max-badge private-style listing (no dealer) — all listing badges
        {
            "label": "max-badges private",
            "dealerId": None,
            "make": "BMW",
            "model": "X5",
            "year": 2021,
            "price": 68900,
            "mileage": 42000,
            "color": "Qara",
            "fuelType": "DIESEL",
            "transmission": "AUTOMATIC",
            "condition": "USED",
            "location": "Bakı",
            "description": "Max badge test: rəsmi, salon, VIN, sifariş, kredit, barter.",
            "isOfficial": True,
            "hasShowroom": True,
            "vinVerified": True,
            "availableByOrder": True,
            "creditAvailable": True,
            "creditRate": 14.9,
            "barterPossible": True,
        },
        # Max-badge on salon dealer
        {
            "label": f"max-badges salon:{salon_b['companyName']}",
            "dealerId": salon_b["id"],
            "make": "Mercedes",
            "model": "E 220",
            "year": 2020,
            "price": 57500,
            "mileage": 61000,
            "color": "Gümüşü",
            "fuelType": "DIESEL",
            "transmission": "AUTOMATIC",
            "condition": "USED",
            "location": "Bakı",
            "description": "Salon + max badge test elanı.",
            "isOfficial": True,
            "hasShowroom": True,
            "vinVerified": True,
            "availableByOrder": True,
            "creditAvailable": True,
            "creditRate": 13.5,
            "barterPossible": True,
        },
    ]

    for spec in specs:
        label = spec.pop("label")
        payload = {
            **spec,
            "country": "AZ",
            "imageUrls": PLACEHOLDER_PHOTOS,
        }
        # drop Nones
        payload = {k: v for k, v in payload.items() if v is not None}
        print(f"  creating {label}...")
        created = api.create_car(payload)
        cid = car_id_of(created)
        if cid is None:
            print(f"    failed to read car id: {created}")
            continue
        api.approve_car(cid)
        print(f"    approved car #{cid}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api-base", default=os.getenv("CARS_API_URL", DEFAULT_API_BASE))
    parser.add_argument("--email", default=os.getenv("CARS_ADMIN_EMAIL"))
    parser.add_argument("--password", default=os.getenv("CARS_ADMIN_PASSWORD"))
    parser.add_argument("--limit", type=int, default=5, help="How many salons to seed")
    parser.add_argument("--salons-only", action="store_true")
    parser.add_argument("--listings-only", action="store_true")
    args = parser.parse_args()

    if not args.email or not args.password:
        print("Set CARS_ADMIN_EMAIL / CARS_ADMIN_PASSWORD", file=sys.stderr)
        return 1

    api = ApiClient(args.api_base)
    print(f"Logging in as {args.email}...")
    api.login(args.email, args.password)

    salons: list[dict[str, Any]] = []
    if not args.listings_only:
        seed = load_seed(args.limit)
        print(f"\nSeeding {len(seed)} salons from {SEED_JSON.name}...")
        salons = seed_salons(api, seed)
    else:
        dealers = api.list_dealers(200)
        salons = [
            {"id": int(d["id"]), "companyName": d["companyName"]}
            for d in dealers
            if (d.get("salonStatus") == "ACTIVE") or d.get("verified")
        ]
        print(f"Using {len(salons)} existing ACTIVE/verified dealers")

    if not args.salons_only:
        if not salons:
            # fall back including BAIC
            dealers = api.list_dealers(200)
            salons = [{"id": int(d["id"]), "companyName": d["companyName"]} for d in dealers[:2]]
        print(f"\nCreating badge test listings on {len(salons)} salon(s)...")
        seed_listings(api, salons)

    print("\nDone.")
    print("  Salons: http://localhost:3000/dealers")
    print("  Cars:   http://localhost:3000/cars")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
