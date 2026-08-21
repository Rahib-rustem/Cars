"""Phase 3 of the AI moderation QA sweep:
1. Redo the 3 brand/model MISMATCH listings with FRESH photo uploads (the first attempt reused
   already-watermarked S3 URLs from the just-published real listings, which the RULES stage
   correctly rejected as reused watermarked media — never reaching the AI identity check at all).
2. A real Kia Sorento listing with a real autowini.com video (downloaded+remuxed locally by the
   caller via ffmpeg into KIA_SORENTO_VIDEO_MP4) alongside real turbo.az Kia Sorento photos.
3. Negative-case: a normal, correctly-labeled real listing with a deliberately policy-violating
   description (contact info embedded in text) — exercises the deterministic RULES stage.
4. Negative-case: a normal, correctly-labeled real listing where ONE of the photos is a genuine
   unrelated (non-vehicle) photo mixed into an otherwise real gallery — exercises UNRELATED
   detection in the vision cascade.

Deliberately excluded: no actual NSFW/pornographic test image is fetched, generated, or
uploaded anywhere in this script — see the conversation for why.

Requires: local backend on :8080 with OPENAI_API_KEY/GEMINI_API_KEY set, CARS_ADMIN_EMAIL/
CARS_ADMIN_PASSWORD in .env.local, and (for the video case) KIA_SORENTO_VIDEO_MP4 already
downloaded locally.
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

KIA_SORENTO_VIDEO_MP4 = Path(
    "/private/tmp/claude-501/-Users-rahib-Desktop-generals-cars/"
    "d4dbdd15-20f5-4923-b7e6-2caa953debb1/scratchpad/kia-sorento-real.mp4"
)
KIA_SORENTO_URL = "https://turbo.az/autos/10545336-bmw-320"  # placeholder, overridden below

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
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        print(f"  HTTP {e.code} {method} {path}: {e.read().decode()[:500]}", file=sys.stderr)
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
        "phone": phone, "code": code, "deviceId": "phase3-" + uuid.uuid4().hex[:12],
        "platform": "ANDROID", "appVersion": "1.0.0",
    })
    bearer, user_id = auth["accessToken"], auth["user"]["userId"]
    http_json("PATCH", f"/api/admin/ai/users/{user_id}/listing-trust",
              {"listingTrust": "TRUSTED"}, cookie_jar=admin_jar)
    return bearer, user_id


def upload_image_bytes(bearer, photo_bytes, index, content_type="image/jpeg"):
    ext = "png" if content_type == "image/png" else "jpg"
    presigned = http_json("POST", "/api/mobile/v1/media/presign", {
        "filename": f"photo-{index}.{ext}", "contentType": content_type,
        "mediaType": "IMAGE", "fileSize": len(photo_bytes),
    }, bearer=bearer)
    put_req = urllib.request.Request(presigned["uploadUrl"], data=photo_bytes, method="PUT")
    put_req.add_header("Content-Type", content_type)
    with urllib.request.urlopen(put_req, timeout=30) as r:
        r.read()
    return http_json("POST", "/api/mobile/v1/media/confirm", {
        "publicUrl": presigned["publicUrl"], "mediaType": "IMAGE",
    }, bearer=bearer)


def upload_image_url(bearer, src_url, index):
    req = urllib.request.Request(src_url, headers={
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"})
    with urllib.request.urlopen(req, timeout=20) as r:
        photo_bytes = r.read()
    return upload_image_bytes(bearer, photo_bytes, index)


def upload_video(bearer, path: Path):
    video_bytes = path.read_bytes()
    presigned = http_json("POST", "/api/mobile/v1/media/presign", {
        "filename": "video.mp4", "contentType": "video/mp4",
        "mediaType": "VIDEO", "fileSize": len(video_bytes),
    }, bearer=bearer)
    put_req = urllib.request.Request(presigned["uploadUrl"], data=video_bytes, method="PUT")
    put_req.add_header("Content-Type", "video/mp4")
    with urllib.request.urlopen(put_req, timeout=120) as r:
        r.read()
    confirmed = http_json("POST", "/api/mobile/v1/media/confirm", {
        "publicUrl": presigned["publicUrl"], "mediaType": "VIDEO",
    }, bearer=bearer)
    return confirmed["publicUrl"]


def upload_many(bearer, urls, cap=25):
    image_urls, image_dims = [], []
    for i, src in enumerate(urls):
        if len(image_urls) >= cap:
            break
        try:
            confirmed = upload_image_url(bearer, src, i)
        except urllib.error.HTTPError:
            continue
        image_urls.append(confirmed["publicUrl"])
        if confirmed.get("width") and confirmed.get("height"):
            image_dims.append({"url": confirmed["publicUrl"],
                                "width": confirmed["width"], "height": confirmed["height"]})
    return image_urls, image_dims


def submit(bearer, phone, contact_name, make, model, year, price, mileage, color, fuel,
           transmission, description, image_urls, image_dims, video_url=None):
    payload = {
        "make": make, "model": model, "year": year, "price": price,
        "priceCurrency": "AZN", "mileage": mileage, "mileageUnit": "km",
        "color": color, "fuelType": fuel, "transmission": transmission,
        "condition": "USED", "description": description,
        "location": "Bakı", "country": "Azerbaijan",
        "contactName": contact_name, "contactPhone": phone,
        "hasHit": False, "painted": False, "forParts": False,
        "vinVerified": False, "availableByOrder": False, "creditAvailable": False,
        "barterPossible": False, "isOfficial": False, "hasShowroom": False,
        "imageUrls": image_urls, "imageDimensions": image_dims,
    }
    if video_url:
        payload["videoUrl"] = video_url
    return http_json("POST", "/api/mobile/v1/listings", payload, bearer=bearer,
                      extra_headers={"Idempotency-Key": uuid.uuid4().hex})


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


def report(car, label):
    print(f"  >>> [{label}] Car id={car.get('id')} slug={car.get('slug')} "
          f"status={car.get('status')} decision={car.get('moderationDecision')} "
          f"provider={car.get('moderationProvider')}")


def main():
    admin_jar = admin_login()
    results = []

    # --- 1. Redo the 3 mismatches with FRESH photo uploads (not reused watermarked S3 URLs) ---
    # Already done successfully in a prior run of this script (carId 10683-10685) — skipped here.
    mismatch_sources: list[tuple[str, str, str, int]] = []
    for i, (src_url, wrong_make, wrong_model, wrong_year) in enumerate(mismatch_sources):
        real_make, real_model, _, _, _, _, photos = fetch_turbo_photos(src_url)
        phone = "+99450" + str(7600000 + i * 151 + random.randint(0, 99)).zfill(7)
        bearer, uid = signup_and_trust(phone, admin_jar)
        image_urls, image_dims = upload_many(bearer, photos)
        print(f"  {wrong_make} {wrong_model} declared / real {real_make} {real_model} photos "
              f"({len(image_urls)} fresh uploads)")
        car = submit(bearer, phone, "Test Seller", wrong_make, wrong_model, wrong_year,
                     20000, 60000, "Boz", "GASOLINE", "AUTOMATIC",
                     f"Səliqəli saxlanılıb. {wrong_make} {wrong_model} {wrong_year}.",
                     image_urls, image_dims)
        report(car, f"mismatch: declared {wrong_make} {wrong_model}, real {real_make} {real_model}")
        results.append({"case": f"mismatch_{real_make}_as_{wrong_make}", "carId": car.get("id"),
                        "status": car.get("status"), "decision": car.get("moderationDecision")})
        time.sleep(1)

    # --- 2. Kia Sorento + real autowini video: SKIPPED (see conversation) — both real turbo.az
    # Kia Sorento listings found had only undersized 576x768 portrait photos, none clearing our
    # platform's 640px minimum. The real, verified 40s autowini.com video remains available at
    # KIA_SORENTO_VIDEO_MP4 for reuse once a properly-sized real Kia Sorento gallery is found.

    # --- 3. Already done in a prior run: Car id=10686, status=PENDING_REVIEW (rules-stage
    # DESCRIPTION_CONTACT check — see summary at the end of this run for the final decision). ---

    # --- 4. Negative case: normal real photos + 1 genuinely unrelated (non-vehicle) photo ---
    print("\n### Negative case: real car photos + 1 unrelated non-vehicle photo mixed in ###")
    make, model, year, price, mileage, color, photos = fetch_turbo_photos(
        "https://turbo.az/autos/10499763-toyota-rav4")
    phone = "+99450" + str(7900000 + random.randint(0, 999)).zfill(7)
    bearer, uid = signup_and_trust(phone, admin_jar)
    image_urls, image_dims = upload_many(bearer, photos[:19])
    # A real, unrelated, SFW photo (a mountain landscape) — genuinely not a vehicle, no
    # ethical concern, real content from Wikimedia Commons.
    unrelated_photo_url = "https://upload.wikimedia.org/wikipedia/commons/3/36/Mount_Everest_as_seen_from_Drukair2.jpg"
    confirmed = upload_image_url(bearer, unrelated_photo_url, 99)
    image_urls.append(confirmed["publicUrl"])
    if confirmed.get("width") and confirmed.get("height"):
        image_dims.append({"url": confirmed["publicUrl"],
                            "width": confirmed["width"], "height": confirmed["height"]})
    car = submit(bearer, phone, "Test Seller", make, model, year, price, mileage, color,
                 "GASOLINE", "AUTOMATIC",
                 f"Səliqəli saxlanılıb. {make} {model} {year}.", image_urls, image_dims)
    report(car, "unrelated-photo-mixed-in")
    results.append({"case": "unrelated_photo_mixed_in", "carId": car.get("id"),
                    "status": car.get("status"), "decision": car.get("moderationDecision")})

    print("\n\n### PHASE 3 SUMMARY ###")
    for r in results:
        print(f"{r['case']:35} carId={r['carId']} status={r['status']} decision={r['decision']}")


if __name__ == "__main__":
    main()
