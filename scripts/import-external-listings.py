#!/usr/bin/env python3
"""
Import sample elanlar from external source into the local Avtoline backend (dev/testing only).

Scrapes public listing pages (specs, extras, seller name, phones via /show_phones),
downloads photos, uploads via /api/media/presign, creates listings via /api/admin/cars,
and optionally auto-approves them.

Usage:
  export CARS_ADMIN_EMAIL=you@example.com
  export CARS_ADMIN_PASSWORD=your-password
  python3 scripts/import-external-listings.py --limit 50 --pages 8 --delete-existing

Options:
  --dry-run           Parse external source only; do not call the API
  --limit N           Number of listings to import (default: 5)
  --max-images N      Photos per listing (default: 25, max 25; min 3 required by API)
  --page-start N      First external source page to scrape (default: 1)
  --pages N           How many index pages to scan (default: 2)
  --delay SEC         Pause between HTTP requests (default: 1.2)
  --skip-approve      Leave listings in PENDING moderation
  --delete-existing   Delete all cars via admin bulk delete before import
  --include-salon     Import salon/rəsmi diler elanları (default: yalnız fərdi satıcı)
  --api-base URL      Backend base URL (default: http://localhost:8080)

Requires: pip install Pillow (image normalize + S3 confirm flow)

Respect external source terms of service — use only for local development seed data.
"""

from __future__ import annotations

import argparse
import http.cookiejar
import json
import os
import random
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass, field
from decimal import Decimal, InvalidOperation
from typing import Any


def ensure_pillow() -> None:
    try:
        from PIL import Image  # noqa: F401
    except ImportError:
        venv_python = os.path.join(os.path.dirname(__file__), ".venv", "bin", "python3")
        if os.path.isfile(venv_python):
            print("Pillow missing — re-running with scripts/.venv ...", file=sys.stderr)
            os.execv(venv_python, [venv_python, *sys.argv])
        raise RuntimeError(
            "Pillow is required for photo import. Run: python3 -m venv scripts/.venv "
            "&& scripts/.venv/bin/pip install Pillow"
        ) from None

USER_AGENT = "CarsAzDevImporter/1.0 (+local dev seed script)"
SOURCE_BASE = "https://turbo.az"
DEFAULT_API_BASE = "http://localhost:8080"
DEFAULT_USD_TO_AZN = Decimal("1.7")

