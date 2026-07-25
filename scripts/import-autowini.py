#!/usr/bin/env python3
"""
Import sample elanlar from Autowini (Korean used cars) into local Avtoline backend.

Uses the public mobile API (v2api.autowini.com) for listings and scrapes the mobile
detail page for full photo sets and MP4 walkaround videos.

Usage:
  export CARS_ADMIN_EMAIL=you@example.com
  export CARS_ADMIN_PASSWORD=your-password
  python3 scripts/import-autowini.py --limit 5

Options:
  --dry-run         Parse only; do not call Avtoline API
  --limit N         Listings to import (default: 5)
  --max-images N    Photos per listing (default: 8, max 20)
  --page-start N    First Autowini pageOffset (1-based, default: 1)
  --pages N         API pages to scan (default: 5)
  --require-video   Only import listings that include a video (default: on)
  --no-video-upload Skip downloading/uploading video files
  --skip-existing   Skip Autowini listings already imported (default: on)
  --delay SEC       Pause between Autowini scrape requests (default: 0.2)
  --skip-approve    Leave listings in PENDING moderation
  --api-base URL    Backend base URL (default: http://localhost:8080)
  --country-code    Autowini country header (default: C0620)

Respect Autowini terms — dev/test seed data only.
"""

from __future__ import annotations

import argparse
import gzip
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass, field
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any

USER_AGENT = "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15"
V2_API = "https://v2api.autowini.com"
MOBILE_BASE = "https://m.autowini.com"
DEFAULT_API_BASE = "http://localhost:8080"
DEFAULT_USD_TO_AZN = Decimal("1.7")
DEFAULT_COUNTRY = "C0620"
MAX_VIDEO_BYTES = 200 * 1024 * 1024
TARGET_VIDEO_BYTES = 190 * 1024 * 1024  # compress large Autowini MP4s to fit backend limit

DETAIL_IMAGE_RE = re.compile(
    r'data-src="(https://imagebox\.autowini\.com/upload/[^"]+?_\d+\.jpg)"',
    re.IGNORECASE,
)
VIDEO_URL_RE = re.compile(r"videoUrl:\s*`([^`]+)`")
YOUTUBE_ID_RE = re.compile(r"youtubeId:\s*`([^`]+)`")
AUTOWINI_ID_RE = re.compile(r"Autowini #(IC\d+)", re.IGNORECASE)
IMAGE_UPLOAD_WORKERS = 4


