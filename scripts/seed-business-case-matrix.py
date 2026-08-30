#!/usr/bin/env python3
"""
Local QA seed: one named dealer per business-flow case, each with several listings.

Creates (or updates) a stable set of dealers so every listing chip can be checked
on a live local stack:

  Rəsmi + fiziki salon   → stok (Rəsmi), sifarişlə (Sifarişlə), qrant-olmayan stok (Salon)
  Rəsmi + salon yox      → stok (Rəsmi), sifarişlə (Sifarişlə), qrant-olmayan stok (Salon)
  Adi salon              → stok (Salon), sifarişlə (Sifarişlə), ikinci stok (Salon)
  3 adi diler            → hər birində stok (Salon) + sifarişlə + ikinci stok

Uses local real-car photos from scripts/data/qa-real-photos/. Admin create publishes
immediately (no AI queue). Watermark *detection* is turned off for this QA batch only
so source photos with overlaid text can still attach; “not a car” is not disabled.

Usage:
  set -a && source .env.local && set +a
  python3 scripts/seed-business-case-matrix.py
"""

from __future__ import annotations

import importlib.util
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
PHOTO_DIR = ROOT / "scripts" / "data" / "qa-real-photos"
DEFAULT_API = os.getenv("CARS_API_URL", "http://localhost:8080")
SEED_PASSWORD = "QaMatrixSeed123!"

IMP = ROOT / "scripts" / "import-external-listings.py"
spec = importlib.util.spec_from_file_location("imp_ext", IMP)
imp = importlib.util.module_from_spec(spec)
sys.modules["imp_ext"] = imp
assert spec.loader is not None
spec.loader.exec_module(imp)


def log(*a: Any) -> None:
    print(*a, flush=True)


def load_dotenv_local() -> None:
    path = ROOT / ".env.local"
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        raw = line.strip()
        if not raw or raw.startswith("#") or "=" not in raw:
            continue
        key, value = raw.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def psql(sql: str) -> str:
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
            "-t",
            "-A",
            "-c",
            sql,
        ],
        env=env,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        raise RuntimeError(result.stderr or result.stdout)
    return result.stdout.strip()


def slugify(name: str, dealer_id: int) -> str:
    base = (
        name.lower()
        .replace("ə", "e")
        .replace("ı", "i")
        .replace("ö", "o")
        .replace("ü", "u")
        .replace("ş", "s")
        .replace("ç", "c")
        .replace("ğ", "g")
    )
    slug = re.sub(r"[^a-z0-9]+", "-", base).strip("-")
    return f"{slug}-{dealer_id}"


def photo_files(folder: str) -> list[Path]:
    directory = PHOTO_DIR / folder
    files = sorted(
        p for p in directory.iterdir() if p.suffix.lower() in {".jpg", ".jpeg", ".png"}
    )
    if not files:
        raise SystemExit(f"No photos in {directory}")
    return files


PHOTOS = {
    "camry": "10303294-toyota-camry",
    "bmw320": "10545336-bmw-320",
    "bmw535": "10530694-bmw-535",
    "fiesta": "10243871-ford-fiesta",
    "camaro": "9471345-chevrolet-camaro",
    "outlander": "10135944-mitsubishi-outlander",
    "changan": "changan-qiyuan-q07",
}

