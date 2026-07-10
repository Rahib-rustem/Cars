"""
Fetch manufacturing years and full modification specs from auto-data.net (HTML).
Used internally by catalog enrichment — never exposed to end users.
"""

from __future__ import annotations

import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

USER_AGENT = "CarsAzCatalogEnricher/1.0"
BASE = "https://www.auto-data.net"

FUEL_MAP = {
    "petrol": "GASOLINE",
    "gasoline": "GASOLINE",
    "benzin": "GASOLINE",
    "diesel": "DIESEL",
    "dizel": "DIESEL",
    "electric": "ELECTRIC",
    "elektro": "ELECTRIC",
    "hybrid": "HYBRID",
    "hibrid": "HYBRID",
    "plug-in hybrid": "PLUG_IN_HYBRID",
    "plug-in hibrid": "PLUG_IN_HYBRID",
    "lpg": "LPG",
    "qaz": "LPG",
    "cng": "CNG",
    "hidrogen": "CNG",
}


def slugify(name: str) -> str:
    s = name.strip().lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def map_fuel(label: str | None) -> str | None:
    if not label:
        return None
    normalized = label.strip().lower()
    for key, value in FUEL_MAP.items():
        if key in normalized:
            return value
    return None


def map_transmission(text: str | None) -> str | None:
    if not text:
        return None
    n = text.lower()
    if "manual" in n or "mechan" in n:
        return "MANUAL"
    if "variator" in n or "cvt" in n:
        return "CVT"
    if "semi" in n or "robot" in n:
        return "SEMI_AUTOMATIC"
    if "automatic" in n or "auto" in n or "dsg" in n or "dht" in n:
        return "AUTOMATIC"
    return None


def fetch_html(url: str, timeout: int = 30) -> str:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": USER_AGENT, "Accept": "text/html"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def load_brand_slugs() -> dict[str, str]:
    """make name (lower) -> brand path segment e.g. hyundai-brand-147"""
    html = fetch_html(f"{BASE}/en/allbrands")
    brands: dict[str, str] = {}
    for path in re.findall(r'href="(/en/[a-z0-9-]+-brand-\d+)"', html):
        segment = path.removeprefix("/en/")
        name = segment.split("-brand-")[0].replace("-", " ")
        brands[name] = segment
    return brands


def find_model_path(make: str, model: str, brands: dict[str, str]) -> str | None:
    make_key = slugify(make).replace("-", " ")
    brand_seg = brands.get(make_key)
    if not brand_seg:
        for k, v in brands.items():
            if make_key.startswith(k) or k.startswith(make_key.split()[0]):
                brand_seg = v
                break
    if not brand_seg:
        return None

    html = fetch_html(f"{BASE}/en/{brand_seg}")
    model_slug = slugify(model)
    pattern = re.compile(rf'href="(/en/{re.escape(slugify(make))}-{re.escape(model_slug)}-model-\d+)"')
    match = pattern.search(html)
    if match:
        return match.group(1)
    # fuzzy: any link containing model slug
    for path in re.findall(r'href="(/en/[^"]+)"', html):
        if model_slug in path and "-model-" in path:
            return path
    return None


def find_generation_path(model_path: str) -> str | None:
    html = fetch_html(f"{BASE}{model_path}")
    for path in re.findall(r'href="(/en/[^"]+-generation-\d+)"', html):
        return path
    return None


def parse_table_fields(html: str) -> dict[str, str]:
    fields: dict[str, str] = {}
    for key, val in re.findall(r"<th[^>]*>([^<]+)</th>\s*<td[^>]*>([^<]+)", html, re.I):
        fields[key.strip().lower()] = val.strip()
    return fields