@dataclass
class AutowiniListing:
    listing_id: str
    code: str
    detail_url: str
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
    image_urls: list[str] = field(default_factory=list)
    video_url: str | None = None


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
            with urllib.request.urlopen(req, timeout=180) as resp:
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

    def presign(
        self,
        filename: str,
        content_type: str,
        file_size: int,
        media_type: str = "IMAGE",
    ) -> dict[str, str]:
        _, payload = self._request(
            "POST",
            "/api/media/presign",
            body={
                "filename": filename,
                "contentType": content_type,
                "mediaType": media_type,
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
            with urllib.request.urlopen(req, timeout=180) as resp:
                if resp.status >= 400:
                    raise RuntimeError(f"Upload failed with status {resp.status}")
        except urllib.error.HTTPError as exc:
            message = exc.read().decode("utf-8", errors="replace")[:300]
            raise RuntimeError(f"Upload failed ({exc.code}): {message}") from exc

    def list_admin_cars(self, page: int = 0, size: int = 100) -> dict[str, Any]:
        _, body = self._request("GET", f"/api/admin/cars?page={page}&size={size}")
        return json.loads(body.decode("utf-8"))

    def create_car(self, payload: dict[str, Any]) -> dict[str, Any]:
        _, body = self._request("POST", "/api/admin/cars", body=payload)
        return json.loads(body.decode("utf-8"))

    def approve_car(self, car_id: int) -> dict[str, Any]:
        _, body = self._request("PATCH", f"/api/admin/cars/{car_id}/approve")
        return json.loads(body.decode("utf-8"))

    def get_public_car(self, car_id: int) -> dict[str, Any]:
        _, body = self._request("GET", f"/api/cars/{car_id}", auth=False)
        return json.loads(body.decode("utf-8"))

    def update_car(self, car_id: int, payload: dict[str, Any]) -> dict[str, Any]:
        _, body = self._request("PUT", f"/api/admin/cars/{car_id}", body=payload)
        return json.loads(body.decode("utf-8"))


def fetch_json(url: str, delay: float, country_code: str) -> dict[str, Any]:
    time.sleep(delay)
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/json",
            "Accept-Encoding": "gzip",
            "wini-code-select-country": country_code,
        },
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        raw = resp.read()
        if resp.headers.get("Content-Encoding") == "gzip":
            raw = gzip.decompress(raw)
        return json.loads(raw.decode("utf-8"))


def build_mobile_detail_url(detail_url: str) -> str:
    """Autowini detailUrl paths may contain spaces — must be percent-encoded."""
    if detail_url.startswith("http://") or detail_url.startswith("https://"):
        parsed = urllib.parse.urlparse(detail_url)
        encoded_path = urllib.parse.quote(parsed.path, safe="/")
        return urllib.parse.urlunparse(parsed._replace(path=encoded_path))
    path = detail_url if detail_url.startswith("/") else f"/{detail_url}"
    return f"{MOBILE_BASE}{urllib.parse.quote(path, safe='/')}"


def fetch_html(url: str, delay: float, retries: int = 2) -> str:
    last_error: Exception | None = None
    for attempt in range(retries + 1):
        time.sleep(delay if attempt == 0 else delay * 2)
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "text/html,application/xhtml+xml",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                charset = resp.headers.get_content_charset() or "utf-8"
                return resp.read().decode(charset, errors="replace")
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError) as exc:
            last_error = exc
            if attempt < retries:
                print(f"    retry fetch ({attempt + 1}/{retries}): {exc}")
    raise RuntimeError(f"Failed to fetch {url}: {last_error}") from last_error


def fetch_bytes(url: str, delay: float, referer: str | None = None) -> tuple[bytes, str]:
    time.sleep(delay)
    headers = {"User-Agent": USER_AGENT}
    if referer:
        headers["Referer"] = referer
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=180) as resp:
        content_type = resp.headers.get("Content-Type", "application/octet-stream").split(";")[0].strip()
        return resp.read(), content_type or "application/octet-stream"


def remote_content_length(url: str, delay: float) -> int | None:
    time.sleep(delay)
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            length = resp.headers.get("Content-Length")
            return int(length) if length else None
    except urllib.error.HTTPError:
        return None


def map_fuel(value: str) -> str:
    text = value.lower()
    if "electric" in text or text == "ev":
        return "ELECTRIC"
    if "hybrid" in text or "plug" in text:
        return "HYBRID"
    if "diesel" in text:
        return "DIESEL"
    if "lpg" in text:
        return "LPG"
    return "GASOLINE"


def map_transmission(value: str) -> str:
    text = value.upper()
    if "MT" in text or "MANUAL" in text:
        return "MANUAL"
    if "CVT" in text or "VARIATOR" in text:
        return "CVT"
    if "SEMI" in text:
        return "SEMI_AUTOMATIC"
    return "AUTOMATIC"


def map_condition(value: str) -> str:
    return "NEW" if value.lower().startswith("new") else "USED"


def usd_to_azn(amount: Decimal, rate: Decimal) -> Decimal:
    return (amount * rate).quantize(Decimal("0.01"))


def image_base_key(url: str) -> str:
    path = url.split("?", 1)[0]
    return re.sub(r"_\d+\.jpg$", "", path, flags=re.IGNORECASE)


def image_resolution(url: str) -> int:
    match = re.search(r"_(\d+)\.jpg$", url, flags=re.IGNORECASE)
    return int(match.group(1)) if match else 0


