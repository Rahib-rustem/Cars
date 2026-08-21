"""Fetches ONE real autowini.com listing (real photos + real video, matching make/model) using
the proven scraping approach already built in scripts/import-autowini.py (v2api.autowini.com
JSON API + m.autowini.com mobile detail page + Referer-aware image/video downloads — the
www.autowini.com desktop page blocks scripted access, this path does not), then submits it
through the REAL seller pipeline (mobile OTP signup, presign/PUT/confirm upload,
POST /api/mobile/v1/listings) so it goes through the actual AI moderation cascade — unlike
import-autowini.py's own --limit mode, which creates+approves directly via the admin API and
bypasses moderation entirely.

Requires: local backend on :8080 with OPENAI_API_KEY/GEMINI_API_KEY set, CARS_ADMIN_EMAIL/
CARS_ADMIN_PASSWORD in .env.local.
"""
import http.cookiejar
import json
import random
import sys
import urllib.error
import urllib.request
import uuid
from decimal import Decimal
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
API = "http://localhost:8080"

sys.path.insert(0, str(REPO / "scripts"))
import importlib.util
spec = importlib.util.spec_from_file_location("aw", str(REPO / "scripts/import-autowini.py"))
aw = importlib.util.module_from_spec(spec)
sys.modules["aw"] = aw
spec.loader.exec_module(aw)


def http_json(method, path, body=None, bearer=None, cookie_jar=None, extra_headers=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(API + path, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if bearer:
        req.add_header("Authorization", f"Bearer {bearer}")
    if cookie_jar is not None:
        for c in cookie_jar:
            if c.name == "XSRF-TOKEN":
                req.add_header("X-XSRF-TOKEN", c.value)
    for k, v in (extra_headers or {}).items():
        req.add_header(k, v)
    opener = (urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cookie_jar))
              if cookie_jar is not None else urllib.request.build_opener())
    try:
        with opener.open(req, timeout=30) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        print(f"  HTTP {e.code} {method} {path}: {e.read().decode()[:400]}", file=sys.stderr)
        raise


def admin_login():
    admin_email = admin_password = None
    for line in (REPO / ".env.local").read_text().splitlines():
        if line.startswith("CARS_ADMIN_EMAIL="):
            admin_email = line.split("=", 1)[1].strip()
        if line.startswith("CARS_ADMIN_PASSWORD="):
            admin_password = line.split("=", 1)[1].strip()
    jar = http.cookiejar.CookieJar()
    http_json("GET", "/api/auth/csrf", cookie_jar=jar)
    http_json("POST", "/api/auth/login", {"email": admin_email, "password": admin_password}, cookie_jar=jar)
    print(f"Admin logged in as {admin_email}")
    return jar


def signup_and_trust(phone, admin_jar):
    sent = http_json("POST", "/api/mobile/v1/auth/otp/send", {"phone": phone})
    code = sent.get("code")
    auth = http_json("POST", "/api/mobile/v1/auth/otp/verify", {
        "phone": phone, "code": code, "deviceId": "autowini-real-" + uuid.uuid4().hex[:12],
        "platform": "ANDROID", "appVersion": "1.0.0",
    })
    bearer, user_id = auth["accessToken"], auth["user"]["userId"]
    http_json("PATCH", f"/api/admin/ai/users/{user_id}/listing-trust",
              {"listingTrust": "TRUSTED"}, cookie_jar=admin_jar)
    return bearer, user_id


def upload_image_bytes(bearer, content, content_type, index):
    ext = ".png" if "png" in content_type else ".webp" if "webp" in content_type else ".jpg"
    presigned = http_json("POST", "/api/mobile/v1/media/presign", {
        "filename": f"photo-{index}{ext}", "contentType": content_type,
        "mediaType": "IMAGE", "fileSize": len(content),
    }, bearer=bearer)
    put_req = urllib.request.Request(presigned["uploadUrl"], data=content, method="PUT")
    put_req.add_header("Content-Type", content_type)
    with urllib.request.urlopen(put_req, timeout=30) as r:
        r.read()
    return http_json("POST", "/api/mobile/v1/media/confirm", {
        "publicUrl": presigned["publicUrl"], "mediaType": "IMAGE",
    }, bearer=bearer)


