#!/usr/bin/env python3
"""
Import sample elanlar from turbo.az into the local Avtoline backend (dev/testing only).

Scrapes public listing pages, downloads photos, uploads via /api/media/presign,
creates listings via /api/admin/cars, and optionally auto-approves them.

Usage:
  export CARS_ADMIN_EMAIL=you@example.com
  export CARS_ADMIN_PASSWORD=your-password
  python3 scripts/import-turbo-az.py --limit 3

Options:
  --dry-run       Parse turbo.az only; do not call the API
  --limit N       Number of listings to import (default: 5)
  --max-images N  Photos per listing (default: 5, max 20)
  --page-start N  First turbo.az page to scrape (default: 1)
  --delay SEC     Pause between HTTP requests (default: 1.5)
  --skip-approve  Leave listings in PENDING moderation
  --api-base URL  Backend base URL (default: http://localhost:8080)

Respect turbo.az terms of service — use only for local development seed data.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from typing import Any

USER_AGENT = "CarsAzDevImporter/1.0 (+local dev seed script)"
TURBO_BASE = "https://turbo.az"
DEFAULT_API_BASE = "http://localhost:8080"
DEFAULT_USD_TO_AZN = Decimal("1.7")

META_RE = re.compile(
    r'<meta (?:property|name)="(?P<key>[^"]+)" content="(?P<value>[^"]*)"',
    re.IGNORECASE,
)
PROPERTY_RE = re.compile(
    r'product-properties__i-name">(?P<name>[^<]+)</span>'
    r'<span class="product-properties__i-value">(?P<value>[^<]+)</span>',
    re.IGNORECASE,
)
LISTING_LINK_RE = re.compile(r'href="(/autos/(\d+)-[^"/]+)"')
FULL_IMAGE_RE = re.compile(
    r"https://turbo\.azstatic\.com/uploads/full/[^\"'\s<>]+\.(?:jpg|jpeg|webp|png)",
    re.IGNORECASE,
)
PRICE_AZN_RE = re.compile(
    r'product-price__i--bold">\s*([^<]*?([\d\s]+)\s*₼)',
    re.IGNORECASE,
)
OG_TITLE_RE = re.compile(
    r"^(?P<vehicle>[^,]+),\s*(?:(?P<engine>[^,]*),\s*)?"
    r"(?P<year>\d{4})\s*il,\s*"
    r"(?:(?P<mileage>[\d\s]+)\s*km\s+|yeni\s+)?"
    r"(?P<location>.+?)\s+almaq\s*-\s*qiyməti\s+(?P<price>[\d\s]+)\s*(?P<currency>USD|₼|AZN|€)",
    re.IGNORECASE,
)

COLOR_MAP = {
    "qara": "Qara",
    "ağ": "Ağ",
    "ag": "Ağ",
    "göy": "Göy",
    "goy": "Göy",
    "qırmızı": "Qırmızı",
    "qirmizi": "Qırmızı",
    "yaşıl": "Yaşıl",
    "yasil": "Yaşıl",
    "boz": "Boz",
    "gümüşü": "Gümüşü",
    "gumusu": "Gümüşü",
    "qəhvəyi": "Qəhvəyi",
    "qehveyi": "Qəhvəyi",
    "narıncı": "Narıncı",
    "narinci": "Narıncı",
    "sarı": "Sarı",
    "sari": "Sarı",
    "bənövşəyi": "Bənövşəyi",
    "benovseyi": "Bənövşəyi",
}


@dataclass
class TurboListing:
    url: str
    turbo_id: str
    make: str
    model: str
    year: int
    mileage: int
    location: str
    price_azn: Decimal
    color: str
    fuel_type: str
    transmission: str
    condition: str
    body_type: str | None
    description: str | None
    image_urls: list[str]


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
        raw_body: bytes | None = None,
        content_type: str | None = None,
        auth: bool = True,
    ) -> tuple[int, bytes]:
        url = f"{self.base_url}{path}"
        headers = {"User-Agent": USER_AGENT, "Accept": "application/json"}
        if auth and self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        data: bytes | None = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        elif raw_body is not None:
            data = raw_body
            if content_type:
                headers["Content-Type"] = content_type
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                return resp.status, resp.read()
        except urllib.error.HTTPError as exc:
            payload = exc.read()
            message = payload.decode("utf-8", errors="replace")[:500]
            raise RuntimeError(f"{method} {path} failed ({exc.code}): {message}") from exc

    def login(self, email: str, password: str) -> None:
        _, payload = self._request(
            "POST",
            "/api/auth/login",
            body={"email": email, "password": password},
            auth=False,
        )
        data = json.loads(payload.decode("utf-8"))
        token = data.get("token")
        if not token:
            raise RuntimeError("Login response did not include a token")
        if data.get("role") != "ADMIN":
            raise RuntimeError(
                f"Account {email} is role {data.get('role')}; an ADMIN account is required"
            )
        self.token = token

    def presign(self, filename: str, content_type: str, file_size: int) -> dict[str, str]:
        _, payload = self._request(
            "POST",
            "/api/media/presign",
            body={
                "filename": filename,
                "contentType": content_type,
                "mediaType": "IMAGE",
                "fileSize": file_size,
            },
        )
        return json.loads(payload.decode("utf-8"))

    def upload(self, upload_url: str, content: bytes, content_type: str) -> None:
        if upload_url.startswith(self.base_url):
            path = upload_url[len(self.base_url) :]
            self._request("PUT", path, raw_body=content, content_type=content_type)
            return
        headers = {
            "User-Agent": USER_AGENT,
            "Content-Type": content_type,
            "Content-Length": str(len(content)),
        }
        req = urllib.request.Request(upload_url, data=content, headers=headers, method="PUT")
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                if resp.status >= 400:
                    raise RuntimeError(f"Upload failed with status {resp.status}")
        except urllib.error.HTTPError as exc:
            message = exc.read().decode("utf-8", errors="replace")[:300]
            raise RuntimeError(f"Upload failed ({exc.code}): {message}") from exc

    def create_car(self, payload: dict[str, Any]) -> dict[str, Any]:
        _, body = self._request("POST", "/api/admin/cars", body=payload)
        return json.loads(body.decode("utf-8"))

    def approve_car(self, car_id: int) -> dict[str, Any]:
        _, body = self._request("PATCH", f"/api/admin/cars/{car_id}/approve")
        return json.loads(body.decode("utf-8"))


def fetch_html(url: str, delay: float) -> str:
    time.sleep(delay)
    req = urllib.request.Request(
        url,
        headers={"User-Agent": USER_AGENT, "Accept": "text/html,application/xhtml+xml"},
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        charset = resp.headers.get_content_charset() or "utf-8"
        return resp.read().decode(charset, errors="replace")


def encode_turbo_image_url(url: str) -> str:
    """turbo.azstatic.com serves full images only with encoded path slashes (%2F)."""
    marker = "/uploads/full/"
    idx = url.find(marker)
    if idx == -1:
        return url
    base = url[: idx + len(marker)]
    tail = url[idx + len(marker) :]
    return base + tail.replace("/", "%2F")


def fetch_bytes(url: str, delay: float) -> tuple[bytes, str]:
    time.sleep(delay)
    fetch_url = encode_turbo_image_url(url)
    req = urllib.request.Request(
        fetch_url,
        headers={
            "User-Agent": USER_AGENT,
            "Referer": "https://turbo.az/",
        },
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        content_type = resp.headers.get("Content-Type", "image/jpeg").split(";")[0].strip()
        return resp.read(), content_type or "image/jpeg"


def parse_meta(html: str) -> dict[str, str]:
    return {m.group("key"): m.group("value") for m in META_RE.finditer(html)}


def parse_properties(html: str) -> dict[str, str]:
    props: dict[str, str] = {}
    for match in PROPERTY_RE.finditer(html):
        name = re.sub(r"\s+", " ", match.group("name")).strip()
        value = re.sub(r"\s+", " ", match.group("value")).strip()
        props[name] = value
    return props


def parse_price_azn(html: str, meta: dict[str, str], usd_to_azn: Decimal) -> Decimal:
    match = PRICE_AZN_RE.search(html)
    if match:
        return parse_number(match.group(2))

    title = meta.get("og:title") or ""
    og_match = OG_TITLE_RE.search(title)
    if og_match:
        amount = parse_number(og_match.group("price"))
        currency = og_match.group("currency").upper()
        if currency in {"₼", "AZN"}:
            return amount
        if currency == "USD":
            return (amount * usd_to_azn).quantize(Decimal("0.01"))
        if currency == "€":
            return (amount * usd_to_azn * Decimal("1.08")).quantize(Decimal("0.01"))

    raise ValueError("Could not parse listing price")


def parse_number(raw: str) -> Decimal:
    cleaned = raw.replace("\xa0", " ").strip()
    cleaned = re.sub(r"[^\d.]", "", cleaned.replace(" ", ""))
    if not cleaned:
        raise ValueError(f"Invalid number: {raw!r}")
    return Decimal(cleaned)


def split_make_model(vehicle: str, slug: str | None = None) -> tuple[str, str]:
    vehicle = re.sub(r"\s+", " ", vehicle).strip()
    if vehicle:
        parts = vehicle.split(" ", 1)
        if len(parts) == 2:
            return parts[0], parts[1]
        return parts[0], parts[0]

    if slug:
        tokens = slug.split("-")
        if len(tokens) >= 2:
            return tokens[0].title(), " ".join(tokens[1:]).title()
        if tokens:
            return tokens[0].title(), tokens[0].title()

    return "Unknown", "Unknown"


def map_fuel(engine_text: str, description: str | None) -> str:
    text = f"{engine_text} {description or ''}".lower()
    if any(k in text for k in ("elektro", "elektrik", "electric", "ev ", " tam elektrik")):
        return "ELECTRIC"
    if "plug-in" in text or "plug in" in text or "prius" in text and "hibrid" in text:
        return "PLUG_IN_HYBRID"
    if "hibrid" in text or "hybrid" in text:
        return "HYBRID"
    if "dizel" in text or "diesel" in text:
        return "DIESEL"
    if "qaz" in text or "lpg" in text:
        return "LPG"
    if "cng" in text or "metan" in text:
        return "CNG"
    return "GASOLINE"


def map_transmission(value: str) -> str:
    text = value.lower()
    if "mexan" in text or "manual" in text:
        return "MANUAL"
    if "variator" in text or "cvt" in text:
        return "CVT"
    if "yarı" in text or "semi" in text:
        return "SEMI_AUTOMATIC"
    return "AUTOMATIC"


def map_condition(props: dict[str, str]) -> str:
    fresh = props.get("Yeni", "").lower()
    if fresh in {"bəli", "beli", "yes"}:
        return "NEW"
    return "USED"


def map_color(raw: str | None) -> str:
    if not raw:
        return "Qara"
    key = raw.strip().lower()
    return COLOR_MAP.get(key, raw.strip())


def normalize_images(html: str) -> list[str]:
    seen: set[str] = set()
    images: list[str] = []
    for url in FULL_IMAGE_RE.findall(html):
        decoded = urllib.parse.unquote(url)
        if decoded in seen:
            continue
        seen.add(decoded)
        images.append(decoded)
    return images


def collect_listing_urls(pages: range, delay: float) -> list[str]:
    seen_ids: set[str] = set()
    urls: list[str] = []
    for page in pages:
        page_url = f"{TURBO_BASE}/autos" if page == 1 else f"{TURBO_BASE}/autos?page={page}"
        html = fetch_html(page_url, delay)
        for path, turbo_id in LISTING_LINK_RE.findall(html):
            if turbo_id in seen_ids or path.endswith("/bookmarks"):
                continue
            seen_ids.add(turbo_id)
            urls.append(f"{TURBO_BASE}{path}")
    return urls


def parse_mileage_from_props(props: dict[str, str]) -> int | None:
    raw = props.get("Yürüş")
    if not raw:
        return None
    lower = raw.lower()
    if "yeni" in lower or lower.strip() == "0 km":
        return 0
    match = re.search(r"([\d\s]+)\s*km", raw, re.IGNORECASE)
    if not match:
        return None
    return int(parse_number(match.group(1)))


def parse_listing(url: str, html: str, usd_to_azn: Decimal, max_images: int) -> TurboListing:
    id_match = re.search(r"/autos/(\d+)-", url)
    if not id_match:
        raise ValueError(f"Could not parse turbo id from URL: {url}")
    turbo_id = id_match.group(1)
    meta = parse_meta(html)
    props = parse_properties(html)
    slug = url.rstrip("/").split("/")[-1]
    slug = re.sub(r"^\d+-", "", slug)

    title = meta.get("og:title") or ""
    og_match = OG_TITLE_RE.search(title)
    prop_mileage = parse_mileage_from_props(props)
    if og_match:
        make, model = split_make_model(og_match.group("vehicle").strip(), slug)
        year = int(og_match.group("year"))
        mileage_raw = og_match.group("mileage")
        mileage = int(parse_number(mileage_raw)) if mileage_raw else (prop_mileage if prop_mileage is not None else 0)
        location = og_match.group("location").strip()
    else:
        make, model = split_make_model("", slug)
        year = 2020
        mileage = prop_mileage if prop_mileage is not None else 0
        location = props.get("Şəhər", "Bakı")

    price_azn = parse_price_azn(html, meta, usd_to_azn)
    images = normalize_images(html)[:max_images]
    if not images:
        raise ValueError("No full-size images found")

    description = meta.get("og:description")
    if description:
        description = re.sub(r"\s+", " ", description).strip()[:4000]

    condition = map_condition(props)
    if og_match and og_match.group("mileage") is None and "yeni" in title.lower():
        condition = "NEW"
        mileage = 0

    return TurboListing(
        url=url,
        turbo_id=turbo_id,
        make=make,
        model=model,
        year=year,
        mileage=mileage,
        location=location or props.get("Şəhər", "Bakı"),
        price_azn=price_azn,
        color=map_color(props.get("Rəng")),
        fuel_type=map_fuel(props.get("Mühərrik", ""), description),
        transmission=map_transmission(props.get("Sürətlər qutusu", "Avtomat")),
        condition=condition,
        body_type=props.get("Ban növü"),
        description=description,
        image_urls=images,
    )


def upload_images(
    api: ApiClient,
    listing: TurboListing,
    delay: float,
    turbo_id: str,
) -> list[str]:
    public_urls: list[str] = []
    for index, image_url in enumerate(listing.image_urls, start=1):
        try:
            content, content_type = fetch_bytes(image_url, delay)
        except urllib.error.HTTPError as exc:
            print(f"    skipped photo {index} (HTTP {exc.code})")
            continue
        ext = ".jpg"
        if "png" in content_type:
            ext = ".png"
        elif "webp" in content_type:
            ext = ".webp"
        filename = f"turbo-{turbo_id}-{index}{ext}"
        presign = api.presign(filename, content_type, len(content))
        api.upload(presign["uploadUrl"], content, content_type)
        public_urls.append(presign["publicUrl"])
        print(f"    uploaded photo {index}/{len(listing.image_urls)}")
    if not public_urls:
        raise RuntimeError("No photos could be downloaded or uploaded")
    return public_urls


def listing_to_payload(listing: TurboListing, image_urls: list[str]) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "make": listing.make,
        "model": listing.model,
        "year": listing.year,
        "price": float(listing.price_azn),
        "mileage": listing.mileage,
        "color": listing.color,
        "fuelType": listing.fuel_type,
        "transmission": listing.transmission,
        "condition": listing.condition,
        "location": listing.location,
        "country": "AZ",
        "description": listing.description,
        "imageUrls": image_urls,
    }
    if listing.body_type:
        payload["bodyType"] = listing.body_type
    return payload


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=5, help="Number of listings to import")
    parser.add_argument("--max-images", type=int, default=5, help="Photos per listing")
    parser.add_argument("--page-start", type=int, default=1, help="First turbo.az page")
    parser.add_argument("--pages", type=int, default=2, help="How many index pages to scan")
    parser.add_argument("--delay", type=float, default=1.5, help="Delay between HTTP requests")
    parser.add_argument("--api-base", default=os.getenv("CARS_API_URL", DEFAULT_API_BASE))
    parser.add_argument("--email", default=os.getenv("CARS_ADMIN_EMAIL"))
    parser.add_argument("--password", default=os.getenv("CARS_ADMIN_PASSWORD"))
    parser.add_argument("--usd-to-azn", type=Decimal, default=DEFAULT_USD_TO_AZN)
    parser.add_argument("--dry-run", action="store_true", help="Parse only; do not import")
    parser.add_argument("--skip-approve", action="store_true", help="Do not auto-approve")
    args = parser.parse_args()

    if args.max_images < 1 or args.max_images > 20:
        parser.error("--max-images must be between 1 and 20")
    if args.limit < 1:
        parser.error("--limit must be at least 1")

    pages = range(args.page_start, args.page_start + args.pages)
    print(f"Scanning turbo.az pages {pages.start}..{pages.stop - 1}...")
    listing_urls = collect_listing_urls(pages, args.delay)
    if not listing_urls:
        print("No listing URLs found.", file=sys.stderr)
        return 1

    selected_urls = listing_urls[: args.limit]
    print(f"Found {len(listing_urls)} listings; processing {len(selected_urls)}")

    parsed: list[TurboListing] = []
    for url in selected_urls:
        print(f"\nParsing {url}")
        html = fetch_html(url, args.delay)
        try:
            listing = parse_listing(url, html, args.usd_to_azn, args.max_images)
        except ValueError as exc:
            print(f"  skipped: {exc}")
            continue
        parsed.append(listing)
        print(
            f"  {listing.make} {listing.model} ({listing.year}) — "
            f"{listing.price_azn} AZN, {len(listing.image_urls)} photos, {listing.location}"
        )

    if not parsed:
        print("Nothing to import.", file=sys.stderr)
        return 1

    if args.dry_run:
        print(f"\nDry run complete — parsed {len(parsed)} listings.")
        return 0

    if not args.email or not args.password:
        print(
            "Set CARS_ADMIN_EMAIL and CARS_ADMIN_PASSWORD (or pass --email / --password).",
            file=sys.stderr,
        )
        return 1

    api = ApiClient(args.api_base)
    print(f"\nLogging in to {args.api_base} as {args.email}...")
    api.login(args.email, args.password)

    imported = 0
    for listing in parsed:
        print(f"\nImporting turbo #{listing.turbo_id}: {listing.make} {listing.model}")
        try:
            uploaded_urls = upload_images(api, listing, args.delay, listing.turbo_id)
            payload = listing_to_payload(listing, uploaded_urls)
            created = api.create_car(payload)
            car_id = created.get("id") or created.get("carId")
            if car_id is None and isinstance(created.get("car"), dict):
                car_id = created["car"].get("id")
            print(f"  created car id={car_id}")
            if not args.skip_approve and car_id is not None:
                api.approve_car(int(car_id))
                print("  approved")
            imported += 1
        except (RuntimeError, ValueError, InvalidOperation) as exc:
            print(f"  failed: {exc}", file=sys.stderr)

    print(f"\nDone — imported {imported}/{len(parsed)} listings.")
    print("Open http://localhost:3000/cars to verify.")
    return 0 if imported else 1


if __name__ == "__main__":
    raise SystemExit(main())