def dedupe_image_urls(urls: list[str]) -> list[str]:
    """Keep highest-resolution image per Autowini basename."""
    best: dict[str, str] = {}
    order: list[str] = []
    for url in urls:
        base = image_base_key(url)
        if base not in best:
            order.append(base)
            best[base] = url
            continue
        if image_resolution(url) > image_resolution(best[base]):
            best[base] = url
    return [best[base] for base in order]


def normalize_images_from_detail(html: str, max_images: int) -> list[str]:
    images = dedupe_image_urls(DETAIL_IMAGE_RE.findall(html))
    return images[:max_images]


def parse_detail_media(detail_url: str, delay: float, max_images: int) -> tuple[list[str], str | None]:
    url = build_mobile_detail_url(detail_url)
    html = fetch_html(url, delay)
    images = normalize_images_from_detail(html, max_images)
    video_match = VIDEO_URL_RE.search(html)
    video_url = video_match.group(1).strip() if video_match and video_match.group(1).strip() else None
    if not video_url:
        yt = YOUTUBE_ID_RE.search(html)
        if yt and yt.group(1).strip():
            video_url = f"https://www.youtube.com/watch?v={yt.group(1).strip()}"
    return images, video_url


def fetch_listing_page(
    page_offset: int,
    page_size: int,
    delay: float,
    country_code: str,
) -> tuple[list[dict[str, Any]], int]:
    query = urllib.parse.urlencode({"pageOffset": page_offset, "pageSize": page_size})
    payload = fetch_json(f"{V2_API}/items/cars?{query}", delay, country_code)
    if payload.get("result") != "SUCCESS":
        raise RuntimeError(f"Autowini API error: {payload}")
    data = payload.get("data") or {}
    items = data.get("items") or []
    total = int(data.get("totalCount") or 0)
    return items, total


def item_to_listing(
    item: dict[str, Any],
    delay: float,
    usd_rate: Decimal,
    max_images: int,
    require_video: bool,
) -> AutowiniListing | None:
    if require_video and not item.get("hasVideo"):
        return None

    detail_url = item.get("detailUrl") or ""
    if not detail_url:
        return None

    images: list[str] = []
    video_url: str | None = None
    try:
        images, video_url = parse_detail_media(detail_url, delay, max_images)
    except (RuntimeError, urllib.error.URLError, urllib.error.HTTPError, ValueError) as exc:
        print(f"    detail page failed for {item.get('listingId')}: {exc}")

    if require_video and not video_url:
        return None
    if not images:
        thumbs = item.get("thumbnails") or []
        images = dedupe_image_urls(
            [u.replace("_720.", "_1024.") for u in thumbs[:max_images] if isinstance(u, str)]
        )
    if not images:
        return None

    price_usd = Decimal(str(item.get("discountPrice") or item.get("price") or 0))
    if price_usd <= 0:
        return None

    year = int(item.get("modelYear") or 2020)
    mileage_raw = item.get("mileage")
    mileage = int(mileage_raw) if mileage_raw not in (None, "") else 0

    make = str(item.get("makeName") or "Unknown").strip()
    model = str(item.get("subModelName") or item.get("modelName") or make).strip()
    location = str(item.get("locationName") or "S.Korea").strip()
    description_parts = [
        str(item.get("itemName") or "").strip(),
        str(item.get("content") or "").strip(),
        f"Autowini #{item.get('listingId')}",
        f"Source: {MOBILE_BASE}{detail_url}",
    ]
    description = "\n".join(p for p in description_parts if p)[:4000]

    return AutowiniListing(
        listing_id=str(item.get("listingId") or item.get("code")),
        code=str(item.get("code") or ""),
        detail_url=detail_url,
        make=make,
        model=model,
        year=year,
        mileage=mileage,
        location=location,
        price_azn=usd_to_azn(price_usd, usd_rate),
        color="Qara",
        fuel_type=map_fuel(str(item.get("fuelType") or "")),
        transmission=map_transmission(str(item.get("transmissionType") or "AT")),
        condition=map_condition(str(item.get("condition") or "Used")),
        body_type=str(item.get("vehicleType") or "") or None,
        description=description,
        image_urls=dedupe_image_urls(images),
        video_url=video_url,
    )


