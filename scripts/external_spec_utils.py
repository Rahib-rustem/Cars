"""
Shared external source listing aggregation and enum mapping for catalog fetch scripts.
Mirrors backend TurboAzFuelMapper / TurboAzTransmissionMapper / TurboAzVariantClient.
"""

from __future__ import annotations

import json
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

USER_AGENT = "CarsAzCatalogFetcher/1.0 (+local dev; respects external source ToS)"
AUTOS_URL = "https://turbo.az/api/v2/autos"
MAX_PAGES = 10


FUEL_TYPE_MAP: dict[str, str] = {
    "benzin": "GASOLINE",
    "dizel": "DIESEL",
    "elektro": "ELECTRIC",
    "hibrid": "HYBRID",
    "dizel-hibrid": "HYBRID",
    "plug-in hibrid": "PLUG_IN_HYBRID",
    "qaz": "LPG",
    "hidrogen": "CNG",
}


TRANSMISSION_MAP: dict[str, str] = {
    "mexaniki": "MANUAL",
    "variator": "CVT",
    "robot": "SEMI_AUTOMATIC",
}


def map_fuel_type(turbo_name: str | None) -> str | None:
    if not turbo_name:
        return None
    return FUEL_TYPE_MAP.get(turbo_name.strip().lower())


def map_transmission(turbo_name: str | None) -> str | None:
    if not turbo_name:
        return None
    normalized = turbo_name.strip().lower()
    for key, value in TRANSMISSION_MAP.items():
        if key in normalized:
            return value
    if "avtomat" in normalized or "(at)" in normalized or "dht" in normalized or "reduktor" in normalized:
        return "AUTOMATIC"
    return None


def fetch_json(url: str, timeout: int = 30) -> dict[str, Any]:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/json",
            "Referer": "https://turbo.az/autos",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def listing_count(make_id: str, model_id: str) -> int:
    url = (
        f"{AUTOS_URL}?q[make][]={urllib.parse.quote(make_id)}"
        f"&q[model][]={urllib.parse.quote(model_id)}&page=1"
    )
    try:
        data = fetch_json(url)
        return int(data.get("ads_count") or 0)
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError):
        return 0


def variant_key(variant: dict[str, Any]) -> str:
    return (
        f"{variant.get('turboFuelTypeId')}:"
        f"{variant.get('engineVolume') or 'none'}:"
        f"{variant.get('power')}:"
        f"{variant.get('batteryCapacity') or 'none'}:"
        f"{variant.get('turboTransmissionId') or 'none'}"
    )


def parse_ad(ad: dict[str, Any]) -> dict[str, Any] | None:
    fuel = ad.get("fuel_type") or {}
    fuel_id = fuel.get("id")
    fuel_name = fuel.get("name")
    if fuel_id is None or not fuel_name:
        return None

    power = ad.get("power")
    if power is None or power <= 0:
        return None

    transmission = ad.get("transmission") or {}
    platform_fuel = map_fuel_type(fuel_name)
    if not platform_fuel:
        return None

    trans_name = transmission.get("name")
    return {
        "turboFuelTypeId": str(fuel_id),
        "turboFuelTypeName": fuel_name,
        "fuelType": platform_fuel,
        "engineVolume": ad.get("engine_volume"),
        "power": power,
        "batteryCapacity": ad.get("battery_capacity"),
        "turboTransmissionId": str(transmission["id"]) if transmission.get("id") is not None else None,
        "turboTransmissionName": trans_name,
        "transmission": map_transmission(trans_name),
    }


def category_key(cat: dict[str, Any]) -> str:
    return str(cat.get("id") or cat.get("name"))


def fetch_model_specs(make_id: str, model_id: str) -> dict[str, Any]:
    variants: dict[str, dict[str, Any]] = {}
    categories: dict[str, dict[str, Any]] = {}
    years: set[int] = set()

    for page in range(1, MAX_PAGES + 1):
        url = (
            f"{AUTOS_URL}?q[make][]={urllib.parse.quote(make_id)}"
            f"&q[model][]={urllib.parse.quote(model_id)}&page={page}"
        )
        try:
            data = fetch_json(url)
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError):
            break

        ads = data.get("ads") or []
        if not ads:
            break

        before = len(variants)
        for ad in ads:
            year = ad.get("year")
            if isinstance(year, int) and year > 1900:
                years.add(year)

            variant = parse_ad(ad)
            if variant:
                variants.setdefault(variant_key(variant), variant)

            category = ad.get("category") or {}
            if category.get("id") is not None and category.get("name"):
                cat = {"id": str(category["id"]), "name": category["name"]}
                categories.setdefault(category_key(cat), cat)

        if len(variants) == before:
            break

    return {
        "variants": list(variants.values()),
        "categories": list(categories.values()),
        "years": sorted(years),
    }


def fetch_model_specs_with_delay(
    make_id: str,
    model_id: str,
    delay_sec: float = 0.12,
) -> dict[str, Any]:
    result = fetch_model_specs(make_id, model_id)
    if delay_sec > 0:
        time.sleep(delay_sec)
    return result