# Stable names — re-running the script updates these rows instead of creating duplicates.
DEALERS: list[dict[str, Any]] = [
    {
        "key": "official-salon",
        "companyName": "QA Matrix Rəsmi Salon",
        "firstName": "Elçin",
        "lastName": "Məmmədov",
        "email": "qa.matrix.official.salon@avtoline.az.local",
        "phone": "+994509901201",
        "city": "Bakı",
        "address": "Bakı ş., Nərimanov r., Heydər Əliyev pr., 115",
        "tagline": "Rəsmi Toyota, fiziki salon",
        "description": "Rəsmi Toyota təmsilçisi. Fiziki salon və stok satışı.",
        "operatesSalon": True,
        "officialMakes": ["Toyota"],
        "logo": PHOTO_DIR / "10303294-toyota-camry" / "0.jpg",
        "covers": [PHOTO_DIR / "berlin-cover.jpg", PHOTO_DIR / "nargiz-fill" / "cover-1.jpg"],
        "listings": [
            {
                "expect": "Rəsmi",
                "photos": "camry",
                "make": "Toyota",
                "model": "Camry",
                "year": 2024,
                "mileage": 12000,
                "price": 54800,
                "color": "Ağ",
                "fuelType": "HYBRID",
                "transmission": "AUTOMATIC",
                "condition": "USED",
                "availableByOrder": False,
            },
            {
                "expect": "Sifarişlə",
                "photos": "camry",
                "make": "Toyota",
                "model": "Camry",
                "year": 2026,
                "mileage": 0,
                "price": 57500,
                "color": "Qara",
                "fuelType": "HYBRID",
                "transmission": "AUTOMATIC",
                "condition": "NEW",
                "availableByOrder": True,
            },
            {
                "expect": "Salon",
                "photos": "bmw320",
                "make": "BMW",
                "model": "320",
                "year": 2009,
                "mileage": 214000,
                "price": 13900,
                "color": "Gümüşü",
                "fuelType": "GASOLINE",
                "transmission": "AUTOMATIC",
                "condition": "USED",
                "availableByOrder": False,
            },
        ],
    },
    {
        "key": "official-import",
        "companyName": "QA Matrix Rəsmi İdxal",
        "firstName": "Nigar",
        "lastName": "Quliyeva",
        "email": "qa.matrix.official.import@avtoline.az.local",
        "phone": "+994509901202",
        "city": "Bakı",
        "address": "Bakı ş., Xətai r., Babək pr., 21",
        "tagline": "Rəsmi BMW, fiziki salon yoxdur",
        "description": "Rəsmi BMW təmsilçisi. Fiziki salon yoxdur — stok və sifarişlə.",
        "operatesSalon": False,
        "officialMakes": ["BMW"],
        "logo": PHOTO_DIR / "10530694-bmw-535" / "0.jpg",
        "covers": [PHOTO_DIR / "nargiz-fill" / "cover-1.jpg"],
        "listings": [
            {
                "expect": "Rəsmi",
                "photos": "bmw535",
                "make": "BMW",
                "model": "535",
                "year": 2011,
                "mileage": 224000,
                "price": 19900,
                "color": "Qara",
                "fuelType": "GASOLINE",
                "transmission": "AUTOMATIC",
                "condition": "USED",
                "availableByOrder": False,
            },
            {
                "expect": "Sifarişlə",
                "photos": "bmw535",
                "make": "BMW",
                "model": "535",
                "year": 2013,
                "mileage": 0,
                "price": 28500,
                "color": "Ağ",
                "fuelType": "GASOLINE",
                "transmission": "AUTOMATIC",
                "condition": "USED",
                "availableByOrder": True,
            },
            {
                "expect": "Salon",
                "photos": "fiesta",
                "make": "Ford",
                "model": "Fiesta",
                "year": 2015,
                "mileage": 183000,
                "price": 11800,
                "color": "Qırmızı",
                "fuelType": "GASOLINE",
                "transmission": "MANUAL",
                "condition": "USED",
                "availableByOrder": False,
            },
        ],
    },
    {
        "key": "salon",
        "companyName": "QA Matrix Salon",
        "firstName": "Rəşad",
        "lastName": "Hüseynov",
        "email": "qa.matrix.salon@avtoline.az.local",
        "phone": "+994509901203",
        "city": "Bakı",
        "address": "Bakı ş., Binəqədi qəs., Heydər Əliyev küç., 38",
        "tagline": "Alqı-satqı, fiziki salon",
        "description": "Fiziki salon. Rəsmi təmsilçilik yoxdur.",
        "operatesSalon": True,
        "officialMakes": [],
        "logo": PHOTO_DIR / "9471345-chevrolet-camaro" / "0.jpg",
        "covers": [
            PHOTO_DIR / "nargiz-fill" / "cover-3.jpg",
            PHOTO_DIR / "nargiz-fill" / "cover-4.jpg",
        ],
        "listings": [
            {
                "expect": "Salon",
                "photos": "camaro",
                "make": "Chevrolet",
                "model": "Camaro",
                "year": 2017,
                "mileage": 60000,
                "price": 31960,
                "color": "Sarı",
                "fuelType": "GASOLINE",
                "transmission": "AUTOMATIC",
                "condition": "USED",
                "availableByOrder": False,
            },
            {
                "expect": "Sifarişlə",
                "photos": "outlander",
                "make": "Mitsubishi",
                "model": "Outlander",
                "year": 2026,
                "mileage": 0,
                "price": 67900,
                "color": "Ağ",
                "fuelType": "HYBRID",
                "transmission": "AUTOMATIC",
                "condition": "NEW",
                "availableByOrder": True,
            },
            {
                "expect": "Salon",
                "photos": "changan",
                "make": "Changan",
                "model": "Qiyuan Q07",
                "year": 2025,
                "mileage": 8000,
                "price": 42900,
                "color": "Boz",
                "fuelType": "HYBRID",
                "transmission": "AUTOMATIC",
                "condition": "USED",
                "availableByOrder": False,
            },
        ],
    },
    {
        "key": "adi-baku",
        "companyName": "QA Matrix Adi Bakı",
        "firstName": "Orxan",
        "lastName": "Əliyev",
        "email": "qa.matrix.adi.baku@avtoline.az.local",
        "phone": "+994509901204",
        "city": "Bakı",
        "address": "Bakı ş., Xətai r., Xocalı pr., 37",
        "tagline": "Xaricdən gətirilmə",
        "description": "Fiziki salon yoxdur. Stok və sifarişlə elanlar.",
        "operatesSalon": False,
        "officialMakes": [],
        "logo": PHOTO_DIR / "10243871-ford-fiesta" / "0.jpg",
        "covers": [PHOTO_DIR / "berlin-cover.jpg"],
        "listings": [
            {
                "expect": "Salon",
                "photos": "fiesta",
                "make": "Ford",
                "model": "Fiesta",
                "year": 2016,
                "mileage": 95000,
                "price": 12400,
                "color": "Göy",
                "fuelType": "GASOLINE",
                "transmission": "MANUAL",
                "condition": "USED",
                "availableByOrder": False,
            },
            {
                "expect": "Sifarişlə",
                "photos": "outlander",
                "make": "Mitsubishi",
                "model": "Outlander",
                "year": 2025,
                "mileage": 0,
                "price": 64900,
                "color": "Qara",
                "fuelType": "HYBRID",
                "transmission": "AUTOMATIC",
                "condition": "NEW",
                "availableByOrder": True,
            },
            {
                "expect": "Salon",
                "photos": "camry",
                "make": "Toyota",
                "model": "Camry",
                "year": 2022,
                "mileage": 45000,
                "price": 38900,
                "color": "Ağ",
                "fuelType": "HYBRID",
                "transmission": "AUTOMATIC",
                "condition": "USED",
                "availableByOrder": False,
            },
        ],
    },
    {
        "key": "adi-ganja",
        "companyName": "QA Matrix Adi Gəncə",
        "firstName": "Səbinə",
        "lastName": "İsmayılova",
        "email": "qa.matrix.adi.ganja@avtoline.az.local",
        "phone": "+994509901205",
        "city": "Gəncə",
        "address": "Gəncə ş., Atatürk pr., 14",
        "tagline": "Lizinq və alqı-satqı",
        "description": "Gəncə. Fiziki salon yoxdur.",
        "operatesSalon": False,
        "officialMakes": [],
        "logo": PHOTO_DIR / "10545336-bmw-320" / "0.jpg",
        "covers": [PHOTO_DIR / "nargiz-fill" / "cover-3.jpg"],
        "listings": [
            {
                "expect": "Salon",
                "photos": "bmw320",
                "make": "BMW",
                "model": "320",
                "year": 2010,
                "mileage": 190000,
                "price": 15200,
                "color": "Göy",
                "fuelType": "GASOLINE",
                "transmission": "AUTOMATIC",
                "condition": "USED",
                "availableByOrder": False,
            },
            {
                "expect": "Sifarişlə",
                "photos": "camry",
                "make": "Toyota",
                "model": "Camry",
                "year": 2023,
                "mileage": 0,
                "price": 49900,
                "color": "Boz",
                "fuelType": "HYBRID",
                "transmission": "AUTOMATIC",
                "condition": "NEW",
                "availableByOrder": True,
            },
            {
                "expect": "Salon",
                "photos": "camaro",
                "make": "Chevrolet",
                "model": "Camaro",
                "year": 2018,
                "mileage": 42000,
                "price": 33500,
                "color": "Qırmızı",
                "fuelType": "GASOLINE",
                "transmission": "AUTOMATIC",
                "condition": "USED",
                "availableByOrder": False,
            },
        ],
    },
    {
        "key": "adi-sumqayit",
        "companyName": "QA Matrix Adi Sumqayıt",
        "firstName": "Kamran",
        "lastName": "Rzayev",
        "email": "qa.matrix.adi.sumqayit@avtoline.az.local",
        "phone": "+994509901206",
        "city": "Sumqayıt",
        "address": "Sumqayıt ş., Sülh küç., 8",
        "tagline": "İkinci əl avtomobil",
        "description": "Sumqayıt. Fiziki salon yoxdur.",
        "operatesSalon": False,
        "officialMakes": [],
        "logo": PHOTO_DIR / "changan-qiyuan-q07" / "01.jpg",
        "covers": [PHOTO_DIR / "nargiz-fill" / "cover-4.jpg"],
        "listings": [
            {
                "expect": "Salon",
                "photos": "changan",
                "make": "Changan",
                "model": "Qiyuan Q07",
                "year": 2024,
                "mileage": 15000,
                "price": 39900,
                "color": "Ağ",
                "fuelType": "HYBRID",
                "transmission": "AUTOMATIC",
                "condition": "USED",
                "availableByOrder": False,
            },
            {
                "expect": "Sifarişlə",
                "photos": "fiesta",
                "make": "Ford",
                "model": "Fiesta",
                "year": 2014,
                "mileage": 0,
                "price": 10900,
                "color": "Ağ",
                "fuelType": "GASOLINE",
                "transmission": "MANUAL",
                "condition": "USED",
                "availableByOrder": True,
            },
            {
                "expect": "Salon",
                "photos": "bmw535",
                "make": "BMW",
                "model": "535",
                "year": 2012,
                "mileage": 200000,
                "price": 17500,
                "color": "Gümüşü",
                "fuelType": "GASOLINE",
                "transmission": "AUTOMATIC",
                "condition": "USED",
                "availableByOrder": False,
            },
        ],
    },
]