def upload_video_bytes(bearer, content, content_type):
    presigned = http_json("POST", "/api/mobile/v1/media/presign", {
        "filename": "video.mp4", "contentType": content_type,
        "mediaType": "VIDEO", "fileSize": len(content),
    }, bearer=bearer)
    put_req = urllib.request.Request(presigned["uploadUrl"], data=content, method="PUT")
    put_req.add_header("Content-Type", content_type)
    with urllib.request.urlopen(put_req, timeout=180) as r:
        r.read()
    confirmed = http_json("POST", "/api/mobile/v1/media/confirm", {
        "publicUrl": presigned["publicUrl"], "mediaType": "VIDEO",
    }, bearer=bearer)
    return confirmed["publicUrl"]


def main():
    admin_jar = admin_login()

    print("Scanning autowini.com for a listing with real photos + real video...")
    listings = aw.collect_listings(
        limit=1, page_start=1, pages=15, page_size=20, delay=0.2,
        country_code=aw.DEFAULT_COUNTRY, usd_rate=aw.DEFAULT_USD_TO_AZN,
        max_images=25, require_video=True,
    )
    if not listings:
        print("No autowini listing with both photos and video found.")
        return
    listing = listings[0]
    print(f"\nSelected: {listing.make} {listing.model} {listing.year} — "
          f"{len(listing.image_urls)} photos, video={'yes' if listing.video_url else 'no'}")

    phone = "+99450" + str(7950000 + random.randint(0, 999)).zfill(7)
    bearer, user_id = signup_and_trust(phone, admin_jar)
    print(f"Seller created + TRUSTED: userId={user_id} phone={phone}")

    image_urls, image_dims = [], []
    for i, src in enumerate(listing.image_urls, start=1):
        try:
            content, content_type = aw.fetch_bytes(src, 0, referer=aw.MOBILE_BASE)
            content_type = aw.normalize_image_content_type(content_type, src)
            confirmed = upload_image_bytes(bearer, content, content_type, i)
            image_urls.append(confirmed["publicUrl"])
            if confirmed.get("width"):
                image_dims.append({"url": confirmed["publicUrl"],
                                    "width": confirmed["width"], "height": confirmed["height"]})
        except Exception as e:
            print(f"  photo {i} failed: {e}")
    print(f"Uploaded {len(image_urls)}/{len(listing.image_urls)} real autowini photos")

    video_url = None
    if listing.video_url and "youtube" not in listing.video_url:
        try:
            video_path, tmp = aw.prepare_video_file(listing.video_url, listing.listing_id, 0.2)
            # Backend caps listing videos at 90s — real autowini walkarounds often run longer,
            # so trim to the first 80s (still a real, unmodified excerpt of the real video).
            import subprocess
            trimmed_path = video_path.parent / "trimmed.mp4"
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(video_path), "-t", "80", "-c", "copy", str(trimmed_path)],
                capture_output=True, timeout=60,
            )
            final_path = trimmed_path if trimmed_path.exists() and trimmed_path.stat().st_size > 0 else video_path
            content = final_path.read_bytes()
            tmp.cleanup()
            video_url = upload_video_bytes(bearer, content, "video/mp4")
            print(f"Uploaded real autowini video, trimmed to 80s ({len(content) / (1024*1024):.1f} MB)")
        except Exception as e:
            print(f"  video failed: {e}")

    if len(image_urls) < 3:
        print("Not enough photos survived upload — aborting submission.")
        return

    payload = {
        "make": listing.make, "model": listing.model, "year": listing.year,
        "price": float(listing.price_azn), "priceCurrency": "AZN",
        "mileage": listing.mileage, "mileageUnit": "km",
        "color": listing.color, "fuelType": listing.fuel_type,
        "transmission": listing.transmission, "condition": listing.condition,
        "description": f"Real avtomobil, real şəkil və video ilə. {listing.make} {listing.model} {listing.year}.",
        "location": "Bakı", "country": "Azerbaijan",
        "contactName": "Test Seller", "contactPhone": phone,
        "hasHit": False, "painted": False, "forParts": False,
        "vinVerified": False, "availableByOrder": False, "creditAvailable": False,
        "barterPossible": False, "isOfficial": False, "hasShowroom": False,
        "imageUrls": image_urls, "imageDimensions": image_dims,
    }
    if video_url:
        payload["videoUrl"] = video_url

    car = http_json("POST", "/api/mobile/v1/listings", payload, bearer=bearer,
                     extra_headers={"Idempotency-Key": uuid.uuid4().hex})
    print(f"\n>>> Car id={car.get('id')} slug={car.get('slug')} status={car.get('status')} "
          f"decision={car.get('moderationDecision')} provider={car.get('moderationProvider')}")


if __name__ == "__main__":
    main()