def collect_listings(
    *,
    limit: int,
    page_start: int,
    pages: int,
    page_size: int,
    delay: float,
    country_code: str,
    usd_rate: Decimal,
    max_images: int,
    require_video: bool,
) -> list[AutowiniListing]:
    collected: list[AutowiniListing] = []
    seen_ids: set[str] = set()

    for page in range(page_start, page_start + pages):
        if len(collected) >= limit:
            break
        print(f"Fetching Autowini pageOffset={page} ...")
        items, total = fetch_listing_page(page, page_size, delay, country_code)
        print(f"  API returned {len(items)} items (total catalog ~{total:,})")

        for item in items:
            if len(collected) >= limit:
                break
            listing_id = str(item.get("listingId") or "")
            if not listing_id or listing_id in seen_ids:
                continue
            seen_ids.add(listing_id)

            try:
                listing = item_to_listing(
                    item,
                    delay,
                    usd_rate,
                    max_images,
                    require_video,
                )
            except (ValueError, TypeError, InvalidOperation, RuntimeError, urllib.error.URLError) as exc:
                print(f"  skipped {listing_id}: {exc}")
                continue

            if listing is None:
                continue

            collected.append(listing)
            video_note = " + video" if listing.video_url else ""
            print(
                f"  parsed {listing.make} {listing.model} ({listing.year}) — "
                f"{listing.price_azn} AZN, {len(listing.image_urls)} photos{video_note}"
            )

    return collected


def normalize_image_content_type(content_type: str, url: str) -> str:
    ct = content_type.split(";")[0].strip().lower()
    if ct in ("image", "image/*", "application/octet-stream", "binary/octet-stream", ""):
        lower = url.lower()
        if lower.endswith(".png"):
            return "image/png"
        if lower.endswith(".webp"):
            return "image/webp"
        return "image/jpeg"
    if ct == "image/jpg":
        return "image/jpeg"
    return ct


def normalize_video_content_type(content_type: str, url: str) -> str:
    ct = content_type.split(";")[0].strip().lower()
    if ct in ("video", "video/*", "application/octet-stream", "binary/octet-stream", ""):
        if url.lower().endswith(".mov"):
            return "video/quicktime"
        return "video/mp4"
    return ct


def fetch_existing_autowini_ids(api: ApiClient) -> set[str]:
    """Find Autowini listing IDs already stored in Avtoline descriptions."""
    found: set[str] = set()
    page = 0
    while True:
        payload = api.list_admin_cars(page=page, size=100)
        content = payload.get("content") or []
        if not content:
            break
        for car in content:
            description = car.get("description") or ""
            for match in AUTOWINI_ID_RE.findall(description):
                found.add(match.upper())
        if payload.get("last", True):
            break
        page += 1
    return found


def upload_images(api: ApiClient, listing: AutowiniListing, scrape_delay: float) -> list[str]:
    image_urls = dedupe_image_urls(listing.image_urls)
    if not image_urls:
        raise RuntimeError("No photos to upload")

    def upload_one(index: int, image_url: str) -> tuple[int, str]:
        try:
            content, content_type = fetch_bytes(image_url, 0, referer=MOBILE_BASE)
        except urllib.error.HTTPError as exc:
            raise RuntimeError(f"photo {index} HTTP {exc.code}") from exc
        content_type = normalize_image_content_type(content_type, image_url)
        ext = ".jpg"
        if "png" in content_type:
            ext = ".png"
        elif "webp" in content_type:
            ext = ".webp"
        filename = f"autowini-{listing.listing_id}-{index}{ext}"
        presign = api.presign(filename, content_type, len(content), media_type="IMAGE")
        api.upload(presign["uploadUrl"], content, content_type)
        return index, presign["publicUrl"]

    results: dict[int, str] = {}
    workers = min(IMAGE_UPLOAD_WORKERS, len(image_urls))
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = {
            pool.submit(upload_one, index, image_url): index
            for index, image_url in enumerate(image_urls, start=1)
        }
        for future in as_completed(futures):
            index = futures[future]
            try:
                uploaded_index, public_url = future.result()
                results[uploaded_index] = public_url
                print(f"    uploaded photo {uploaded_index}/{len(image_urls)}")
            except RuntimeError as exc:
                print(f"    skipped photo {index}: {exc}")

    if not results:
        raise RuntimeError("No photos could be downloaded or uploaded")
    return [results[index] for index in sorted(results)]