class SeedApi(imp.ApiClient):
    def create_dealer(self, body: dict[str, Any]) -> dict[str, Any]:
        _, raw = self._request("POST", "/api/admin/dealers", body=body)
        return json.loads(raw.decode("utf-8"))

    def update_dealer(self, dealer_id: int, body: dict[str, Any]) -> dict[str, Any]:
        _, raw = self._request("PUT", f"/api/admin/dealers/{dealer_id}", body=body)
        return json.loads(raw.decode("utf-8"))

    def list_dealers(self) -> list[dict[str, Any]]:
        _, raw = self._request("GET", "/api/admin/dealers?page=0&size=200")
        data = json.loads(raw.decode("utf-8"))
        return list(data.get("content") or [])

    def grant_official(self, dealer_id: int, make: str) -> None:
        _, raw = self._request(
            "POST",
            f"/api/admin/dealers/{dealer_id}/brand-authorizations",
            body={"make": make, "authorizationType": "OFFICIAL_REPRESENTATIVE"},
        )
        auth = json.loads(raw.decode("utf-8"))
        auth_id = auth.get("id")
        if auth_id is None:
            raise RuntimeError(f"grant create failed: {auth}")
        if auth.get("status") != "ACTIVE":
            self._request("PATCH", f"/api/admin/dealer-brand-authorizations/{auth_id}/approve")