def parse_modification(path: str) -> dict[str, Any] | None:
    html = fetch_html(f"{BASE}{path}")
    fields = parse_table_fields(html)

    year_from = _parse_year(fields.get("start of production", ""))
    year_to = _parse_year(fields.get("end of production", ""))
    power_match = re.search(r"(\d+)\s*Hp", fields.get("power", ""), re.I)
    power = int(power_match.group(1)) if power_match else None
    cc_match = re.search(r"(\d+)\s*cm", fields.get("engine displacement", ""), re.I)
    engine_cc = int(cc_match.group(1)) if cc_match else None
    fuel = map_fuel(fields.get("fuel type", ""))
    if not fuel or not power:
        return None

    trans_raw = fields.get("how many gears, what type is the gearbox", "") or fields.get(
        "how many gears, what type is the gearbox, 2001 hyundai terracan 3.5 v6 (200 hp)?", ""
    )
    # fallback: search html for gearbox row
    if not trans_raw:
        m = re.search(r"gearbox[^?]*\?</th>\s*<td[^>]*>([^<]+)", html, re.I)
        trans_raw = m.group(1) if m else ""

    return {
        "fuelType": fuel,
        "fuelLabel": fields.get("fuel type", ""),
        "engineVolume": engine_cc,
        "power": power,
        "transmission": map_transmission(trans_raw),
        "transmissionLabel": trans_raw,
        "productionYearFrom": year_from,
        "productionYearTo": year_to,
        "bodyType": fields.get("body type", ""),
        "seats": _parse_int(fields.get("seats", "")),
        "doors": _parse_int(fields.get("doors", "")),
        "modificationName": fields.get("modification (engine)", ""),
    }


def fetch_model_profile(make: str, model: str, brands: dict[str, str] | None = None) -> dict[str, Any] | None:
    if brands is None:
        brands = load_brand_slugs()

    model_path = find_model_path(make, model, brands)
    if not model_path:
        return None

    gen_path = find_generation_path(model_path)
    if not gen_path:
        return None

    html = fetch_html(f"{BASE}{gen_path}")
    mod_paths = sorted(set(re.findall(r'href="(/en/[^"]+)"', html)))
    mod_paths = [p for p in mod_paths if slugify(model) in p and re.search(r"-\d+$", p)]

    variants: list[dict[str, Any]] = []
    year_from: int | None = None
    year_to: int | None = None
    seats: set[int] = set()
    doors: set[int] = set()
    categories: dict[str, str] = {}

    for path in mod_paths:
        try:
            mod = parse_modification(path)
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError):
            continue
        if not mod:
            continue

        yf = mod.pop("productionYearFrom", None)
        yt = mod.pop("productionYearTo", None)
        if yf is not None:
            year_from = yf if year_from is None else min(year_from, yf)
        if yt is not None:
            year_to = yt if year_to is None else max(year_to, yt)

        body = mod.pop("bodyType", None)
        if body:
            categories[body] = body

        s = mod.pop("seats", None)
        d = mod.pop("doors", None)
        if s:
            seats.add(s)
        if d:
            doors.add(d)

        mod.pop("fuelLabel", None)
        mod.pop("transmissionLabel", None)
        mod.pop("modificationName", None)
        variants.append(mod)
        time.sleep(0.15)

    if not variants and year_from is None:
        return None

    years: list[int] = []
    if year_from is not None and year_to is not None:
        years = list(range(year_from, year_to + 1))

    return {
        "productionYearFrom": year_from,
        "productionYearTo": year_to,
        "years": years,
        "variants": _dedupe_variants(variants),
        "categories": [{"id": str(i), "name": n} for i, n in enumerate(categories.values(), start=1)],
        "seats": sorted(seats),
        "doors": sorted(doors),
    }


def _dedupe_variants(variants: list[dict[str, Any]]) -> list[dict[str, Any]]:
    seen: dict[str, dict[str, Any]] = {}
    for v in variants:
        key = f"{v.get('fuelType')}:{v.get('engineVolume')}:{v.get('power')}:{v.get('transmission')}"
        seen.setdefault(key, v)
    return list(seen.values())


def _parse_year(text: str) -> int | None:
    m = re.search(r"(\d{4})", text)
    return int(m.group(1)) if m else None


def _parse_int(value: Any) -> int | None:
    if value is None:
        return None
    if isinstance(value, int):
        return value
    m = re.search(r"(\d+)", str(value))
    return int(m.group(1)) if m else None


if __name__ == "__main__":
    profile = fetch_model_profile("Hyundai", "Terracan")
    print(json.dumps(profile, indent=2, ensure_ascii=False))
