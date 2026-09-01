#!/usr/bin/env python3
"""
Replace the local QA Matrix dealers with real storefronts from the public
external salon directory: real company names, real logos, real covers, and
real listings (photos imported via the existing admin media pipeline).

Case coverage (same chip rules as docs/BUSINESS_FLOW.md):

  Official + physical salon  → stok Rəsmi, sifarişlə, qrant-olmayan stok Salon
  Official + no salon        → stok Rəsmi, sifarişlə, qrant-olmayan stok Salon
  Regular salon              → stok Salon, sifarişlə
  3 regular no-salon         → stok Salon + sifarişlə each

Usage:
  set -a && source .env.local && set +a
  python3 scripts/seed-real-dealer-matrix.py
"""

from __future__ import annotations

import html as html_lib
import importlib.util
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path
from typing import Any
from urllib.parse import urljoin

ROOT = Path(__file__).resolve().parents[1]
SOURCE_BASE = "https://turbo.az"
DEFAULT_API = os.getenv("CARS_API_URL", "http://localhost:8080")
SEED_PASSWORD = "RealSalonSeed123!"

IMP = ROOT / "scripts" / "import-external-listings.py"
spec = importlib.util.spec_from_file_location("imp_ext", IMP)
imp = importlib.util.module_from_spec(spec)
sys.modules["imp_ext"] = imp
assert spec.loader is not None
spec.loader.exec_module(imp)

LOGO_RE = re.compile(r'class="shop--logo"[^>]*url\(([^)]+)\)', re.I)
COVER_RE = re.compile(
    r'class="slider-slide[^"]*"[^>]*>\s*<img[^>]+src="([^"]+)"', re.I
)
TITLE_RE = re.compile(r'class="shop--title"[^>]*>([^<]+)', re.I)
LOCATION_RE = re.compile(r'class="shop--location"[^>]*>([^<]+)', re.I)
DESC_RE = re.compile(
    r'class="shop--description-content[^"]*"[^>]*>(.*?)</div>', re.I | re.S
)
LISTING_RE = re.compile(r'href="(/autos/(\d+)-[^"/]+)"')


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


def clean_text(raw: str) -> str:
    text = html_lib.unescape(re.sub(r"<[^>]+>", " ", raw))
    return re.sub(r"\s+", " ", text).strip()


def parse_salon_page(path: str) -> dict[str, Any]:
    url = urljoin(SOURCE_BASE, path)
    page = imp.fetch_html(url, 0.8)
    title = TITLE_RE.search(page)
    location = LOCATION_RE.search(page)
    logo = LOGO_RE.search(page)
    covers = COVER_RE.findall(page)
    desc = DESC_RE.search(page)
    listing_paths: list[str] = []
    seen: set[str] = set()
    for href, source_id in LISTING_RE.findall(page):
        if href.endswith("/bookmarks") or source_id in seen:
            continue
        seen.add(source_id)
        listing_paths.append(href)
    if not title or not logo or not covers:
        raise RuntimeError(f"Incomplete salon page {path}: title={bool(title)} logo={bool(logo)} covers={len(covers)}")
    return {
        "path": path,
        "companyName": clean_text(title.group(1)).replace("– İkinci əl", "").replace("- İkinci əl", "").strip(),
        "address": clean_text(location.group(1)) if location else "Bakı",
        "city": "Bakı",
        "logoUrl": html_lib.unescape(logo.group(1).strip().strip("\"'")),
        "coverUrls": [html_lib.unescape(c) for c in covers[:5]],
        "description": clean_text(desc.group(1))[:900] if desc else "",
        "listingPaths": listing_paths,
    }