def download_url_to_file(url: str, dest: Path, delay: float, referer: str | None = None) -> None:
    time.sleep(delay)
    headers = {"User-Agent": USER_AGENT}
    if referer:
        headers["Referer"] = referer
    req = urllib.request.Request(url, headers=headers)
    downloaded = 0
    with urllib.request.urlopen(req, timeout=600) as resp, dest.open("wb") as out:
        while True:
            chunk = resp.read(1024 * 1024)
            if not chunk:
                break
            out.write(chunk)
            downloaded += len(chunk)
            if downloaded % (50 * 1024 * 1024) < len(chunk):
                print(f"    downloaded {downloaded / (1024 * 1024):.0f} MB...")


def _ffmpeg_headers_arg() -> str:
    return f"Referer: {MOBILE_BASE}\r\nUser-Agent: {USER_AGENT}\r\n"


def _run_ffmpeg_to_file(input_args: list[str], dest: Path, max_bytes: int) -> None:
    if shutil.which("ffmpeg") is None:
        raise RuntimeError("ffmpeg is required to compress large Autowini videos")

    profiles = [
        ["-vf", "scale='min(854,iw)':-2", "-crf", "30", "-preset", "veryfast"],
        ["-vf", "scale='min(640,iw)':-2", "-crf", "32", "-preset", "veryfast"],
        ["-vf", "scale='min(480,iw)':-2", "-crf", "34", "-preset", "ultrafast"],
    ]
    last_size = 0
    for index, profile in enumerate(profiles, start=1):
        if dest.exists():
            dest.unlink()
        cmd = [
            "ffmpeg",
            "-y",
            *input_args,
            *profile,
            "-c:v",
            "libx264",
            "-c:a",
            "aac",
            "-b:a",
            "64k",
            "-movflags",
            "+faststart",
            "-fs",
            str(max_bytes),
            str(dest),
        ]
        print(f"    compressing video (pass {index}/{len(profiles)})...")
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode != 0 and not dest.exists():
            raise RuntimeError(result.stderr[-500:] or "ffmpeg failed")
        if not dest.exists():
            raise RuntimeError("ffmpeg did not produce output")
        last_size = dest.stat().st_size
        print(f"    compressed size: {last_size / (1024 * 1024):.1f} MB")
        if last_size <= max_bytes:
            return
    raise RuntimeError(
        f"Could not compress video below {max_bytes / (1024 * 1024):.0f} MB (got {last_size / (1024 * 1024):.1f} MB)"
    )


def compress_video_file(source: Path, dest: Path, max_bytes: int) -> None:
    _run_ffmpeg_to_file(["-i", str(source)], dest, max_bytes)


def transcode_video_from_url(source_url: str, dest: Path, max_bytes: int) -> None:
    _run_ffmpeg_to_file(["-headers", _ffmpeg_headers_arg(), "-i", source_url], dest, max_bytes)


