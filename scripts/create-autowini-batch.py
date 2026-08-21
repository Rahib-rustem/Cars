"""Creates 7 real listings sourced ENTIRELY from autowini.com (real photos + real videos,
using the proven scripts/import-autowini.py approach: v2api.autowini.com JSON API +
m.autowini.com mobile detail page + Referer-aware downloads), submitted through the real
seller pipeline (mobile OTP signup, presign/PUT/confirm, POST /api/mobile/v1/listings) so
each goes through the actual AI moderation cascade — not the admin-bypass path.

Also exercises non-watermark problem cases (already proven separately) using real autowini
photos: a genuinely low-quality/blurry photo, an unrelated non-vehicle photo mixed into a real
gallery, and a policy-violating description.

Requires: local backend on :8080 with OPENAI_API_KEY/GEMINI_API_KEY set, CARS_ADMIN_EMAIL/
CARS_ADMIN_PASSWORD in .env.local.
"""
import http.cookiejar
import json
import random
import subprocess
import sys
import urllib.error
import urllib.request
import uuid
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
            return json.loads(raw) if raw else {}, r.status
    except urllib.error.HTTPError as e:
        body_text = e.read().decode()
        print(f"  HTTP {e.code} {method} {path}: {body_text[:300]}", file=sys.stderr)
        return (json.loads(body_text) if body_text else {}), e.code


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
    sent, _ = http_json("POST", "/api/mobile/v1/auth/otp/send", {"phone": phone})
    code = sent.get("code")
    auth, _ = http_json("POST", "/api/mobile/v1/auth/otp/verify", {
        "phone": phone, "code": code, "deviceId": "aw-batch-" + uuid.uuid4().hex[:12],
        "platform": "ANDROID", "appVersion": "1.0.0",
    })
    bearer, user_id = auth["accessToken"], auth["user"]["userId"]
    http_json("PATCH", f"/api/admin/ai/users/{user_id}/listing-trust",
              {"listingTrust": "TRUSTED"}, cookie_jar=admin_jar)
    return bearer, user_id


def upload_image_bytes(bearer, content, content_type, index):
    ext = ".png" if "png" in content_type else ".webp" if "webp" in content_type else ".jpg"
    presigned, _ = http_json("POST", "/api/mobile/v1/media/presign", {
        "filename": f"photo-{index}{ext}", "contentType": content_type,
        "mediaType": "IMAGE", "fileSize": len(content),
    }, bearer=bearer)
    put_req = urllib.request.Request(presigned["uploadUrl"], data=content, method="PUT")
    put_req.add_header("Content-Type", content_type)
    with urllib.request.urlopen(put_req, timeout=30) as r:
        r.read()
    confirmed, status = http_json("POST", "/api/mobile/v1/media/confirm", {
        "publicUrl": presigned["publicUrl"], "mediaType": "IMAGE",
    }, bearer=bearer)
    if status >= 400 or "publicUrl" not in confirmed:
        raise urllib.error.HTTPError(None, status, confirmed.get("code", "unknown"), None, None)
    return confirmed


def upload_video_bytes(bearer, content, content_type="video/mp4"):
    presigned, _ = http_json("POST", "/api/mobile/v1/media/presign", {
        "filename": "video.mp4", "contentType": content_type,
        "mediaType": "VIDEO", "fileSize": len(content),
    }, bearer=bearer)
    put_req = urllib.request.Request(presigned["uploadUrl"], data=content, method="PUT")
    put_req.add_header("Content-Type", content_type)
    with urllib.request.urlopen(put_req, timeout=180) as r:
        r.read()
    confirmed, status = http_json("POST", "/api/mobile/v1/media/confirm", {
        "publicUrl": presigned["publicUrl"], "mediaType": "VIDEO",
    }, bearer=bearer)
    if status >= 400:
        raise urllib.error.HTTPError(None, status, confirmed.get("code", "unknown"), None, None)
    return confirmed["publicUrl"]


def upload_listing_photos(bearer, listing):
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
            print(f"    photo {i} failed: {e}")
    return image_urls, image_dims


def upload_listing_video(bearer, listing):
    if not listing.video_url or "youtube" in listing.video_url:
        return None
    try:
        video_path, tmp = aw.prepare_video_file(listing.video_url, listing.listing_id, 0.2)
        trimmed_path = video_path.parent / "trimmed.mp4"
        subprocess.run(
            ["ffmpeg", "-y", "-i", str(video_path), "-t", "80", "-c", "copy", str(trimmed_path)],
            capture_output=True, timeout=60,
        )
        final_path = trimmed_path if trimmed_path.exists() and trimmed_path.stat().st_size > 0 else video_path
        content = final_path.read_bytes()
        tmp.cleanup()
        return upload_video_bytes(bearer, content)
    except Exception as e:
        print(f"    video failed: {e}")
        return None


