"""Final sweep of real-listing-creation edge cases requested for full moderation coverage:
1. UNTRUSTED seller + a clean, correctly-labeled real listing — AI should approve, but the
   listing must stay PENDING_REVIEW (never auto-publish) since the seller isn't trusted.
2. Duplicate photo — the exact same real photo uploaded twice in one listing (deterministic
   RULES-stage DUPLICATE_IMAGES rejection).
3. Price outlier — a real luxury car priced absurdly low for its make/model/year (REVIEW at
   the price_outlier stage, never auto-rejected).
4. Too many photos — submitting more than the platform's MAX_IMAGES=25 in one request
   (rejected at the API request-validation layer, before moderation ever runs).

Requires: local backend on :8080 with OPENAI_API_KEY/GEMINI_API_KEY set, CARS_ADMIN_EMAIL/
CARS_ADMIN_PASSWORD in .env.local.
"""
import http.cookiejar
import json
import random
import re
import sys
import time
import urllib.error
import urllib.request
import uuid
from decimal import Decimal
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
API = "http://localhost:8080"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"

sys.path.insert(0, str(REPO / "scripts"))
import importlib.util
spec = importlib.util.spec_from_file_location("imp_ext", str(REPO / "scripts/import-external-listings.py"))
imp = importlib.util.module_from_spec(spec)
sys.modules["imp_ext"] = imp
spec.loader.exec_module(imp)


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
        return json.loads(body_text) if body_text else {}, e.code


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


def signup(phone):
    sent, _ = http_json("POST", "/api/mobile/v1/auth/otp/send", {"phone": phone})
    code = sent.get("code")
    auth, _ = http_json("POST", "/api/mobile/v1/auth/otp/verify", {
        "phone": phone, "code": code, "deviceId": "final-sweep-" + uuid.uuid4().hex[:12],
        "platform": "ANDROID", "appVersion": "1.0.0",
    })
    return auth["accessToken"], auth["user"]["userId"]


def trust(user_id, admin_jar):
    http_json("PATCH", f"/api/admin/ai/users/{user_id}/listing-trust",
              {"listingTrust": "TRUSTED"}, cookie_jar=admin_jar)


def upload_image_bytes(bearer, photo_bytes, index):
    presigned, _ = http_json("POST", "/api/mobile/v1/media/presign", {
        "filename": f"photo-{index}.jpg", "contentType": "image/jpeg",
        "mediaType": "IMAGE", "fileSize": len(photo_bytes),
    }, bearer=bearer)
    put_req = urllib.request.Request(presigned["uploadUrl"], data=photo_bytes, method="PUT")
    put_req.add_header("Content-Type", "image/jpeg")
    with urllib.request.urlopen(put_req, timeout=30) as r:
        r.read()
    confirmed, status = http_json("POST", "/api/mobile/v1/media/confirm", {
        "publicUrl": presigned["publicUrl"], "mediaType": "IMAGE",
    }, bearer=bearer)
    if status >= 400 or "publicUrl" not in confirmed:
        raise urllib.error.HTTPError(None, status, confirmed.get("code", "unknown"), None, None)
    return confirmed


def upload_image_url(bearer, src_url, index):
    req = urllib.request.Request(src_url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=20) as r:
        photo_bytes = r.read()
    return upload_image_bytes(bearer, photo_bytes, index)


def fetch_turbo_photos(url):
    html = imp.fetch_html(url, delay=0.5)
    meta = imp.parse_meta(html)
    props = imp.parse_properties(html)
    price = int(imp.parse_price_azn(html, meta, Decimal("1.7")))
    make, model = props.get("Marka", "Unknown"), props.get("Model", "Unknown")
    year = int(props.get("Buraxılış ili", 2024))
    mileage = int(re.sub(r"[^\d]", "", props.get("Yürüş", "0 km")) or 0)
    color = props.get("Rəng", "Ağ")
    photos = sorted(set(re.findall(
        r'https://turbo\.azstatic\.com/uploads/full/[^"\']+\.(?:jpg|jpeg|png)', html)))
    return make, model, year, price, mileage, color, photos


def submit(bearer, phone, make, model, year, price, mileage, color, image_urls, image_dims):
    payload = {
        "make": make, "model": model, "year": year, "price": price,
        "priceCurrency": "AZN", "mileage": mileage, "mileageUnit": "km",
        "color": color, "fuelType": "GASOLINE", "transmission": "AUTOMATIC",
        "condition": "USED",
        "description": f"Səliqəli saxlanılıb. {make} {model} {year}.",
        "location": "Bakı", "country": "Azerbaijan",
        "contactName": "Test Seller", "contactPhone": phone,
        "hasHit": False, "painted": False, "forParts": False,
        "vinVerified": False, "availableByOrder": False, "creditAvailable": False,
        "barterPossible": False, "isOfficial": False, "hasShowroom": False,
        "imageUrls": image_urls, "imageDimensions": image_dims,
    }
    return http_json("POST", "/api/mobile/v1/listings", payload, bearer=bearer,
                      extra_headers={"Idempotency-Key": uuid.uuid4().hex})


def report(car, label):
    print(f"  >>> [{label}] Car id={car.get('id')} slug={car.get('slug')} "
          f"status={car.get('status')} decision={car.get('moderationDecision')} "
          f"provider={car.get('moderationProvider')}")