def upload_local(api: SeedApi, path: Path, name_hint: str) -> str:
    content = path.read_bytes()
    content_type = "image/png" if path.suffix.lower() == ".png" else "image/jpeg"
    filename = f"qa-matrix-{name_hint}{path.suffix.lower() or '.jpg'}"
    presign = api.presign(filename, content_type, len(content))
    api.upload(presign["uploadUrl"], content, content_type)
    return api.confirm_upload(presign["publicUrl"])


def upload_listing_photos(api: SeedApi, folder_key: str, need: int, hint: str) -> list[str]:
    files = photo_files(PHOTOS[folder_key])
    urls: list[str] = []
    index = 0
    while len(urls) < need:
        path = files[index % len(files)]
        urls.append(upload_local(api, path, f"{hint}-{len(urls) + 1}"))
        index += 1
    return urls


def listing_exists(dealer_id: int, spec: dict[str, Any]) -> bool:
    by_order = "true" if spec["availableByOrder"] else "false"
    count = psql(
        f"""
        SELECT count(*) FROM cars
        WHERE dealer_id = {int(dealer_id)}
          AND lower(make) = lower('{spec["make"]}')
          AND lower(model) = lower('{spec["model"]}')
          AND year = {int(spec["year"])}
          AND available_by_order = {by_order}
          AND status IN ('ACTIVE', 'PENDING_REVIEW');
        """
    )
    return int(count or "0") > 0