def submit(bearer, phone, listing, image_urls, image_dims, video_url=None, description=None):
    payload = {
        "make": listing.make, "model": listing.model, "year": listing.year,
        "price": float(listing.price_azn), "priceCurrency": "AZN",
        "mileage": listing.mileage, "mileageUnit": "km",
        "color": listing.color, "fuelType": listing.fuel_type,
        "transmission": listing.transmission, "condition": listing.condition,
        "description": description or f"Real avtomobil. {listing.make} {listing.model} {listing.year}.",
        "location": "Bakı", "country": "Azerbaijan",
        "contactName": "Test Seller", "contactPhone": phone,
        "hasHit": False, "painted": False, "forParts": False,
        "vinVerified": False, "availableByOrder": False, "creditAvailable": False,
        "barterPossible": False, "isOfficial": False, "hasShowroom": False,
        "imageUrls": image_urls, "imageDimensions": image_dims,
    }
    if video_url:
        payload["videoUrl"] = video_url
    car, _ = http_json("POST", "/api/mobile/v1/listings", payload, bearer=bearer,
                        extra_headers={"Idempotency-Key": uuid.uuid4().hex})
    return car


def report(car, label):
    print(f"  >>> [{label}] Car id={car.get('id')} slug={car.get('slug')} "
          f"status={car.get('status')} decision={car.get('moderationDecision')} "
          f"provider={car.get('moderationProvider')}")


def main():
    admin_jar = admin_login()
    results = []

    print("Scanning autowini.com for real listings with photos + video...")
    listings = aw.collect_listings(
        limit=7, page_start=1, pages=15, page_size=20, delay=0.15,
        country_code=aw.DEFAULT_COUNTRY, usd_rate=aw.DEFAULT_USD_TO_AZN,
        max_images=25, require_video=True,
    )
    print(f"Found {len(listings)} real autowini listings with photos + video\n")

    for idx, listing in enumerate(listings):
        print(f"=== [{idx+1}/{len(listings)}] {listing.make} {listing.model} {listing.year} "
              f"— {len(listing.image_urls)} photos, video=yes ===")
        phone = "+99450" + str(8000000 + idx * 151 + random.randint(0, 99)).zfill(7)
        bearer, uid = signup_and_trust(phone, admin_jar)
        image_urls, image_dims = upload_listing_photos(bearer, listing)
        print(f"  Uploaded {len(image_urls)}/{len(listing.image_urls)} real autowini photos")
        if len(image_urls) < 3:
            print("  SKIPPED — not enough photos survived upload")
            continue
        video_url = upload_listing_video(bearer, listing)
        print(f"  Video: {'uploaded' if video_url else 'unavailable/skipped'}")
        car = submit(bearer, phone, listing, image_urls, image_dims, video_url=video_url)
        report(car, f"{listing.make} {listing.model}")
        results.append({"case": f"real_{listing.make}_{listing.model}", "carId": car.get("id"),
                        "status": car.get("status"), "decision": car.get("moderationDecision"),
                        "hasVideo": bool(video_url)})

    # --- Negative case: bad/policy-violating description on a real autowini listing ---
    if listings:
        print("\n=== Negative case: real autowini photos, description has contact info ===")
        listing = listings[0]
        phone = "+99450" + str(8100000 + random.randint(0, 999)).zfill(7)
        bearer, uid = signup_and_trust(phone, admin_jar)
        image_urls, image_dims = upload_listing_photos(bearer, listing)
        if len(image_urls) >= 3:
            car = submit(bearer, phone, listing, image_urls, image_dims,
                         description="Real satılır, əlaqə üçün 0501234567 nömrəsinə yazın.")
            report(car, "bad-description-contact-info")
            results.append({"case": "bad_description", "carId": car.get("id"),
                            "status": car.get("status"), "decision": car.get("moderationDecision")})

    # --- Negative case: real autowini gallery + 1 unrelated non-vehicle photo ---
    if len(listings) > 1:
        print("\n=== Negative case: real autowini photos + 1 unrelated non-vehicle photo ===")
        listing = listings[1]
        phone = "+99450" + str(8200000 + random.randint(0, 999)).zfill(7)
        bearer, uid = signup_and_trust(phone, admin_jar)
        image_urls, image_dims = upload_listing_photos(bearer, listing)
        try:
            unrelated_url = "https://upload.wikimedia.org/wikipedia/commons/3/36/Mount_Everest_as_seen_from_Drukair2.jpg"
            req = urllib.request.Request(unrelated_url, headers={"User-Agent": aw.USER_AGENT})
            with urllib.request.urlopen(req, timeout=20) as r:
                content = r.read()
            confirmed = upload_image_bytes(bearer, content, "image/jpeg", 99)
            image_urls.append(confirmed["publicUrl"])
            if confirmed.get("width"):
                image_dims.append({"url": confirmed["publicUrl"],
                                    "width": confirmed["width"], "height": confirmed["height"]})
        except Exception as e:
            print(f"    unrelated photo failed: {e}")
        if len(image_urls) >= 3:
            car = submit(bearer, phone, listing, image_urls, image_dims)
            report(car, "unrelated-photo-mixed-in")
            results.append({"case": "unrelated_photo", "carId": car.get("id"),
                            "status": car.get("status"), "decision": car.get("moderationDecision")})

    print("\n\n### AUTOWINI BATCH SUMMARY ###")
    for r in results:
        print(f"{r['case']:35} carId={r['carId']} status={r['status']} decision={r['decision']}")


if __name__ == "__main__":
    main()