def main():
    admin_jar = admin_login()
    results = []

    # --- 1. UNTRUSTED seller, clean real listing -> must stay PENDING_REVIEW ---
    print("\n### Case: UNTRUSTED seller, clean real listing ###")
    make, model, year, price, mileage, color, photos = fetch_turbo_photos(
        "https://turbo.az/autos/10256788-mercedes-s-500-4matic")
    phone = "+99450" + str(7900100 + random.randint(0, 899)).zfill(7)
    bearer, uid = signup(phone)  # NOT elevated to trusted
    image_urls, image_dims = [], []
    for i, src in enumerate(photos[:22]):
        try:
            c = upload_image_url(bearer, src, i)
            image_urls.append(c["publicUrl"])
            if c.get("width"):
                image_dims.append({"url": c["publicUrl"], "width": c["width"], "height": c["height"]})
        except urllib.error.HTTPError:
            continue
    car, _ = submit(bearer, phone, make, model, year, price, mileage, color, image_urls, image_dims)
    report(car, "untrusted-seller-clean-listing")
    results.append({"case": "untrusted_seller_clean", "carId": car.get("id"),
                    "status": car.get("status"), "decision": car.get("moderationDecision")})
    time.sleep(1)

    # --- 2. Duplicate photo within one listing ---
    print("\n### Case: same real photo uploaded twice in one listing ###")
    make, model, year, price, mileage, color, photos = fetch_turbo_photos(
        "https://turbo.az/autos/10499763-toyota-rav4")
    phone = "+99450" + str(7900200 + random.randint(0, 899)).zfill(7)
    bearer, uid = signup(phone)
    trust(uid, admin_jar)
    image_urls, image_dims = [], []
    for i, src in enumerate(photos[:20]):
        try:
            c = upload_image_url(bearer, src, i)
            image_urls.append(c["publicUrl"])
            if c.get("width"):
                image_dims.append({"url": c["publicUrl"], "width": c["width"], "height": c["height"]})
        except urllib.error.HTTPError:
            continue
    # Re-upload the FIRST source photo again (a genuinely new S3 object, but from the same
    # original file) to also test near-duplicate content — but the deterministic rule keys off
    # identical URLs, so duplicate the same already-uploaded URL directly.
    if image_urls:
        image_urls.append(image_urls[0])
        image_dims.append(image_dims[0]) if image_dims else None
    car, _ = submit(bearer, phone, make, model, year, price, mileage, color, image_urls, image_dims)
    report(car, "duplicate-photo-in-listing")
    results.append({"case": "duplicate_photo", "carId": car.get("id"),
                    "status": car.get("status"), "decision": car.get("moderationDecision")})
    time.sleep(1)

    # --- 3. Price outlier: real BMW, absurdly low price ---
    print("\n### Case: real listing, absurd price outlier ###")
    make, model, year, price, mileage, color, photos = fetch_turbo_photos(
        "https://turbo.az/autos/10104647-jeep-grand-cherokee")
    phone = "+99450" + str(7900300 + random.randint(0, 899)).zfill(7)
    bearer, uid = signup(phone)
    trust(uid, admin_jar)
    image_urls, image_dims = [], []
    for i, src in enumerate(photos[:20]):
        try:
            c = upload_image_url(bearer, src, i)
            image_urls.append(c["publicUrl"])
            if c.get("width"):
                image_dims.append({"url": c["publicUrl"], "width": c["width"], "height": c["height"]})
        except urllib.error.HTTPError:
            continue
    car, _ = submit(bearer, phone, make, model, year, 500, mileage, color, image_urls, image_dims)
    report(car, "price-outlier-500-azn")
    results.append({"case": "price_outlier", "carId": car.get("id"),
                    "status": car.get("status"), "decision": car.get("moderationDecision")})
    time.sleep(1)

    # --- 4. Too many photos in one request (>25) ---
    print("\n### Case: submitting 30 photos in one request (max is 25) ###")
    make, model, year, price, mileage, color, photos = fetch_turbo_photos(
        "https://turbo.az/autos/9471345-chevrolet-camaro")
    phone = "+99450" + str(7900400 + random.randint(0, 899)).zfill(7)
    bearer, uid = signup(phone)
    trust(uid, admin_jar)
    # Pad the URL list to 30 with real (but not all necessarily uploaded) placeholder URLs —
    # this tests request-level @Size validation, which never reaches media verification.
    fake_urls = [f"https://cars-media-dev.s3.eu-north-1.amazonaws.com/uploads/{uid}/photos/p{i}.jpg"
                 for i in range(30)]
    car, status_code = submit(bearer, phone, make, model, year, price, mileage, color, fake_urls, [])
    print(f"  >>> too-many-photos request -> HTTP {status_code}, body={json.dumps(car)[:200]}")
    results.append({"case": "too_many_photos_30", "carId": None,
                    "status": f"HTTP {status_code}", "decision": car.get("code")})

    print("\n\n### FINAL SWEEP SUMMARY ###")
    for r in results:
        print(f"{r['case']:30} carId={r['carId']} status={r['status']} decision={r['decision']}")


if __name__ == "__main__":
    main()
