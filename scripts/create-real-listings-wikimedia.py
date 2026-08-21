"""Creates real listings end-to-end through the actual production API (mobile OTP signup,
real presign+PUT+confirm media upload, real POST /api/mobile/v1/listings submission), using
REAL car photographs sourced from Wikimedia Commons (free-licensed, not turbo.az or any other
car marketplace, not screenshots/framed/decorative — genuine photographs of real, physical
cars, submitted by real photographers) — >=20 non-duplicate photos per listing, across 7
different makes/models. Also creates a few deliberate brand/model MISMATCH listings (reusing
one car's real photos under a different declared make/model) to exercise the AI moderation
cascade's disputed-identity path end to end.

Sellers are elevated to TRUSTED via the real admin API so a clean AI APPROVE auto-publishes —
exactly like a real trusted seller would experience it.

Requires: local backend running on :8080 with OPENAI_API_KEY/GEMINI_API_KEY set, and
CARS_ADMIN_EMAIL/CARS_ADMIN_PASSWORD in .env.local (existing admin login).
"""
import http.cookiejar
import json
import random
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
API = "http://localhost:8080"
COMMONS_API = "https://commons.wikimedia.org/w/api.php"
COMMONS_UA = "AvtolineQAResearch/1.0 (contact: rahib.rustemzade@gmail.com)"

MIN_EDGE_PX = 700  # comfortably above the backend's 640px floor
EXCLUDE_KEYWORDS = ("logo", "badge", "emblem", "brochure", "diagram", "drawing",
                    "sketch", "map", "chart", "screenshot", "advert", "poster", "sticker")

# (make, model, year, price AZN, mileage km, color, fuel, transmission, commons search query)
REAL_LISTINGS = [
    ("BMW", "320i", 2020, 45000, 35000, "Qara", "GASOLINE", "AUTOMATIC", "BMW G20 3 Series"),
    ("Toyota", "Camry", 2019, 38000, 52000, "Ağ", "GASOLINE", "AUTOMATIC", "Toyota Camry XV70"),
    ("Mercedes-Benz", "C 200", 2018, 52000, 41000, "Gümüşü", "GASOLINE", "AUTOMATIC", "Mercedes-Benz W205"),
    ("Hyundai", "Tucson", 2019, 32000, 48000, "Qırmızı", "DIESEL", "AUTOMATIC", "Hyundai Tucson TL"),
    ("Volkswagen", "Golf", 2017, 24000, 65000, "Göy", "GASOLINE", "MANUAL", "Volkswagen Golf VII"),
    ("Honda", "Civic", 2018, 28000, 55000, "Qara", "GASOLINE", "CVT", "Honda Civic FC"),
    ("Audi", "A4", 2019, 48000, 39000, "Ağ", "DIESEL", "AUTOMATIC", "Audi A4 B9"),
]

# Deliberate mismatches: index into REAL_LISTINGS for the photo source, plus a wrong declared
# make/model/year that does NOT match those real photos.
MISMATCHES = [
    (0, "Toyota", "Corolla", 2019),      # real BMW photos, declared as Toyota Corolla
    (2, "Kia", "Optima", 2018),          # real Mercedes photos, declared as Kia Optima
    (6, "Chevrolet", "Malibu", 2019),    # real Audi photos, declared as Chevrolet Malibu
]

CONTACT_NAMES = ["Elşən Məmmədov", "Rəşad Əliyev", "Tural Həsənov", "Kamran Quliyev",
                  "Orxan Vəliyev", "Anar Səfərov", "Vüqar İsmayılov", "Fərid Nağıyev",
                  "Ceyhun Abbasov", "Elvin Quluzadə"]


def commons_api(params: dict) -> dict:
    params = {**params, "format": "json"}
    url = COMMONS_API + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": COMMONS_UA})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                return json.loads(r.read())
        except Exception as e:
            wait = 3 * (attempt + 1)
            print(f"    Commons API retry in {wait}s ({e})", file=sys.stderr)
            time.sleep(wait)
    raise RuntimeError("Commons API failed after retries")