META_RE = re.compile(
    r'<meta (?:property|name)="(?P<key>[^"]+)" content="(?P<value>[^"]*)"',
    re.IGNORECASE,
)
PROPERTY_RE = re.compile(
    r'product-properties__i-name">(?P<name>[^<]+)</span>'
    # Value is usually plain text, but some fields (seat count observed so far) wrap
    # it in an extra nested span (source's own i18n-fallback markup) — match up to
    # the value span's real close (</span></div>) and strip any inner tags after.
    r'<span class="product-properties__i-value">(?P<value>.*?)</span>\s*</div>',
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
OWNER_NAME_RE = re.compile(
    r'class="[^"]*(?:product-shop__owner-name|product-owner__info-name|'
    r'product-owner__name|owner-name)[^"]*"'
    r"[^>]*>(?P<name>[^<]+)",
    re.IGNORECASE,
)
EXTRA_RE = re.compile(r'class="product-extras__i"[^>]*>(?P<name>[^<]+)', re.IGNORECASE)
DESC_RE = re.compile(
    r'class="product-description__content[^"]*"[^>]*>(?P<body>.*?)</div>',
    re.IGNORECASE | re.DOTALL,
)
ENGINE_RE = re.compile(
    r"(?P<liters>\d+(?:[.,]\d+)?)\s*L\s*/\s*(?P<hp>\d+)\s*a\.?\s*g\.?",
    re.IGNORECASE,
)
LABEL_LOAN_RE = re.compile(r"product-labels__i-icon--loan", re.IGNORECASE)
LABEL_BARTER_RE = re.compile(r"product-labels__i-icon--barter", re.IGNORECASE)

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

EXTRA_NAME_TO_ID = {
    "360º kamera": "18",
    "360° kamera": "18",
    "abs": "5",
    "arxa görüntü kamerası": "15",
    "dəri salon": "13",
    "kondisioner": "11",
    "ksenon lampalar": "14",
    "lyuk": "7",
    "mərkəzi qapanma": "9",
    "oturacaqların isidilməsi": "12",
    "oturacaqların ventilyasiyası": "17",
    "park radarı": "10",
    "yan pərdələr": "16",
    "yağış sensoru": "8",
    "yüngül lehimli disklər": "4",
}

DRIVETRAIN_MAP = {
    "ön": "Ön",
    "on": "Ön",
    "arxa": "Arxa",
    "tam": "Tam",
}

# legacy_source_id values for vehicle_reference_options(option_type='MARKET') — matches
# source's own "Hansı bazar üçün yığılıb" dropdown 1:1, see docs/VEHICLE_CATALOG.md.
MARKET_NAME_TO_ID = {
    "amerika": "1",
    "avropa": "2",
    "yaponiya": "4",
    "koreya": "5",
    "dubay": "6",
    "rəsmi diler": "7",
    "resmi diler": "7",
    "rusiya": "8",
    "digər": "9",
    "diger": "9",
    "çin": "42",
    "cin": "42",
}

SEED_FIRST_NAMES = [
    "Elvin", "Kamran", "Vüsal", "Orxan", "Tural", "Rəşad", "Anar", "Elşən",
    "Nicat", "Emin", "Ruslan", "Fərid", "Kənan", "Murad", "Samir", "Vüqar",
    "Aysel", "Günel", "Leyla", "Nərmin", "Səbinə", "Türkan", "Xəyalə", "Zeynəb",
]
SEED_LAST_NAMES = [
    "Məmmədov", "Əliyev", "Hüseynov", "Quliyev", "İsmayılov", "Rəhimov",
    "Abbasov", "Cəfərov", "Nəbiyev", "Vəliyev", "Səfərov", "Hacıyev",
    "Məmmədova", "Əliyeva", "Hüseynova", "Quliyeva", "Rəhimova", "Vəliyeva",
]
SEED_MOBILE_PREFIXES = ["50", "51", "55", "70", "77", "99"]


def sql_escape(value: str) -> str:
    return value.replace("'", "''")


def run_psql(sql: str) -> str:
    """Direct DB write for things the admin REST API doesn't expose (owning-user creation
    and car->owner linking). Local dev only — same pattern as seed-real-salons.py."""
    env = os.environ.copy()
    env["PGPASSWORD"] = os.getenv("DB_PASSWORD", "postgres")
    result = subprocess.run(
        [
            "psql",
            "-h", os.getenv("DB_HOST", "localhost"),
            "-U", os.getenv("DB_USERNAME", "postgres"),
            "-d", os.getenv("DB_NAME", "carsdb"),
            "-t", "-A",
            "-c", sql,
        ],
        env=env,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        raise RuntimeError(result.stderr or result.stdout)
    return result.stdout.strip()


_used_seed_phones: set[str] = set()


def random_seed_identity() -> tuple[str, str, str, str]:
    """Returns (first_name, last_name, phone, email) — unique within this run."""
    while True:
        first = random.choice(SEED_FIRST_NAMES)
        last = random.choice(SEED_LAST_NAMES)
        phone = f"+994{random.choice(SEED_MOBILE_PREFIXES)}{random.randint(0, 9_999_999):07d}"
        if phone not in _used_seed_phones:
            _used_seed_phones.add(phone)
            email = f"seed-{phone.lstrip('+')}@avtoline-import.local"
            return first, last, phone, email


def create_seed_user(first_name: str, last_name: str, phone: str, email: str) -> int:
    """Real BUYER account per imported listing (random name/phone) — same shape as an
    OTP-registered user (empty password, phone_verified=true, no login-by-password)."""
    sql = f"""
    INSERT INTO users (first_name, last_name, email, password, phone, role, enabled, phone_verified, created_at, updated_at)
    VALUES ('{sql_escape(first_name)}', '{sql_escape(last_name)}', '{sql_escape(email)}', '', '{sql_escape(phone)}', 'BUYER', true, true, NOW(), NOW())
    RETURNING id;
    """
    # psql -t still prints a trailing "INSERT 0 1" status line after the RETURNING value —
    # the id is always the first line.
    return int(run_psql(sql).splitlines()[0])


def link_car_owner(car_id: int, user_id: int) -> None:
    run_psql(f"UPDATE cars SET owner_id = {int(user_id)} WHERE id = {int(car_id)};")


# Source "Şəhər" values that are not cities — they mean the car is not here.
# Our listing place line is either a real city (in stock) or Sifarişlə (by order).
NON_CITY_LOCATION_LABELS = frozenset(
    {
        "xaricdən gətirilir",
        "xaricden getirilir",
    }
)
DEFAULT_LISTING_CITY = "Bakı"


def resolve_listing_place(location: str | None, fallback_city: str = DEFAULT_LISTING_CITY) -> tuple[str, bool]:
    """Return (city, by_order). Non-city import labels become by-order + fallback city."""
    raw = (location or "").strip()
    if not raw:
        return fallback_city, False
    if raw.casefold() in NON_CITY_LOCATION_LABELS:
        return fallback_city, True
    return raw, False


@dataclass
class SourceListing:
    url: str
    source_id: str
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
    contact_name: str
    contact_phone: str
    engine_size: int | None = None
    horsepower: int | None = None
    seats: int | None = None
    doors: int | None = None
    drivetrain: str | None = None
    market_id: str | None = None
    extras: list[str] = field(default_factory=list)
    credit_available: bool = False
    barter_possible: bool = False
    has_hit: bool | None = None
    painted: bool | None = None
    for_parts: bool = False


class ApiClient:
    def __init__(self, base_url: str) -> None:
        self.base_url = base_url.rstrip("/")
        self.jar = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.jar)
        )
        self._email: str | None = None
        self._password: str | None = None

    def _csrf(self) -> str | None:
        for cookie in self.jar:
            if cookie.name == "XSRF-TOKEN":
                return urllib.parse.unquote(cookie.value)
        return None

    def _ensure_csrf(self) -> str:
        token = self._csrf()
        if token:
            return token
        self._request("GET", "/api/auth/csrf", auth=False)
        token = self._csrf()
        if not token:
            raise RuntimeError("Could not obtain XSRF-TOKEN cookie")
        return token

    def _request(
        self,
        method: str,
        path: str,
        *,
        body: dict[str, Any] | None = None,
        raw_body: bytes | None = None,
        content_type: str | None = None,
        auth: bool = True,
        _retry_auth: bool = True,
    ) -> tuple[int, bytes]:
        url = f"{self.base_url}{path}"
        headers = {"User-Agent": USER_AGENT, "Accept": "application/json"}
        data: bytes | None = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        elif raw_body is not None:
            data = raw_body
            if content_type:
                headers["Content-Type"] = content_type

        if method.upper() not in {"GET", "HEAD", "OPTIONS"}:
            headers["X-XSRF-TOKEN"] = self._ensure_csrf()

        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with self.opener.open(req, timeout=120) as resp:
                return resp.status, resp.read()
        except urllib.error.HTTPError as exc:
            if (
                exc.code == 401
                and auth
                and _retry_auth
                and self._email
                and self._password
            ):
                print("  session expired — re-logging in...", file=sys.stderr)
                self.login(self._email, self._password)
                return self._request(
                    method,
                    path,
                    body=body,
                    raw_body=raw_body,
                    content_type=content_type,
                    auth=auth,
                    _retry_auth=False,
                )
            payload = exc.read()
            message = payload.decode("utf-8", errors="replace")[:500]
            raise RuntimeError(f"{method} {path} failed ({exc.code}): {message}") from exc

    def login(self, email: str, password: str) -> None:
        self._email = email
        self._password = password
        self._ensure_csrf()
        _, payload = self._request(
            "POST",
            "/api/auth/login",
            body={"email": email, "password": password},
            auth=False,
        )
        data = json.loads(payload.decode("utf-8"))
        if data.get("role") != "ADMIN":
            raise RuntimeError(
                f"Account {email} is role {data.get('role')}; an ADMIN account is required"
            )
        # Cookie session (ACCESS_TOKEN); refresh CSRF after login.
        self._request("GET", "/api/auth/csrf", auth=False)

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

    def refresh_csrf(self) -> None:
        self._request("GET", "/api/auth/csrf", auth=False)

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

    def confirm_upload(self, public_url: str) -> str:
        """Validate stored bytes (S3/local) before attaching to a listing."""
        self.refresh_csrf()
        _, payload = self._request(
            "POST",
            "/api/media/confirm",
            body={"publicUrl": public_url, "mediaType": "IMAGE"},
        )
        data = json.loads(payload.decode("utf-8"))
        confirmed = data.get("publicUrl") or public_url
        return confirmed

    def create_car(self, payload: dict[str, Any]) -> dict[str, Any]:
        self.refresh_csrf()
        _, body = self._request("POST", "/api/admin/cars", body=payload)
        return json.loads(body.decode("utf-8"))

    def approve_car(self, car_id: int) -> dict[str, Any]:
        _, body = self._request("PATCH", f"/api/admin/cars/{car_id}/approve")
        return json.loads(body.decode("utf-8"))

    def list_car_ids(self, *, size: int = 100) -> list[int]:
        ids: list[int] = []
        page = 0
        while True:
            _, body = self._request(
                "GET",
                f"/api/admin/cars?page={page}&size={size}&sort=id,desc",
            )
            data = json.loads(body.decode("utf-8"))
            content = data.get("content") or []
            for row in content:
                car_id = row.get("id")
                if car_id is not None:
                    ids.append(int(car_id))
            total_pages = int(data.get("totalPages") or 0)
            page += 1
            if page >= total_pages or not content:
                break
        return ids

    def bulk_delete_cars(self, ids: list[int]) -> int:
        if not ids:
            return 0
        deleted = 0
        chunk = 50
        for i in range(0, len(ids), chunk):
            batch = ids[i : i + chunk]
            _, body = self._request(
                "POST",
                "/api/admin/cars/bulk/delete",
                body={"ids": batch},
            )
            data = json.loads(body.decode("utf-8"))
            deleted += int(data.get("affected") or data.get("count") or len(batch))
        return deleted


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