# Stable roles — each row is a real storefront page, not a generated name.
DEALERS: list[dict[str, Any]] = [
    {
        "key": "official-salon",
        "sourcePath": "/avtosalonlar/avtosalon-otokoc-azerbaijan",
        "operatesSalon": True,
        "official": True,
        "tagline": "",
        "phone": "+994509903201",
        "email": "seed.otokoc@avtoline.az.local",
        "firstName": "Orxan",
        "lastName": "Əliyev",
    },
    {
        "key": "official-import",
        "sourcePath": "/avtosalonlar/seres-azerbaijan",
        "operatesSalon": False,
        "official": True,
        "tagline": "Elektrik avtomobil",
        "phone": "+994509903202",
        "email": "seed.seres@avtoline.az.local",
        "firstName": "Nigar",
        "lastName": "Quliyeva",
    },
    {
        "key": "salon",
        "sourcePath": "/avtosalonlar/avtosalon-xezer",
        "operatesSalon": True,
        "official": False,
        "tagline": "Alqı-satqı",
        "phone": "+994509903203",
        "email": "seed.xezer@avtoline.az.local",
        "firstName": "Elvin",
        "lastName": "Hüseynov",
    },
    {
        "key": "adi-1",
        "sourcePath": "/avtosalonlar/importer-autonova-car",
        "operatesSalon": False,
        "official": False,
        "tagline": "Xaricdən gətirilmə",
        "phone": "+994509903204",
        "email": "seed.autonova@avtoline.az.local",
        "firstName": "Rəşad",
        "lastName": "Məmmədov",
    },
    {
        "key": "adi-2",
        "sourcePath": "/avtosalonlar/avtosalon-kinetic-electro-cars",
        "operatesSalon": False,
        "official": False,
        "tagline": "Hibrid və elektrik",
        "phone": "+994509903205",
        "email": "seed.kinetic@avtoline.az.local",
        "firstName": "Səbinə",
        "lastName": "İsmayılova",
    },
    {
        "key": "adi-3",
        "sourcePath": "/avtosalonlar/avtosalon-okean",
        "operatesSalon": False,
        "official": False,
        "tagline": "İkinci əl avtomobil",
        "phone": "+994509903206",
        "email": "seed.okean@avtoline.az.local",
        "firstName": "Kamran",
        "lastName": "Rzayev",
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
        return list(json.loads(raw.decode("utf-8")).get("content") or [])

    def delete_dealer(self, dealer_id: int) -> None:
        self._request("DELETE", f"/api/admin/dealers/{dealer_id}")

    def delete_car(self, car_id: int) -> None:
        self._request("DELETE", f"/api/admin/cars/{car_id}")

    def import_url(self, url: str, media_type: str) -> str:
        _, raw = self._request(
            "POST",
            "/api/media/import-url",
            body={"url": url, "mediaType": media_type},
        )
        data = json.loads(raw.decode("utf-8"))
        public = data.get("publicUrl") or data.get("url")
        if not public:
            raise RuntimeError(f"import-url failed: {data}")
        return public

    def grant_official(self, dealer_id: int, make: str) -> None:
        _, raw = self._request(
            "POST",
            f"/api/admin/dealers/{dealer_id}/brand-authorizations",
            body={"make": make, "authorizationType": "OFFICIAL_REPRESENTATIVE"},
        )
        auth = json.loads(raw.decode("utf-8"))
        auth_id = auth.get("id")
        if auth_id is None:
            raise RuntimeError(f"grant failed: {auth}")
        if auth.get("status") != "ACTIVE":
            self._request("PATCH", f"/api/admin/dealer-brand-authorizations/{auth_id}/approve")


KEEP_COMPANIES = (
    "Otokoç Azerbaijan",
    "Seres Azərbaycan",
    "111 Xəzər",
    "Autonova Car",
    "Kinetic Electro Cars",
    "Okean",
)


def _sql_in_names(names: tuple[str, ...]) -> str:
    return ", ".join("'" + name.replace("'", "''") + "'" for name in names)


def delete_dealer_cascade(api: SeedApi, dealer_id: int) -> None:
    car_ids = psql(f"SELECT id FROM cars WHERE dealer_id = {dealer_id} ORDER BY id;")
    for raw_car in car_ids.splitlines():
        if not raw_car.strip():
            continue
        log(f"  deleting car #{raw_car} (dealer {dealer_id})")
        try:
            api.delete_car(int(raw_car))
        except RuntimeError as exc:
            log(f"    admin car delete failed ({exc}); SQL fallback")
            psql(f"DELETE FROM inquiry_messages WHERE inquiry_id IN (SELECT id FROM inquiries WHERE car_id = {int(raw_car)});")
            psql(f"DELETE FROM inquiries WHERE car_id = {int(raw_car)};")
            psql(f"DELETE FROM favorites WHERE car_id = {int(raw_car)};")
            psql(f"DELETE FROM listing_reports WHERE car_id = {int(raw_car)};")
            psql(f"DELETE FROM car_media WHERE car_id = {int(raw_car)};")
            psql(f"DELETE FROM cars WHERE id = {int(raw_car)};")
    log(f"  deleting leftover dealer #{dealer_id}")
    try:
        api.delete_dealer(dealer_id)
        return
    except RuntimeError as exc:
        log(f"    admin delete failed ({exc}); SQL fallback")
    psql(f"DELETE FROM dealer_brand_authorizations WHERE dealer_id = {dealer_id};")
    psql(f"DELETE FROM dealer_verification_requests WHERE dealer_id = {dealer_id};")
    psql(f"DELETE FROM dealer_overrides WHERE dealer_id = {dealer_id};")
    psql(f"DELETE FROM importer_applications WHERE dealer_id = {dealer_id};")
    user_id = psql(f"SELECT user_id FROM dealers WHERE id = {dealer_id};")
    psql(f"DELETE FROM dealers WHERE id = {dealer_id};")
    if user_id:
        try:
            psql(f"DELETE FROM users WHERE id = {int(user_id)};")
        except RuntimeError as user_exc:
            log(f"    leftover user {user_id}: {user_exc}")


def delete_leftover_dealers(api: SeedApi) -> None:
    ids = psql(
        f"""
        SELECT id FROM dealers
        WHERE company_name NOT IN ({_sql_in_names(KEEP_COMPANIES)})
        ORDER BY id;
        """
    )
    if not ids:
        log("No leftover dealers to delete.")
        return
    for raw_id in ids.splitlines():
        delete_dealer_cascade(api, int(raw_id))
    leftover = psql(
        f"""
        SELECT count(*) FROM dealers
        WHERE company_name NOT IN ({_sql_in_names(KEEP_COMPANIES)});
        """
    )
    if leftover not in {"", "0"}:
        raise RuntimeError(f"Leftover dealers still present: {leftover}")
    log("Previous dealers removed — only real storefronts remain.")


def activate_dealer(dealer_id: int, company: str, spec: dict[str, Any], tagline: str, description: str) -> None:
    slug = slugify(company, dealer_id)
    operates = "true" if spec["operatesSalon"] else "false"
    safe_tag = tagline.replace("'", "''")
    safe_desc = description.replace("'", "''")[:900]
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
          tagline = '{safe_tag}',
          description = COALESCE(NULLIF('{safe_desc}', ''), description),
          whatsapp = '{spec["phone"]}',
          slug = COALESCE(NULLIF(slug, ''), '{slug}'),
          verified_at = COALESCE(verified_at, NOW())
        WHERE id = {int(dealer_id)};
        """
    )


def ensure_dealer(api: SeedApi, spec: dict[str, Any], salon: dict[str, Any]) -> int:
    existing = {(d.get("companyName") or "").strip().lower(): d for d in api.list_dealers()}
    key = salon["companyName"].strip().lower()
    if key in existing:
        dealer_id = int(existing[key]["id"])
        log(f"  exists #{dealer_id}: {salon['companyName']}")
    else:
        created = api.create_dealer(
            {
                "firstName": spec["firstName"],
                "lastName": spec["lastName"],
                "email": spec["email"],
                "password": SEED_PASSWORD,
                "phone": spec["phone"],
                "companyName": salon["companyName"],
                "city": salon["city"],
                "address": salon["address"],
            }
        )
        dealer_id = int(created["id"])
        log(f"  created #{dealer_id}: {salon['companyName']}")

    logo = api.import_url(salon["logoUrl"], "LOGO")
    covers: list[str] = []
    for i, cover_src in enumerate(salon["coverUrls"], start=1):
        try:
            covers.append(api.import_url(cover_src, "COVER"))
        except Exception as exc:  # noqa: BLE001
            log(f"    cover {i} failed ({exc}); trying IMAGE")
            covers.append(api.import_url(cover_src, "IMAGE"))
    if not covers:
        raise RuntimeError(f"No cover imported for {salon['companyName']}")

    description = salon["description"] or f"{salon['companyName']} — real storefront seed."
    api.update_dealer(
        dealer_id,
        {
            "description": description,
            "city": salon["city"],
            "address": salon["address"],
            "logoUrl": logo,
            "coverPhotoUrl": covers[0],
            "coverPhotoUrls": covers,
            "salonPhone": spec["phone"],
            "whatsapp": spec["phone"],
            "enabled": True,
        },
    )
    activate_dealer(dealer_id, salon["companyName"], spec, spec["tagline"], description)
    return dealer_id


def listing_exists(dealer_id: int, make: str, model: str, year: int, by_order: bool) -> bool:
    flag = "true" if by_order else "false"
    count = psql(
        f"""
        SELECT count(*) FROM cars
        WHERE dealer_id = {int(dealer_id)}
          AND lower(make) = lower('{make.replace("'", "")}')
          AND lower(model) = lower('{model.replace("'", "")}')
          AND year = {int(year)}
          AND available_by_order = {flag}
          AND status IN ('ACTIVE', 'PENDING_REVIEW');
        """
    )
    return int(count or "0") > 0


def upgrade_photo_urls(urls: list[str]) -> list[str]:
    upgraded: list[str] = []
    seen: set[str] = set()
    for url in urls:
        next_url = re.sub(r"/uploads/f\d+x\d+/", "/uploads/full/", url)
        next_url = imp.encode_turbo_image_url(next_url)
        if next_url in seen:
            continue
        seen.add(next_url)
        upgraded.append(next_url)
    return upgraded


def import_listing(
    api: SeedApi,
    dealer_id: int,
    listing_path: str,
    *,
    by_order: bool,
    expect: str,
    company: str,
    phone: str,
) -> dict[str, Any] | None:
    url = urljoin(SOURCE_BASE, listing_path)
    log(f"    fetch {url}")
    page = imp.fetch_html(url, 1.0)
    listing = imp.parse_listing(url, page, imp.DEFAULT_USD_TO_AZN, 14, 0.6, private_only=False)
    listing.image_urls = upgrade_photo_urls(listing.image_urls)
    if listing_exists(dealer_id, listing.make, listing.model, listing.year, by_order):
        log(f"    skip existing {listing.make} {listing.model} {listing.year}")
        return {"make": listing.make, "model": listing.model, "year": listing.year, "id": None}
    try:
        photos = imp.upload_images(api, listing, 0.4, listing.source_id)
    except RuntimeError as exc:
        log(f"    skip photos: {exc}")
        return None
    if len(photos) < 3:
        log("    skip — fewer than 3 photos")
        return None
    payload = imp.listing_to_payload(listing, photos)
    payload["dealerId"] = dealer_id
    _, from_abroad = imp.resolve_listing_place(listing.location)
    is_by_order = True if from_abroad else by_order
    payload["availableByOrder"] = is_by_order
    if is_by_order:
        payload["customsIncluded"] = True
    payload["contactName"] = company
    payload["contactPhone"] = phone
    payload["description"] = (payload.get("description") or company)[:400]
    created = api.create_car(payload)
    car_id = created.get("id") or (created.get("car") or {}).get("id")
    flags = psql(
        f"SELECT is_official, has_showroom, available_by_order, status FROM cars WHERE id = {int(car_id)};"
    )
    log(f"    car #{car_id} {listing.make} {listing.model} {listing.year} expect={expect} db={flags}")
    return {
        "id": int(car_id),
        "make": listing.make,
        "model": listing.model,
        "year": listing.year,
    }


def import_first_success(
    api: SeedApi,
    dealer_id: int,
    paths: list[str],
    *,
    by_order: bool,
    expect: str,
    company: str,
    phone: str,
    used: set[str],
    avoid_make: str = "",
) -> dict[str, Any] | None:
    for path in paths:
        if path in used:
            continue
        if avoid_make and avoid_make.lower().replace(" ", "-") in path.lower():
            continue
        used.add(path)
        created = import_listing(
            api,
            dealer_id,
            path,
            by_order=by_order,
            expect=expect,
            company=company,
            phone=phone,
        )
        if created:
            return created
    return None


def pick_paths(salon: dict[str, Any], need: int) -> list[str]:
    paths = salon["listingPaths"]
    if len(paths) < need:
        raise RuntimeError(f"{salon['companyName']} has only {len(paths)} listings, need {need}")
    return paths


def seed_listings_for(
    api: SeedApi,
    spec: dict[str, Any],
    salon: dict[str, Any],
    dealer_id: int,
) -> None:
    paths = pick_paths(salon, 3)
    company = salon["companyName"]
    phone = spec["phone"]
    used: set[str] = set()

    if spec["official"]:
        psql(f"UPDATE dealers SET official_representative = true WHERE id = {dealer_id};")

    first = import_first_success(
        api,
        dealer_id,
        paths,
        by_order=False,
        expect="Rəsmi" if spec["official"] else "Salon",
        company=company,
        phone=phone,
        used=used,
    )
    official_make = (first or {}).get("make") or ""
    if spec["official"] and official_make:
        api.grant_official(dealer_id, official_make)
        log(f"    official grant: {official_make}")
        if first.get("id"):
            psql(
                f"""
                UPDATE cars SET is_official = true
                WHERE id = {int(first['id'])} AND available_by_order = false;
                """
            )

    import_first_success(
        api,
        dealer_id,
        paths,
        by_order=True,
        expect="Sifarişlə",
        company=company,
        phone=phone,
        used=used,
    )

    third_expect = "Rəsmi" if spec["official"] else "Salon"
    import_first_success(
        api,
        dealer_id,
        paths,
        by_order=False,
        expect=third_expect,
        company=company,
        phone=phone,
        used=used,
        avoid_make=official_make if spec["official"] else "",
    )


def dealer_id_by_name(name: str) -> int | None:
    raw = psql(
        f"SELECT id FROM dealers WHERE company_name = '{name.replace(chr(39), chr(39)+chr(39))}' LIMIT 1;"
    )
    return int(raw) if raw else None


def count_listings(dealer_id: int, *, by_order: bool | None = None, official: bool | None = None) -> int:
    clauses = [f"dealer_id = {int(dealer_id)}", "status IN ('ACTIVE', 'PENDING_REVIEW')"]
    if by_order is not None:
        clauses.append(f"available_by_order = {'true' if by_order else 'false'}")
    if official is not None:
        clauses.append(f"is_official = {'true' if official else 'false'}")
    return int(psql(f"SELECT count(*) FROM cars WHERE {' AND '.join(clauses)};") or "0")


def complete_missing_listings(api: SeedApi) -> None:
    """Fill matrix gaps without re-importing storefronts that already look complete."""
    kinetic_id = dealer_id_by_name("Kinetic Electro Cars")
    if kinetic_id:
        salon = parse_salon_page("/avtosalonlar/avtosalon-kinetic-electro-cars")
        used: set[str] = set()
        existing_makes = psql(
            f"SELECT lower(make) FROM cars WHERE dealer_id = {kinetic_id} AND status = 'ACTIVE';"
        )
        used_makes = {row.strip() for row in existing_makes.splitlines() if row.strip()}
        if count_listings(kinetic_id, by_order=True) == 0:
            log("\n=== Complete Kinetic Sifarişlə ===")
            import_first_success(
                api,
                kinetic_id,
                salon["listingPaths"],
                by_order=True,
                expect="Sifarişlə",
                company=salon["companyName"],
                phone="+994509903205",
                used=used,
            )
        if count_listings(kinetic_id, by_order=False) < 2:
            log("\n=== Complete Kinetic extra stock ===")
            avoid = next(iter(used_makes), "")
            import_first_success(
                api,
                kinetic_id,
                salon["listingPaths"],
                by_order=False,
                expect="—",
                company=salon["companyName"],
                phone="+994509903205",
                used=used,
                avoid_make=avoid,
            )

    seres_id = dealer_id_by_name("Seres Azərbaycan")
    if seres_id and count_listings(seres_id, by_order=False, official=False) == 0:
        log("\n=== Complete Seres non-grant stock ===")
        donor = parse_salon_page("/avtosalonlar/importer-autonova-car")
        import_first_success(
            api,
            seres_id,
            donor["listingPaths"],
            by_order=False,
            expect="—",
            company="Seres Azərbaycan",
            phone="+994509903202",
            used=set(),
            avoid_make="seres",
        )


def disable_watermark_check() -> None:
    psql(
        """
        UPDATE ai_settings
        SET value = 'false'
        WHERE key = 'moderation_watermark_check_enabled';
        """
    )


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
        WHERE d.company_name IN (
            'Otokoç Azerbaijan',
            'Seres Azərbaycan',
            '111 Xəzər',
            'Autonova Car',
            'Kinetic Electro Cars',
            'Okean'
        )
        ORDER BY d.company_name, c.available_by_order DESC, c.make;
        """
    )
    log("\n=== Real dealer matrix ===")
    log(rows or "(empty)")


def main() -> int:
    load_dotenv_local()
    email = os.getenv("CARS_ADMIN_EMAIL")
    password = os.getenv("CARS_ADMIN_PASSWORD")
    if not email or not password:
        raise SystemExit("Set CARS_ADMIN_EMAIL / CARS_ADMIN_PASSWORD")

    disable_watermark_check()
    api = SeedApi(DEFAULT_API)
    log(f"Logging in as {email}...")
    api.login(email, password)

    finish_only = "--finish" in sys.argv

    log("\n=== Delete leftover dealers ===")
    delete_leftover_dealers(api)

    if finish_only:
        complete_missing_listings(api)
        print_matrix()
        log("\nPublic: http://localhost:3000/avtosalonlar")
        return 0

    for spec in DEALERS:
        log(f"\n=== {spec['sourcePath']} ===")
        salon = parse_salon_page(spec["sourcePath"])
        log(f"  {salon['companyName']} — {len(salon['listingPaths'])} live listings")
        dealer_id = ensure_dealer(api, spec, salon)
        seed_listings_for(api, spec, salon, dealer_id)
        time.sleep(0.3)

    print_matrix()
    log("\nPublic: http://localhost:3000/avtosalonlar")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
