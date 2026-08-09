#!/usr/bin/env python3
"""
Attaches real turbo.az listings (real photos, real specs) to a dealer created through the
real /account/business -> admin approval browser flow (apps/e2e/tests/public/real-business-flow.spec.ts).

Reuses import-external-listings.py's proven admin-import path (ApiClient.create_car +
approve_car) instead of driving the manual create-listing wizard through Playwright — several
real turbo.az photos trip our own WATERMARK/frame AI moderation when uploaded as-is (working as
intended, not a bug), and this path already handles that correctly (skips/retries the offending
listing) with a track record from earlier this session. See real-business-flow.spec.ts's module
doc comment for the full reasoning.

Usage (after the Playwright application flow has created + approved the dealers):
  set -a && source .env.local && set +a
  python3 scripts/qa-real-business-listings.py
"""
import importlib.util
import os
import subprocess
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
BASE = os.getenv("CARS_API_URL", "http://localhost:8080")


def log(*a: Any) -> None:
    print(*a, flush=True)


def _load_turbo_module():
    spec = importlib.util.spec_from_file_location("import_turbo_az", str(ROOT / "scripts/import-external-listings.py"))
    mod = importlib.util.module_from_spec(spec)
    sys.modules["import_turbo_az"] = mod
    spec.loader.exec_module(mod)
    return mod


def dealer_id_by_company_name(name: str) -> int:
    result = subprocess.run(
        ["psql", "-h", "localhost", "-U", "postgres", "-d", "carsdb", "-t", "-A", "-c",
         f"select id from dealers where company_name = '{name}' order by id desc limit 1;"],
        capture_output=True, text=True, env={**os.environ, "PGPASSWORD": os.environ.get("DB_PASSWORD", "")},
    )
    out = result.stdout.strip()
    if not out:
        raise SystemExit(f"No dealer found with company_name={name!r}. Run the Playwright application flow first.")
    return int(out)


# Real listing URLs actually matching the demo companies used by real-business-flow.spec.ts —
# Berlin Avto Test (Showroom, 2 regular + 1 Sifarişlə) and Eurocar Test (Importer, 2 regular + 1 Sifarişlə).
COMPANIES = [
    {
        "companyName": "Berlin Avto Test",
        "listings": [
            ("https://turbo.az/autos/10545336-bmw-320", {}),
            ("https://turbo.az/autos/10530694-bmw-535", {}),
            ("https://turbo.az/autos/10303294-toyota-camry", {"availableByOrder": True}),
        ],
    },
    {
        "companyName": "Eurocar Test",
        "listings": [
            ("https://turbo.az/autos/10243871-ford-fiesta", {}),
            ("https://turbo.az/autos/9471345-chevrolet-camaro", {}),
            ("https://turbo.az/autos/10135944-mitsubishi-outlander", {"availableByOrder": True}),
        ],
    },
]


def main() -> int:
    email = os.getenv("CARS_ADMIN_EMAIL")
    password = os.getenv("CARS_ADMIN_PASSWORD")
    if not email or not password:
        raise SystemExit("Set CARS_ADMIN_EMAIL / CARS_ADMIN_PASSWORD (source .env.local first)")

    turbo = _load_turbo_module()
    api = turbo.ApiClient(BASE)
    api.login(email, password)
    log("admin logged in")

    for company in COMPANIES:
        dealer_id = dealer_id_by_company_name(company["companyName"])
        log(f"\n=== {company['companyName']} (dealer #{dealer_id}) ===")
        created_ids = []
        for url, extra_flags in company["listings"]:
            log(f"  fetching {url}")
            html = turbo.fetch_html(url, 0.5)
            # Sifarişlə needs >=7 surviving photos — request more source images upfront so
            # losing a couple to watermark/frame validation doesn't drop it below the minimum.
            max_images = 14 if extra_flags.get("availableByOrder") else 6
            listing = turbo.parse_listing(url, html, turbo.DEFAULT_USD_TO_AZN, max_images, 0.5, private_only=False)
            log(f"    {listing.make} {listing.model} {listing.year} — {listing.price_azn} AZN")
            photos = turbo.upload_images(api, listing, 0.5, listing.source_id)
            if not photos:
                log("    SKIPPED: no photos survived validation (watermark/frame/etc.)")
                continue
            payload = turbo.listing_to_payload(listing, photos)
            payload["dealerId"] = dealer_id
            payload.update(extra_flags)
            if extra_flags.get("availableByOrder") and len(photos) < 7:
                log(f"    SKIPPED: Sifarişlə needs >=7 photos, only {len(photos)} survived")
                continue
            created = api.create_car(payload)
            cid = created.get("id") or (created.get("car") or {}).get("id")
            if cid is None:
                log(f"    FAILED: {created}")
                continue
            api.approve_car(int(cid))
            tag = "SIFARIŞLƏ" if extra_flags.get("availableByOrder") else "Salon"
            log(f"    created + approved car #{cid} [{tag}]")
            created_ids.append(cid)
        log(f"  -> {len(created_ids)}/{len(company['listings'])} listings created: {created_ids}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