def prepare_video_file(source_url: str, listing_id: str, delay: float) -> tuple[Path, tempfile.TemporaryDirectory]:
    """Stream-transcode Autowini MP4 when possible; fall back to download + compress."""
    tmp = tempfile.TemporaryDirectory(prefix=f"autowini-{listing_id}-")
    raw_path = Path(tmp.name) / "source.mp4"
    out_path = Path(tmp.name) / "upload.mp4"

    print("    transcoding video (ffmpeg stream)...")
    try:
        transcode_video_from_url(source_url, out_path, TARGET_VIDEO_BYTES)
        return out_path, tmp
    except RuntimeError as exc:
        print(f"    stream transcode failed ({exc}); downloading source...")

    download_url_to_file(source_url, raw_path, delay, referer=MOBILE_BASE)
    raw_size = raw_path.stat().st_size
    print(f"    source video: {raw_size / (1024 * 1024):.1f} MB")
    if raw_size <= TARGET_VIDEO_BYTES:
        return raw_path, tmp

    print("    video exceeds limit — compressing downloaded file...")
    compress_video_file(raw_path, out_path, TARGET_VIDEO_BYTES)
    return out_path, tmp


def upload_video(api: ApiClient, listing: AutowiniListing, delay: float) -> str | None:
    if not listing.video_url:
        return None
    if "youtube.com" in listing.video_url or "youtu.be" in listing.video_url:
        print("    skipping YouTube URL (not a direct MP4 upload)")
        return None

    tmp: tempfile.TemporaryDirectory | None = None
    try:
        video_path, tmp = prepare_video_file(listing.video_url, listing.listing_id, delay)
        content = video_path.read_bytes()
        if len(content) > MAX_VIDEO_BYTES:
            print(f"    skipped video ({len(content) / (1024 * 1024):.1f} MB still exceeds limit)")
            return None

        content_type = normalize_video_content_type("video/mp4", listing.video_url)
        filename = f"autowini-{listing.listing_id}.mp4"
        presign = api.presign(filename, content_type, len(content), media_type="VIDEO")
        api.upload(presign["uploadUrl"], content, content_type)
        print(f"    uploaded video ({len(content) / (1024 * 1024):.1f} MB)")
        return presign["publicUrl"]
    except (RuntimeError, urllib.error.URLError, urllib.error.HTTPError, OSError) as exc:
        print(f"    skipped video: {exc}")
        return None
    finally:
        if tmp is not None:
            tmp.cleanup()


def listing_to_payload(
    listing: AutowiniListing,
    image_urls: list[str],
    video_url: str | None,
) -> dict[str, Any]:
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
        "country": "KR",
        "description": listing.description,
        "imageUrls": image_urls,
    }
    if listing.body_type:
        payload["bodyType"] = listing.body_type
    if video_url:
        payload["videoUrl"] = video_url
    return payload


def find_autowini_item(
    listing_id: str,
    delay: float,
    country_code: str,
    max_pages: int = 10,
) -> dict[str, Any] | None:
    for page in range(1, max_pages + 1):
        items, _ = fetch_listing_page(page, 20, delay, country_code)
        for item in items:
            if str(item.get("listingId")) == listing_id:
                return item
    return None


def car_response_to_update_payload(
    car: dict[str, Any],
    image_urls: list[str],
    video_url: str | None,
) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "make": car["make"],
        "model": car["model"],
        "year": car["year"],
        "price": float(car["price"]),
        "mileage": car["mileage"],
        "color": car["color"],
        "fuelType": car["fuelType"],
        "transmission": car["transmission"],
        "condition": car["condition"],
        "location": car.get("location") or "S.Korea",
        "country": car.get("country") or "KR",
        "description": car.get("description"),
        "imageUrls": image_urls,
    }
    if car.get("bodyType"):
        payload["bodyType"] = car["bodyType"]
    if car.get("vin"):
        payload["vin"] = car["vin"]
    if car.get("engineSize") is not None:
        payload["engineSize"] = car["engineSize"]
    if car.get("horsepower") is not None:
        payload["horsepower"] = car["horsepower"]
    if car.get("doors") is not None:
        payload["doors"] = car["doors"]
    if car.get("seats") is not None:
        payload["seats"] = car["seats"]
    if video_url:
        payload["videoUrl"] = video_url
    return payload


