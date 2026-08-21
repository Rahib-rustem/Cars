"""One-off fetch of 7 real turbo.az listings across 7 different makes, each with >=20 real,
non-duplicate photos, for a large-scale AI-moderation manual test (see
backend/src/test/java/com/cars/ai/RealPhotoModerationManualTest.java). Same gitignore policy as
prep-qa-real-photos.py — output never reaches git (see scripts/data/qa-real-photos-batch2/ in
.gitignore).
"""
import json
import re
import sys
import urllib.request
from decimal import Decimal
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
OUT_DIR = REPO / "scripts/data/qa-real-photos-batch2"
OUT_DIR.mkdir(parents=True, exist_ok=True)

sys.path.insert(0, str(REPO / "scripts"))
import importlib.util
spec = importlib.util.spec_from_file_location("imp_ext", str(REPO / "scripts/import-external-listings.py"))
imp = importlib.util.module_from_spec(spec)
sys.modules["imp_ext"] = imp
spec.loader.exec_module(imp)

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"

LISTINGS = [
    "https://turbo.az/autos/10545336-bmw-320",
    "https://turbo.az/autos/9471345-chevrolet-camaro",
    "https://turbo.az/autos/10636633-hyundai-palisade",
    "https://turbo.az/autos/10355354-toyota-camry",
    "https://turbo.az/autos/10558871-hyundai-sonata",
    "https://turbo.az/autos/10501901-land-rover-range-rover",
    "https://turbo.az/autos/10638328-ford-fusion-north-america",
    "https://turbo.az/autos/10626690-volkswagen-polo",
]


def dl(url: str, dest: Path):
    if dest.exists() and dest.stat().st_size > 0:
        return
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=20) as r:
        dest.write_bytes(r.read())


def fetch_listing(url: str) -> dict:
    html = imp.fetch_html(url, delay=0.5)
    meta = imp.parse_meta(html)
    props = imp.parse_properties(html)
    price = int(imp.parse_price_azn(html, meta, Decimal("1.7")))
    make, model = props.get("Marka", "Unknown"), props.get("Model", "Unknown")
    year = int(props.get("Buraxılış ili", 2024))
    mileage_raw = props.get("Yürüş", "0 km")
    mileage = int(re.sub(r"[^\d]", "", mileage_raw) or 0)
    images = sorted(set(re.findall(r'https://turbo\.azstatic\.com/uploads/full/[^"\']+\.(?:jpg|jpeg|png)', html)))
    slug = url.rstrip("/").split("/")[-1]
    folder = OUT_DIR / slug
    folder.mkdir(exist_ok=True)
    paths = []
    for i, img in enumerate(images):
        dest = folder / f"{i}.jpg"
        dl(img, dest)
        paths.append(str(dest))
    return {
        "url": url, "make": make, "model": model, "year": year, "mileage": mileage,
        "price": price, "photoCount": len(paths), "folder": slug,
    }


def main():
    results = []
    for url in LISTINGS:
        data = fetch_listing(url)
        results.append(data)
        print(f"{data['make']:12} {data['model']:14} {data['year']} -> {data['photoCount']} photos in {data['folder']}")
    (OUT_DIR / "manifest.json").write_text(json.dumps(results, indent=2, ensure_ascii=False))
    under20 = [r for r in results if r["photoCount"] < 20]
    if under20:
        print("\nWARNING: under 20 photos:", [r["folder"] for r in under20])


if __name__ == "__main__":
    main()