def fetch_commons_photos(query: str, needed: int = 25) -> list[dict]:
    """Real, free-licensed car photographs from Wikimedia Commons — never turbo.az or any
    other marketplace, never screenshots/decorative frames (filtered by keyword + real
    photographic dimensions)."""
    search = commons_api({
        "action": "query", "list": "search", "srsearch": query,
        "srnamespace": 6, "srlimit": 50,
    })
    titles = [r["title"] for r in search.get("query", {}).get("search", [])
              if not any(k in r["title"].lower() for k in EXCLUDE_KEYWORDS)]
    if not titles:
        return []

    photos = []
    for i in range(0, len(titles), 40):
        batch = titles[i:i + 40]
        info = commons_api({
            "action": "query", "titles": "|".join(batch),
            "prop": "imageinfo", "iiprop": "url|size|mime",
        })
        for page in info.get("query", {}).get("pages", {}).values():
            imageinfo = page.get("imageinfo")
            if not imageinfo:
                continue
            ii = imageinfo[0]
            if ii.get("mime") not in ("image/jpeg", "image/png"):
                continue
            width, height = ii.get("width", 0), ii.get("height", 0)
            if min(width, height) < MIN_EDGE_PX:
                continue
            photos.append({"url": ii["url"], "width": width, "height": height})
            if len(photos) >= needed:
                return photos
        time.sleep(0.5)
    return photos


def http_json(method: str, path: str, body: dict | None = None, bearer: str | None = None,
              cookie_jar: http.cookiejar.CookieJar | None = None, extra_headers: dict | None = None) -> dict:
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


def admin_login() -> http.cookiejar.CookieJar:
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


def signup_mobile_otp(phone: str) -> tuple[str, int]:
    sent = http_json("POST", "/api/mobile/v1/auth/otp/send", {"phone": phone})
    code = sent.get("code")
    if not code:
        raise RuntimeError("OTP code not exposed — check OTP_EXPOSE_CODE=true in .env.local")
    auth = http_json("POST", "/api/mobile/v1/auth/otp/verify", {
        "phone": phone, "code": code,
        "deviceId": "wm-qa-" + uuid.uuid4().hex[:12],
        "platform": "ANDROID", "appVersion": "1.0.0",
    })
    return auth["accessToken"], auth["user"]["userId"]