def normalize_image(content: bytes, content_type: str) -> tuple[bytes, str]:
    """Re-encode to JPEG and enforce listing media edge limits (640–9000 px). Never crops —
    the original framing is preserved; display-time layout (blur-backdrop card, adaptive-ratio
    detail hero) adapts to whatever shape the source photo actually is."""
    try:
        from io import BytesIO

        from PIL import Image
    except ImportError:
        # external source full photos are usually valid JPEG ≥640px; proceed without re-encode.
        return content, content_type or "image/jpeg"

    image = Image.open(BytesIO(content))
    if image.mode not in ("RGB", "L"):
        image = image.convert("RGB")
    width, height = image.size
    min_edge = min(width, height)
    max_edge = max(width, height)
    if min_edge < 640:
        scale = 640 / min_edge
        width = max(640, int(width * scale))
        height = max(640, int(height * scale))
        image = image.resize((width, height), Image.Resampling.LANCZOS)
        min_edge = min(width, height)
        max_edge = max(width, height)
    if max_edge > 9000:
        scale = 9000 / max_edge
        width = max(1, int(width * scale))
        height = max(1, int(height * scale))
        image = image.resize((width, height), Image.Resampling.LANCZOS)

    out = BytesIO()
    image.save(out, format="JPEG", quality=88, optimize=True)
    return out.getvalue(), "image/jpeg"


