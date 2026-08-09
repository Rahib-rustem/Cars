"""Fetches real turbo.az salon/listing data + photos for the real-browser QA flow
(scripts/../apps/e2e/tests/public/real-business-flow.spec.ts). Output goes to
scripts/data/qa-real-photos/ (gitignored — turbo.az data must never reach production/git,
see .gitignore). Safe to re-run any time; already-downloaded files are skipped.

Two fixed real companies (Berlin Avto -> Avtosalon demo, Eurocar -> Importer demo) plus one
real "sifarişlə" (order) listing per company, sourced from turbo.az/avtosalonlar.
"""
import json
import re
import sys
import urllib.request
from decimal import Decimal
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
OUT_DIR = REPO / "scripts/data/qa-real-photos"
OUT_DIR.mkdir(parents=True, exist_ok=True)

sys.path.insert(0, str(REPO / "scripts"))
import importlib.util
spec = importlib.util.spec_from_file_location("imp_ext", str(REPO / "scripts/import-external-listings.py"))
imp = importlib.util.module_from_spec(spec)
sys.modules["imp_ext"] = imp
spec.loader.exec_module(imp)

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"

# Real regular listings for each salon (turbo.az/autos/<slug>).
BERLIN_REGULAR = [
    "https://turbo.az/autos/10545336-bmw-320",
    "https://turbo.az/autos/10530694-bmw-535",
]
EUROCAR_REGULAR = [
    "https://turbo.az/autos/10243871-ford-fiesta",
    "https://turbo.az/autos/9471345-chevrolet-camaro",
]
# Real "sifarişlə" (order) listings, richly photographed (>=7 images required by our form).
BERLIN_ORDER = "https://turbo.az/autos/10303294-toyota-camry"
EUROCAR_ORDER = "https://turbo.az/autos/10135944-mitsubishi-outlander"

BERLIN_SALON = {
    "companyName": "Berlin Avto Test",
    "city": "Bakı",
    "address": "Baki ş., Binəqədi qəs., Heydər Əliyev küç., 38",
    "logoUrl": "https://turbo.azstatic.com/uploads/f352x352/2026%2F01%2F23%2F12%2F39%2F38%2F632ec877-da9c-49c2-98fc-3ba5155f0eaa%2F60569_JaQZd6iA47nA5zM3TJ6omg.jpg",
    "coverUrl": "https://turbo.azstatic.com/uploads/W1siZiIsIjIwMjUvMDUvMDYvMTcvMzcvMDYvODFmZjJlMzktNTQ0MS00NjRjLTgwOGYtZTJhMjI0ZmQ3NzcxLzQzODk3Xy1RNFAzeG9oekdvTnRCUWQ2ZGZmR3cucG5nIl1d?sha=dcfbcbab2911643d",
}
EUROCAR_SALON = {
    "companyName": "Eurocar Test",
    "city": "Bakı",
    "address": "Bakı ş., Babək pr. 21/99",
    "logoUrl": "https://turbo.azstatic.com/uploads/f352x352/2020%2F02%2F25%2F12%2F29%2F38%2Fb3c83829-1248-449e-a000-e540d9b66ae8%2FLOGO.png",
    "coverUrl": "https://turbo.azstatic.com/uploads/W1siZiIsIjIwMjAvMDIvMjUvMTIvMjkvMzgvOTgxYjE2ZDYtZDBmNy00NzkwLWJjMDEtODFlZmU0ZDgzM2NjL0NPVkVSLnBuZyJdXQ?sha=315342badf145cc8",
}


def dl(url: str, dest: Path):
    if dest.exists() and dest.stat().st_size > 0:
        return
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=20) as r:
        dest.write_bytes(r.read())


def fetch_listing(url: str, max_images: int = 10) -> dict:
    html = imp.fetch_html(url, delay=0.4)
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
    for i, img in enumerate(images[:max_images]):
        dest = folder / f"{i}.jpg"
        dl(img, dest)
        paths.append(str(dest))
    return {
        "make": make, "model": model, "year": year, "mileage": mileage,
        "price": price, "photos": paths,
    }


def build_company(key: str, salon: dict, regular_urls: list[str], order_url: str) -> dict:
    logo_dest = OUT_DIR / f"{key}-logo.jpg"
    cover_dest = OUT_DIR / f"{key}-cover.jpg"
    dl(salon["logoUrl"], logo_dest)
    dl(salon["coverUrl"], cover_dest)

    listings = []
    for url in regular_urls:
        data = fetch_listing(url, max_images=5)
        data["availableByOrder"] = False
        listings.append(data)

    order_data = fetch_listing(order_url, max_images=10)
    order_data["availableByOrder"] = True
    listings.append(order_data)

    return {
        "companyName": salon["companyName"],
        "city": salon["city"],
        "address": salon["address"],
        "logo": str(logo_dest),
        "cover": str(cover_dest),
        "listings": listings,
    }


def main():
    manifest = {
        "showroom": build_company("berlin", BERLIN_SALON, BERLIN_REGULAR, BERLIN_ORDER),
        "importer": build_company("eurocar", EUROCAR_SALON, EUROCAR_REGULAR, EUROCAR_ORDER),
    }
    out = OUT_DIR / "manifest.json"
    out.write_text(json.dumps(manifest, indent=2, ensure_ascii=False))
    print(f"Wrote {out}")
    for grp in ("showroom", "importer"):
        for l in manifest[grp]["listings"]:
            tag = "SIFARIŞLƏ" if l["availableByOrder"] else ""
            print(f"  {grp}: {l['make']} {l['model']} {l['year']} — {len(l['photos'])} photos {tag}")


if __name__ == "__main__":
    main()