def repair_duplicate_media(api: ApiClient, car_id: int) -> bool:
    print(f"\nRepairing duplicate media on car #{car_id}...")
    car = api.get_public_car(car_id)
    media = car.get("media") or []
    image_rows = [m for m in media if m.get("mediaType") == "IMAGE"]
    image_urls = dedupe_image_urls([m["url"] for m in sorted(image_rows, key=lambda m: m.get("displayOrder") or 0)])
    video_rows = [m for m in media if m.get("mediaType") == "VIDEO"]
    video_url = video_rows[0]["url"] if video_rows else None

    if len(image_urls) == len(image_rows):
        print("  no duplicate images found")
        return False

    payload = car_response_to_update_payload(car, image_urls, video_url)
    api.update_car(car_id, payload)
    if car.get("status") == "ACTIVE":
        api.approve_car(car_id)
    print(f"  fixed: {len(image_rows)} -> {len(image_urls)} images")
    return True


def patch_car_video(
    api: ApiClient,
    car_id: int,
    listing_id: str,
    delay: float,
    country_code: str,
    usd_rate: Decimal,
    max_images: int,
) -> bool:
    print(f"\nPatching video for car #{car_id} (Autowini {listing_id})...")
    car = api.get_public_car(car_id)
    media = car.get("media") or []
    image_urls = dedupe_image_urls([
        m["url"]
        for m in sorted(
            [m for m in media if m.get("mediaType") == "IMAGE"],
            key=lambda m: m.get("displayOrder") or 0,
        )
    ])
    if not image_urls:
        print("  failed: car has no images", file=sys.stderr)
        return False

    item = find_autowini_item(listing_id, delay, country_code)
    if not item:
        print(f"  failed: Autowini listing {listing_id} not found", file=sys.stderr)
        return False

    listing = item_to_listing(item, delay, usd_rate, max_images, require_video=False)
    if listing is None or not listing.video_url:
        print(f"  failed: no video URL for {listing_id}", file=sys.stderr)
        return False

    uploaded_video = upload_video(api, listing, delay)
    if not uploaded_video:
        return False

    payload = car_response_to_update_payload(car, image_urls, uploaded_video)
    api.update_car(car_id, payload)
    api.approve_car(car_id)
    print(f"  updated car #{car_id} with video and re-approved")
    return True


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=5)
    parser.add_argument("--max-images", type=int, default=8)
    parser.add_argument("--page-start", type=int, default=1, help="Autowini pageOffset (1-based)")
    parser.add_argument("--pages", type=int, default=8, help="Pages to scan")
    parser.add_argument("--page-size", type=int, default=20, help="Items per API page")
    parser.add_argument("--delay", type=float, default=0.2)
    parser.add_argument("--api-base", default=os.getenv("CARS_API_URL", DEFAULT_API_BASE))
    parser.add_argument("--email", default=os.getenv("CARS_ADMIN_EMAIL"))
    parser.add_argument("--password", default=os.getenv("CARS_ADMIN_PASSWORD"))
    parser.add_argument("--usd-to-azn", type=Decimal, default=DEFAULT_USD_TO_AZN)
    parser.add_argument("--country-code", default=os.getenv("AUTOWINI_COUNTRY_CODE", DEFAULT_COUNTRY))
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--skip-approve", action="store_true")
    parser.add_argument("--require-video", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--no-video-upload", action="store_true")
    parser.add_argument("--skip-existing", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument(
        "--repair-duplicate-media",
        action="append",
        type=int,
        metavar="CAR_ID",
        help="Remove duplicate image rows on an existing car (e.g. --repair-duplicate-media 54)",
    )
    parser.add_argument(
        "--patch-video",
        action="append",
        metavar="CAR_ID:LISTING_ID",
        help="Attach compressed video to an existing car, e.g. 54:IC5073458",
    )
    args = parser.parse_args()

    if args.repair_duplicate_media:
        if not args.email or not args.password:
            print(
                "Set CARS_ADMIN_EMAIL and CARS_ADMIN_PASSWORD (or pass --email / --password).",
                file=sys.stderr,
            )
            return 1
        api = ApiClient(args.api_base)
        print(f"Logging in to {args.api_base} as {args.email}...")
        api.login(args.email, args.password)
        ok = 0
        for car_id in args.repair_duplicate_media:
            if repair_duplicate_media(api, car_id):
                ok += 1
        print(f"\nDone — repaired {ok}/{len(args.repair_duplicate_media)} cars.")
        return 0 if ok else 1

    if args.patch_video:
        if not args.email or not args.password:
            print(
                "Set CARS_ADMIN_EMAIL and CARS_ADMIN_PASSWORD (or pass --email / --password).",
                file=sys.stderr,
            )
            return 1
        api = ApiClient(args.api_base)
        print(f"Logging in to {args.api_base} as {args.email}...")
        api.login(args.email, args.password)
        ok = 0
        for entry in args.patch_video:
            try:
                car_id_str, listing_id = entry.split(":", 1)
                if patch_car_video(
                    api,
                    int(car_id_str),
                    listing_id.strip(),
                    args.delay,
                    args.country_code,
                    args.usd_to_azn,
                    args.max_images,
                ):
                    ok += 1
            except ValueError as exc:
                print(f"  invalid --patch-video entry {entry!r}: {exc}", file=sys.stderr)
        print(f"\nDone — patched {ok}/{len(args.patch_video)} cars.")
        return 0 if ok else 1

    if args.max_images < 1 or args.max_images > 20:
        parser.error("--max-images must be between 1 and 20")
    if args.limit < 1:
        parser.error("--limit must be at least 1")
    if args.page_start < 1:
        parser.error("--page-start must be >= 1 (Autowini uses 1-based pageOffset)")

    print(
        f"Scanning Autowini cars API (pageOffset {args.page_start}..{args.page_start + args.pages - 1})..."
    )
    parsed = collect_listings(
        limit=args.limit,
        page_start=args.page_start,
        pages=args.pages,
        page_size=args.page_size,
        delay=args.delay,
        country_code=args.country_code,
        usd_rate=args.usd_to_azn,
        max_images=args.max_images,
        require_video=args.require_video,
    )

    if not parsed:
        print("No listings matched filters.", file=sys.stderr)
        return 1

    print(f"\nParsed {len(parsed)} listings.")
    if args.dry_run:
        for listing in parsed:
            print(
                f"  {listing.listing_id}: {listing.make} {listing.model} — "
                f"{len(listing.image_urls)} photos, video={'yes' if listing.video_url else 'no'}"
            )
        print("\nDry run complete.")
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

    existing_ids: set[str] = set()
    if args.skip_existing:
        existing_ids = fetch_existing_autowini_ids(api)
        if existing_ids:
            print(f"Skipping {len(existing_ids)} Autowini listing(s) already in Avtoline.")

    imported = 0
    skipped = 0
    for listing in parsed:
        listing_key = listing.listing_id.upper()
        if args.skip_existing and listing_key in existing_ids:
            print(f"\nSkipping Autowini #{listing.listing_id} — already imported")
            skipped += 1
            continue

        print(f"\nImporting Autowini #{listing.listing_id}: {listing.make} {listing.model}")
        try:
            uploaded_video = None
            if not args.no_video_upload:
                uploaded_video = upload_video(api, listing, args.delay)
            if args.require_video and not args.no_video_upload and not uploaded_video:
                raise RuntimeError("video upload failed — listing skipped (use --no-require-video to allow photos-only)")

            uploaded_images = upload_images(api, listing, args.delay)
            payload = listing_to_payload(listing, uploaded_images, uploaded_video)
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

    print(f"\nDone — imported {imported}/{len(parsed)} listings ({skipped} skipped as existing).")
    print("Open http://localhost:3000 to verify.")
    return 0 if imported else 1


if __name__ == "__main__":
    raise SystemExit(main())
