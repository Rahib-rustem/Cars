#!/usr/bin/env python3
"""Build per-make suggested model lists from external source picker API for listing form."""

from __future__ import annotations

import json
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "backend/src/main/resources/data/vehicle-catalog.json"
OUT = ROOT / "backend/src/main/resources/data/vehicle-picker-suggestions.json"

# external source curated order for Mercedes (from listing form UI)
HARDCODED: dict[str, list[str]] = {
    "4": [
        "E-Class", "C-Class", "Vito", "S-Class", "190", "ML-Class", "GL-Class",
        "Viano", "G-Class AMG", "B-Class", "GLS-Class", "GLE-Class", "A-Class",
        "V-Class", "CLA-Class", "G-Class", "CLS-Class", "GLC-Class",
        "GLC-Class Coupe", "AMG GT",
    ],
}

MAX_SUGGESTED = 20
DELAY = 0.15


def fetch_picker(make_id: str) -> list[dict]:
    url = f"https://turbo.az/api/v2/makes/{make_id}/models"
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; CarsAzCatalog/1.0)",
            "Accept": "application/json",
            "Referer": "https://turbo.az/autos/new",
        },
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = json.loads(resp.read())
    return data.get("results") or []


def suggest_names(make_id: str, results: list[dict]) -> list[str]:
    if make_id in HARDCODED:
        return HARDCODED[make_id]

    series: list[str] = []
    individuals: list[str] = []
    for item in results:
        text = (item.get("text") or "").strip()
        if not text:
            continue
        if item.get("id") is None:
            series.append(text)
        else:
            individuals.append(text)

    class_series = [s for s in series if "Class" in s and "AMG" not in s]
    amg_series = [s for s in series if s not in class_series and "AMG" in s]
    other_series = [s for s in series if s not in class_series and s not in amg_series]

    picked: list[str] = []
    for pool in (class_series, other_series, amg_series, individuals):
        for name in pool:
            if name not in picked:
                picked.append(name)
            if len(picked) >= MAX_SUGGESTED:
                return picked
    return picked


def main() -> int:
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    makes = catalog.get("makes") or []
    out: dict[str, list[str]] = {}
    errors: list[str] = []

    for i, make in enumerate(makes, 1):
        make_id = str(make["id"])
        name = make.get("name", make_id)
        try:
            results = fetch_picker(make_id)
            out[make_id] = suggest_names(make_id, results)
            print(f"[{i}/{len(makes)}] {name} ({make_id}): {len(out[make_id])} suggested", flush=True)
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as ex:
            errors.append(f"{make_id}:{name}:{ex}")
            out[make_id] = HARDCODED.get(make_id, [])
            print(f"[{i}/{len(makes)}] {name} ({make_id}): ERROR {ex}", flush=True)
        time.sleep(DELAY)

    payload = {
        "version": 1,
        "source": "external source-makes-models",
        "makeCount": len(out),
        "suggestions": out,
        "errors": errors,
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nWrote {OUT} ({len(out)} makes, {len(errors)} errors)", flush=True)
    return 0 if not errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