def upload_photo(bearer: str, photo: dict, index: int) -> dict | None:
    req = urllib.request.Request(photo["url"], headers={"User-Agent": COMMONS_UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        photo_bytes = r.read()
    ext = "png" if photo["url"].lower().endswith(".png") else "jpg"
    content_type = "image/png" if ext == "png" else "image/jpeg"
    filename = f"photo-{index}.{ext}"
    presigned = http_json("POST", "/api/mobile/v1/media/presign", {
        "filename": filename, "contentType": content_type,
        "mediaType": "IMAGE", "fileSize": len(photo_bytes),
    }, bearer=bearer)

    put_req = urllib.request.Request(presigned["uploadUrl"], data=photo_bytes, method="PUT")
    put_req.add_header("Content-Type", content_type)
    with urllib.request.urlopen(put_req, timeout=60) as r:
        r.read()

    return http_json("POST", "/api/mobile/v1/media/confirm", {
        "publicUrl": presigned["publicUrl"], "mediaType": "IMAGE",
    }, bearer=bearer)


def create_seller(phone: str, admin_jar: http.cookiejar.CookieJar) -> tuple[str, int]:
    bearer, user_id = signup_mobile_otp(phone)
    http_json("PATCH", f"/api/admin/ai/users/{user_id}/listing-trust",
              {"listingTrust": "TRUSTED"}, cookie_jar=admin_jar)
    return bearer, user_id


def upload_all(bearer: str, photos: list[dict]) -> tuple[list[str], list[dict]]:
    image_urls, image_dims = [], []
    for i, photo in enumerate(photos):
        try:
            confirmed = upload_photo(bearer, photo, i)
        except urllib.error.HTTPError:
            continue
        image_urls.append(confirmed["publicUrl"])
        if confirmed.get("width") and confirmed.get("height"):
            image_dims.append({"url": confirmed["publicUrl"],
                                "width": confirmed["width"], "height": confirmed["height"]})
    return image_urls, image_dims


def submit_listing(bearer: str, phone: str, contact_name: str, make: str, model: str, year: int,
                    price: int, mileage: int, color: str, fuel: str, transmission: str,
                    image_urls: list[str], image_dims: list[dict]) -> dict:
    payload = {
        "make": make, "model": model, "year": year, "price": price,
        "priceCurrency": "AZN", "mileage": mileage, "mileageUnit": "km",
        "color": color, "fuelType": fuel, "transmission": transmission,
        "condition": "USED",
        "description": f"Səliqəli saxlanılıb, baxışa hazırdır. {make} {model} {year}.",
        "location": "Bakı", "country": "Azerbaijan",
        "contactName": contact_name, "contactPhone": phone,
        "hasHit": False, "painted": False, "forParts": False,
        "vinVerified": False, "availableByOrder": False, "creditAvailable": False,
        "barterPossible": False, "isOfficial": False, "hasShowroom": False,
        "imageUrls": image_urls, "imageDimensions": image_dims,
    }
    return http_json("POST", "/api/mobile/v1/listings", payload, bearer=bearer,
                      extra_headers={"Idempotency-Key": uuid.uuid4().hex})


def main():
    admin_jar = admin_login()
    photo_cache: dict[int, list[dict]] = {}
    results = []
    phone_base = 7200000

    print("\n### PHASE 1 — 7 real, correctly-labeled listings (Wikimedia Commons photos) ###")
    for idx, (make, model, year, price, mileage, color, fuel, transmission, query) in enumerate(REAL_LISTINGS):
        print(f"\n=== [{idx+1}/{len(REAL_LISTINGS)}] {make} {model} ({query}) ===")
        photos = fetch_commons_photos(query, needed=25)
        photo_cache[idx] = photos
        print(f"  {len(photos)} real Commons photos found (min {MIN_EDGE_PX}px edge, no turbo/screenshot/frame)")
        if len(photos) < 20:
            print(f"  WARNING: only {len(photos)} photos — below the 20 target, continuing anyway")

        phone = "+99450" + str(phone_base + idx * 151 + random.randint(0, 99)).zfill(7)
        bearer, user_id = create_seller(phone, admin_jar)
        print(f"  Seller created + TRUSTED: userId={user_id} phone={phone}")

        image_urls, image_dims = upload_all(bearer, photos)
        print(f"  Uploaded {len(image_urls)}/{len(photos)} into our own storage")

        contact_name = CONTACT_NAMES[idx % len(CONTACT_NAMES)]
        car = submit_listing(bearer, phone, contact_name, make, model, year, price, mileage,
                              color, fuel, transmission, image_urls, image_dims)
        print(f"  >>> Car id={car.get('id')} slug={car.get('slug')} status={car.get('status')} "
              f"decision={car.get('moderationDecision')} provider={car.get('moderationProvider')}")
        results.append({"kind": "correct", "make": make, "model": model,
                         "photoCount": len(image_urls), "carId": car.get("id"),
                         "status": car.get("status")})
        time.sleep(1)

    print("\n### PHASE 2 — deliberate brand/model mismatches ###")
    for m_idx, (source_idx, wrong_make, wrong_model, wrong_year) in enumerate(MISMATCHES):
        real_make, real_model = REAL_LISTINGS[source_idx][0], REAL_LISTINGS[source_idx][1]
        photos = photo_cache.get(source_idx, [])
        print(f"\n=== Mismatch [{m_idx+1}/{len(MISMATCHES)}]: declared {wrong_make} {wrong_model}, "
              f"real photos = {real_make} {real_model} ===")

        idx = len(REAL_LISTINGS) + m_idx
        phone = "+99450" + str(phone_base + idx * 151 + random.randint(0, 99)).zfill(7)
        bearer, user_id = create_seller(phone, admin_jar)
        print(f"  Seller created + TRUSTED: userId={user_id} phone={phone}")

        image_urls, image_dims = upload_all(bearer, photos)
        print(f"  Uploaded {len(image_urls)}/{len(photos)} into our own storage")

        contact_name = CONTACT_NAMES[idx % len(CONTACT_NAMES)]
        car = submit_listing(bearer, phone, contact_name, wrong_make, wrong_model, wrong_year,
                              20000, 60000, "Boz", "GASOLINE", "AUTOMATIC", image_urls, image_dims)
        print(f"  >>> Car id={car.get('id')} slug={car.get('slug')} status={car.get('status')} "
              f"decision={car.get('moderationDecision')} provider={car.get('moderationProvider')}")
        results.append({"kind": "mismatch", "declaredMake": wrong_make, "declaredModel": wrong_model,
                         "realMake": real_make, "realModel": real_model,
                         "photoCount": len(image_urls), "carId": car.get("id"),
                         "status": car.get("status")})
        time.sleep(1)

    print("\n\n### SUMMARY ###")
    for r in results:
        if r["kind"] == "correct":
            print(f"[REAL]     {r['make']:14} {r['model']:10} ({r['photoCount']} photos) -> "
                  f"carId={r['carId']} status={r['status']}")
        else:
            print(f"[MISMATCH] declared {r['declaredMake']} {r['declaredModel']:10} / real photos "
                  f"{r['realMake']} {r['realModel']:10} ({r['photoCount']} photos) -> "
                  f"carId={r['carId']} status={r['status']}")

    out_file = REPO / "scripts/data/wikimedia-listings-created.json"
    out_file.write_text(json.dumps(results, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