def activate_dealer(dealer_id: int, spec: dict[str, Any]) -> None:
    slug = slugify(spec["companyName"], dealer_id)
    tagline = spec["tagline"].replace("'", "''")
    description = spec["description"].replace("'", "''")
    operates = "true" if spec["operatesSalon"] else "false"
    psql(
        f"""
        UPDATE dealers SET
          operates_salon = {operates},
          business_type = 'SHOWROOM',
          salon_status = 'ACTIVE',
          verified = true,
          profile_change_status = 'NONE',
          pending_profile = NULL,
          profile_reject_reason = NULL,
          tagline = '{tagline}',
          description = '{description}',
          whatsapp = '{spec["phone"]}',
          slug = COALESCE(NULLIF(slug, ''), '{slug}'),
          verified_at = COALESCE(verified_at, NOW())
        WHERE id = {int(dealer_id)};
        """
    )


def ensure_dealer(api: SeedApi, spec: dict[str, Any]) -> int:
    existing = {(d.get("companyName") or "").strip(): d for d in api.list_dealers()}
    row = existing.get(spec["companyName"])
    if row:
        dealer_id = int(row["id"])
        log(f"  exists #{dealer_id}: {spec['companyName']}")
    else:
        created = api.create_dealer(
            {
                "firstName": spec["firstName"],
                "lastName": spec["lastName"],
                "email": spec["email"],
                "password": SEED_PASSWORD,
                "phone": spec["phone"],
                "companyName": spec["companyName"],
                "city": spec["city"],
                "address": spec["address"],
            }
        )
        dealer_id = int(created["id"])
        log(f"  created #{dealer_id}: {spec['companyName']}")

    logo = upload_local(api, spec["logo"], f"{spec['key']}-logo")
    covers = [
        upload_local(api, path, f"{spec['key']}-cover-{i}")
        for i, path in enumerate(spec["covers"], start=1)
    ]
    api.update_dealer(
        dealer_id,
        {
            "description": spec["description"],
            "city": spec["city"],
            "address": spec["address"],
            "logoUrl": logo,
            "coverPhotoUrl": covers[0],
            "coverPhotoUrls": covers,
            "salonPhone": spec["phone"],
            "whatsapp": spec["phone"],
            "enabled": True,
        },
    )
    activate_dealer(dealer_id, spec)
    for make in spec["officialMakes"]:
        api.grant_official(dealer_id, make)
        log(f"    official grant: {make}")
    return dealer_id