def is_private_listing(html: str, props: dict[str, str]) -> bool:
    """Skip salon / rəsmi diler — MVP supports private (fərdi) sellers only."""
    if "product-shop__owner-name" in html:
        return False
    if 'class="product-shop"' in html and "product-owner__info-name" not in html:
        return False
    market = (props.get("Hansı bazar üçün yığılıb") or "").lower()
    if "rəsmi" in market or "resmi" in market:
        return False
    return "product-owner__info-name" in html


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


def fetch_phones(listing_path: str, delay: float) -> list[str]:
    time.sleep(delay)
    query = urllib.parse.urlencode(
        {
            "trigger_button": "main",
            "source_link": f"{SOURCE_BASE}{listing_path}",
        }
    )
    url = f"{SOURCE_BASE}{listing_path}/show_phones?{query}"
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/json, text/javascript, */*; q=0.01",
            "X-Requested-With": "XMLHttpRequest",
            "Referer": f"{SOURCE_BASE}{listing_path}",
        },
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8", errors="replace"))
    phones: list[str] = []
    for item in data.get("phones") or []:
        raw = item.get("raw") or item.get("primary") or ""
        normalized = normalize_az_phone(str(raw))
        if normalized:
            phones.append(normalized)
    return phones


def normalize_az_phone(raw: str) -> str | None:
    digits = re.sub(r"\D", "", raw or "")
    if digits.startswith("994") and len(digits) == 12:
        return f"+{digits}"
    if digits.startswith("0") and len(digits) == 10:
        return f"+994{digits[1:]}"
    if len(digits) == 9:
        return f"+994{digits}"
    return None


def parse_meta(html: str) -> dict[str, str]:
    return {m.group("key"): m.group("value") for m in META_RE.finditer(html)}


def parse_properties(html: str) -> dict[str, str]:
    props: dict[str, str] = {}
    for match in PROPERTY_RE.finditer(html):
        name = re.sub(r"\s+", " ", match.group("name")).strip()
        value = re.sub(r"<[^>]+>", "", match.group("value"))
        value = re.sub(r"\s+", " ", value).strip()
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
    if "plug-in" in text or "plug in" in text or ("prius" in text and "hibrid" in text):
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


def map_drivetrain(raw: str | None) -> str | None:
    if not raw:
        return None
    key = raw.strip().lower()
    return DRIVETRAIN_MAP.get(key, raw.strip())


def map_market(raw: str | None) -> str | None:
    if not raw:
        return None
    return MARKET_NAME_TO_ID.get(raw.strip().lower())


def parse_doors(body_type: str | None) -> int | None:
    """Source bakes door count into the body-type text (e.g. "SUV, 5 qapı") rather
    than exposing it as its own labeled property."""
    if not body_type:
        return None
    match = re.search(r"(\d+)\s*qap", body_type)
    return int(match.group(1)) if match else None


def map_extras(names: list[str]) -> list[str]:
    ids: list[str] = []
    seen: set[str] = set()
    for name in names:
        key = name.strip().lower()
        extra_id = EXTRA_NAME_TO_ID.get(key)
        if not extra_id and key:
            # fuzzy: catalog uses exact AZ names
            for catalog_name, catalog_id in EXTRA_NAME_TO_ID.items():
                if catalog_name == key:
                    extra_id = catalog_id
                    break
        if extra_id and extra_id not in seen:
            seen.add(extra_id)
            ids.append(extra_id)
    return ids


def parse_engine(props: dict[str, str]) -> tuple[int | None, int | None]:
    raw = props.get("Mühərrik") or ""
    match = ENGINE_RE.search(raw)
    if not match:
        return None, None
    liters = Decimal(match.group("liters").replace(",", "."))
    engine_cc = int((liters * 1000).quantize(Decimal("1")))
    hp = int(match.group("hp"))
    return engine_cc, hp


def parse_condition_flags(props: dict[str, str]) -> tuple[bool | None, bool | None, bool]:
    raw = (props.get("Vəziyyəti") or "").lower()
    if not raw:
        return None, None, False
    for_parts = "ehtiyat" in raw or "hissə" in raw
    has_hit: bool | None
    if "vuruğu yoxdur" in raw or "vurugu yoxdur" in raw:
        has_hit = False
    elif "vuruq" in raw or "bədbəxt" in raw:
        has_hit = True
    else:
        has_hit = None
    painted: bool | None
    if "rənglənməyib" in raw or "renglenmeyib" in raw:
        painted = False
    elif "rənglənib" in raw or "renglenib" in raw:
        painted = True
    else:
        painted = None
    return has_hit, painted, for_parts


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
        page_url = f"{SOURCE_BASE}/autos" if page == 1 else f"{SOURCE_BASE}/autos?page={page}"
        html = fetch_html(page_url, delay)
        for path, source_id in LISTING_LINK_RE.findall(html):
            if source_id in seen_ids or path.endswith("/bookmarks"):
                continue
            seen_ids.add(source_id)
            urls.append(f"{SOURCE_BASE}{path}")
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


def parse_description(html: str, meta: dict[str, str]) -> str | None:
    match = DESC_RE.search(html)
    if match:
        text = re.sub(r"<[^>]+>", " ", match.group("body"))
        text = re.sub(r"\s+", " ", text).strip()
        if text:
            return text[:4000]
    description = meta.get("og:description")
    if description:
        return re.sub(r"\s+", " ", description).strip()[:4000]
    return None


def parse_contact_name(html: str) -> str:
    match = OWNER_NAME_RE.search(html)
    if match:
        name = re.sub(r"\s+", " ", match.group("name")).strip()
        if name:
            return name[:120]
    return "Satıcı"


def parse_listing(
    url: str,
    html: str,
    usd_to_azn: Decimal,
    max_images: int,
    delay: float,
    *,
    private_only: bool = True,
) -> SourceListing:
    id_match = re.search(r"/autos/(\d+)-", url)
    if not id_match:
        raise ValueError(f"Could not parse turbo id from URL: {url}")
    source_id = id_match.group(1)
    listing_path = urllib.parse.urlparse(url).path
    meta = parse_meta(html)
    props = parse_properties(html)
    if private_only and not is_private_listing(html, props):
        raise ValueError("Salon və ya rəsmi diler elanı — skipped")
    slug = url.rstrip("/").split("/")[-1]
    slug = re.sub(r"^\d+-", "", slug)

    title = meta.get("og:title") or ""
    og_match = OG_TITLE_RE.search(title)
    prop_mileage = parse_mileage_from_props(props)
    if og_match:
        make, model = split_make_model(og_match.group("vehicle").strip(), slug)
        year = int(og_match.group("year"))
        mileage_raw = og_match.group("mileage")
        mileage = (
            int(parse_number(mileage_raw))
            if mileage_raw
            else (prop_mileage if prop_mileage is not None else 0)
        )
        location = og_match.group("location").strip()
    else:
        make, model = split_make_model("", slug)
        year = 2020
        mileage = prop_mileage if prop_mileage is not None else 0
        location = props.get("Şəhər", "Bakı")

    if props.get("Marka"):
        make = props["Marka"].strip()
    if props.get("Model"):
        model = props["Model"].strip()
    if props.get("Buraxılış ili"):
        try:
            year = int(re.sub(r"\D", "", props["Buraxılış ili"])[:4])
        except ValueError:
            pass
    if props.get("Şəhər"):
        location = props["Şəhər"].strip()

    price_azn = parse_price_azn(html, meta, usd_to_azn)
    images = normalize_images(html)[:max_images]
    if len(images) < 3:
        raise ValueError(f"Need at least 3 photos, found {len(images)}")

    description = parse_description(html, meta)
    condition = map_condition(props)
    if og_match and og_match.group("mileage") is None and "yeni" in title.lower():
        condition = "NEW"
        mileage = 0

    engine_size, horsepower = parse_engine(props)
    seats_raw = props.get("Yerlərin sayı") or props.get("Yerlərin sayı ")
    seats = None
    if seats_raw:
        try:
            seats = int(re.sub(r"\D", "", seats_raw) or "0") or None
        except ValueError:
            seats = None

    extras_names = [
        re.sub(r"\s+", " ", m.group("name")).strip() for m in EXTRA_RE.finditer(html)
    ]
    has_hit, painted, for_parts = parse_condition_flags(props)

    phones = fetch_phones(listing_path, delay)
    if not phones:
        raise ValueError("No phone numbers returned from show_phones")
    contact_phone = phones[0]
    contact_name = parse_contact_name(html)

    return SourceListing(
        url=url,
        source_id=source_id,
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
        contact_name=contact_name,
        contact_phone=contact_phone,
        engine_size=engine_size,
        horsepower=horsepower,
        seats=seats,
        doors=parse_doors(props.get("Ban növü")),
        drivetrain=map_drivetrain(props.get("Ötürücü")),
        market_id=map_market(props.get("Hansı bazar üçün yığılıb")),
        extras=extras_names,
        credit_available=bool(LABEL_LOAN_RE.search(html)),
        barter_possible=bool(LABEL_BARTER_RE.search(html)),
        has_hit=has_hit,
        painted=painted,
        for_parts=for_parts,
    )


def upload_images(
    api: ApiClient,
    listing: SourceListing,
    delay: float,
    source_id: str,
) -> list[str]:
    public_urls: list[str] = []
    for index, image_url in enumerate(listing.image_urls, start=1):
        try:
            raw_content, raw_type = fetch_bytes(image_url, delay)
            content, content_type = normalize_image(raw_content, raw_type)
        except urllib.error.HTTPError as exc:
            print(f"    skipped photo {index} (HTTP {exc.code})")
            continue
        except (RuntimeError, ValueError, OSError) as exc:
            print(f"    skipped photo {index} ({exc})")
            continue
        filename = f"src-{source_id}-{index}.jpg"
        presign = api.presign(filename, content_type, len(content))
        api.upload(presign["uploadUrl"], content, content_type)
        try:
            confirmed = api.confirm_upload(presign["publicUrl"])
        except RuntimeError as exc:
            print(f"    skipped photo {index} (confirm failed: {exc})")
            continue
        public_urls.append(confirmed)
        print(f"    uploaded photo {index}/{len(listing.image_urls)}")
    if len(public_urls) < 3:
        raise RuntimeError(f"Need at least 3 uploaded photos, got {len(public_urls)}")
    return public_urls


def listing_to_payload(listing: SourceListing, image_urls: list[str]) -> dict[str, Any]:
    city, from_abroad = resolve_listing_place(listing.location)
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
        "location": city,
        "country": "AZ",
        "description": listing.description,
        "imageUrls": image_urls,
        "contactName": listing.contact_name,
        "contactPhone": listing.contact_phone,
        "creditAvailable": listing.credit_available,
        "barterPossible": listing.barter_possible,
        "forParts": listing.for_parts,
    }
    if listing.body_type:
        payload["bodyType"] = listing.body_type
    if listing.engine_size:
        payload["engineSize"] = listing.engine_size
    if listing.horsepower:
        payload["horsepower"] = listing.horsepower
    if listing.seats:
        payload["seats"] = listing.seats
    if listing.doors:
        payload["doors"] = listing.doors
    if listing.drivetrain:
        payload["drivetrain"] = listing.drivetrain
    if listing.market_id:
        payload["marketId"] = listing.market_id
    if listing.extras:
        payload["extras"] = listing.extras
    if listing.has_hit is not None:
        payload["hasHit"] = listing.has_hit
    if listing.painted is not None:
        payload["painted"] = listing.painted
    if from_abroad:
        payload["availableByOrder"] = True
    return payload


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=5, help="Number of listings to import")
    parser.add_argument("--max-images", type=int, default=25, help="Photos per listing")
    parser.add_argument("--page-start", type=int, default=1, help="First external source page")
    parser.add_argument("--pages", type=int, default=2, help="How many index pages to scan")
    parser.add_argument("--delay", type=float, default=1.2, help="Delay between HTTP requests")
    parser.add_argument("--api-base", default=os.getenv("CARS_API_URL", DEFAULT_API_BASE))
    parser.add_argument("--email", default=os.getenv("CARS_ADMIN_EMAIL"))
    parser.add_argument("--password", default=os.getenv("CARS_ADMIN_PASSWORD"))
    parser.add_argument("--usd-to-azn", type=Decimal, default=DEFAULT_USD_TO_AZN)
    parser.add_argument("--dry-run", action="store_true", help="Parse only; do not import")
    parser.add_argument("--skip-approve", action="store_true", help="Do not auto-approve")
    parser.add_argument(
        "--delete-existing",
        action="store_true",
        help="Delete all existing cars via admin API before import",
    )
    parser.add_argument(
        "--include-salon",
        action="store_true",
        help="Also import salon / rəsmi diler listings (default: private sellers only)",
    )
    args = parser.parse_args()
    private_only = not args.include_salon

    if args.max_images < 3 or args.max_images > 25:
        parser.error("--max-images must be between 3 and 25")
    if args.limit < 1:
        parser.error("--limit must be at least 1")

    pages = range(args.page_start, args.page_start + args.pages)
    print(f"Scanning external source pages {pages.start}..{pages.stop - 1}...")
    listing_urls = collect_listing_urls(pages, args.delay)
    if not listing_urls:
        print("No listing URLs found.", file=sys.stderr)
        return 1

    mode = "fərdi satıcı" if private_only else "hamısı (salon daxil)"
    print(f"Import mode: {mode}")
    goal = f"{args.limit} successful imports" if not args.dry_run else f"{args.limit} parse OK"
    print(f"Found {len(listing_urls)} index links; scanning until {goal}")

    if not args.dry_run:
        if not args.email or not args.password:
            print(
                "Set CARS_ADMIN_EMAIL and CARS_ADMIN_PASSWORD (or pass --email / --password).",
                file=sys.stderr,
            )
            return 1
        ensure_pillow()

    api: ApiClient | None = None
    if not args.dry_run:
        api = ApiClient(args.api_base)
        print(f"\nLogging in to {args.api_base} as {args.email}...")
        api.login(args.email, args.password)

        if args.delete_existing:
            print("Deleting existing cars...")
            existing = api.list_car_ids()
            deleted = api.bulk_delete_cars(existing)
            print(f"  deleted {deleted} cars (found {len(existing)})")

    imported = 0
    parsed_ok = 0
    for url in listing_urls:
        if args.dry_run and parsed_ok >= args.limit:
            break
        if not args.dry_run and imported >= args.limit:
            break
        print(f"\nParsing {url}")
        try:
            html = fetch_html(url, args.delay)
        except (urllib.error.URLError, urllib.error.HTTPError) as exc:
            print(f"  skipped: {exc}")
            continue
        try:
            listing = parse_listing(
                url,
                html,
                args.usd_to_azn,
                args.max_images,
                args.delay,
                private_only=private_only,
            )
        except (ValueError, urllib.error.URLError, urllib.error.HTTPError, json.JSONDecodeError) as exc:
            print(f"  skipped: {exc}")
            continue

        # Real (synthetic) owner per listing instead of the scraped seller's actual name/phone
        # — random identity, a real `users` row, contact fields kept in sync with it.
        seed_first, seed_last, seed_phone, seed_email = random_seed_identity()
        listing.contact_name = f"{seed_first} {seed_last}"
        listing.contact_phone = seed_phone

        extras_preview = ", ".join(listing.extras[:4]) if listing.extras else "—"
        print(
            f"  {listing.make} {listing.model} ({listing.year}) — "
            f"{listing.price_azn} AZN, {len(listing.image_urls)} photos, "
            f"{listing.location}, {listing.contact_name}, {listing.contact_phone}, "
            f"doors={listing.doors}, marketId={listing.market_id}"
            f"{f', extras: {extras_preview}' if listing.extras else ''}"
        )

        if args.dry_run:
            parsed_ok += 1
            continue

        assert api is not None
        print(f"\nImporting listing #{listing.source_id}: {listing.make} {listing.model}")
        try:
            uploaded_urls = upload_images(api, listing, args.delay, listing.source_id)
            payload = listing_to_payload(listing, uploaded_urls)
            created = api.create_car(payload)
            car_id = created.get("id") or created.get("carId")
            if car_id is None and isinstance(created.get("car"), dict):
                car_id = created["car"].get("id")
            print(f"  created car id={car_id} contact={listing.contact_name} {listing.contact_phone}")
            if car_id is not None:
                user_id = create_seed_user(seed_first, seed_last, seed_phone, seed_email)
                link_car_owner(int(car_id), user_id)
                print(f"  owner: user id={user_id} ({listing.contact_name}, {seed_phone})")
            if not args.skip_approve and car_id is not None:
                api.approve_car(int(car_id))
                print("  approved")
            imported += 1
        except (RuntimeError, ValueError, InvalidOperation) as exc:
            print(f"  failed: {exc}", file=sys.stderr)

    if args.dry_run:
        if not parsed_ok:
            print("Nothing to import.", file=sys.stderr)
            return 1
        print(f"\nDry run complete — parsed {parsed_ok} listings.")
        return 0

    print(f"\nDone — imported {imported}/{args.limit} listings.")
    print("Open http://localhost:3000/cars to verify.")
    return 0 if imported >= args.limit else 1


if __name__ == "__main__":
    raise SystemExit(main())