def create_listing(api: SeedApi, dealer_id: int, spec: dict[str, Any], company: str, phone: str) -> int | None:
    if listing_exists(dealer_id, spec):
        log(f"    skip existing {spec['make']} {spec['model']} {spec['year']} [{spec['expect']}]")
        return None
    need = 7 if spec["availableByOrder"] else 5
    hint = f"{dealer_id}-{spec['make']}-{spec['year']}"
    photos = upload_listing_photos(api, spec["photos"], need, hint)
    payload = {
        "make": spec["make"],
        "model": spec["model"],
        "year": spec["year"],
        "price": spec["price"],
        "mileage": spec["mileage"],
        "color": spec["color"],
        "fuelType": spec["fuelType"],
        "transmission": spec["transmission"],
        "condition": spec["condition"],
        "location": "Bakı",
        "country": "AZ",
        "description": f"{company} — {spec['expect']} yoxlama elanı.",
        "imageUrls": photos,
        "contactName": company,
        "contactPhone": phone,
        "availableByOrder": spec["availableByOrder"],
        "dealerId": dealer_id,
        "hasHit": False,
        "painted": False,
        "forParts": False,
    }
    created = api.create_car(payload)
    car_id = created.get("id") or (created.get("car") or {}).get("id")
    if car_id is None:
        raise RuntimeError(f"create_car returned no id: {created}")
    flags = psql(
        f"SELECT is_official, has_showroom, available_by_order, status FROM cars WHERE id = {int(car_id)};"
    )
    log(f"    car #{car_id} {spec['make']} {spec['model']} {spec['year']} expect={spec['expect']} db={flags}")
    return int(car_id)


def disable_watermark_check() -> None:
    psql(
        """
        UPDATE ai_settings
        SET value = 'false'
        WHERE key = 'moderation_watermark_check_enabled';
        """
    )
    log("Watermark detection off for this local QA batch (not-a-car / NSFW still on).")


def print_matrix() -> None:
    rows = psql(
        """
        SELECT d.company_name
             || ' | salon=' || d.operates_salon
             || ' | ' || c.make || ' ' || c.model || ' ' || c.year
             || ' | official=' || c.is_official
             || ' showroom=' || c.has_showroom
             || ' order=' || c.available_by_order
             || ' | ' || c.status
        FROM cars c
        JOIN dealers d ON d.id = c.dealer_id
        WHERE d.company_name LIKE 'QA Matrix %'
        ORDER BY d.company_name, c.available_by_order DESC, c.make;
        """
    )
    log("\n=== QA Matrix (DB flags) ===")
    log(rows or "(empty)")


def main() -> int:
    load_dotenv_local()
    if not PHOTO_DIR.exists():
        raise SystemExit(f"Missing local photos: {PHOTO_DIR}")
    email = os.getenv("CARS_ADMIN_EMAIL")
    password = os.getenv("CARS_ADMIN_PASSWORD")
    if not email or not password:
        raise SystemExit("Set CARS_ADMIN_EMAIL / CARS_ADMIN_PASSWORD (source .env.local)")

    disable_watermark_check()
    api = SeedApi(DEFAULT_API)
    log(f"Logging in as {email}...")
    api.login(email, password)

    for spec in DEALERS:
        log(f"\n=== {spec['companyName']} ===")
        dealer_id = ensure_dealer(api, spec)
        for listing in spec["listings"]:
            create_listing(api, dealer_id, listing, spec["companyName"], spec["phone"])

    print_matrix()
    log("\nPublic: http://localhost:3000/avtosalonlar")
    log("Listings: http://localhost:3000/elanlar")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
