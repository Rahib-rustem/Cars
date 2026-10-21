#!/usr/bin/env python3
"""
Fetches REAL generation/modification trees from the source's own ad-posting
catalog API — api/v2/catalog/form_data.json — discovered 2026-10-06 by
reverse-engineering their new-ad page's JS bundle and confirmed live via a
headless-browser walkthrough of Changan "Deepal L07".

This is a DIFFERENT, more authoritative data source than the one
scripts/fetch-external-autocatalog.py has used all along (the source's public
/autocatalog?make=X&model=Y "browse/compare" page). That page can be empty
for a model (zero stored generations) while THIS api — the one the source's own
sellers actually use to post a car — has real, current data for it. Proven
case: Changan Deepal L07 (makeId=163, modelId=8679) has 0 generations via
/autocatalog but a full real tree via this endpoint (generation "2024-2026,
I" with photo, Sedan, Plug-in Hibrid/Elektro, Arxa, Avtomat (Reduktor),
56.12 kWh / 252 a.g., 5 seats — confirmed against a live browser screenshot
of the source's own form).

API shape (Ransack-style predicate params, discovered via Playwright network
capture of the source's own ad-posting page):

  GET /api/v2/catalog/form_data.json?is_key=true
      &q[make_id_eq]=<makeId>
      &q[model_id_eq]=<modelId>            (once make picked)
      &q[generation_years][]=<year>        (once a year is picked)
      &q[category_id_eq]=<categoryId>      (once body type is picked)
      &q[generation_id_eq]=<generationId>  (once generation is picked)
      &q[fuel_type_id_eq]=<fuelTypeId>
      &q[gear_id_eq]=<gearId>
      &q[transmission_id_eq]=<transmissionId>
      &catalog_item_id=<modificationId>    (NOT under q[] — top-level, once
                                             modification is picked)

Each call returns ONLY the next field's options, keyed by that field's name
(generation_years / category_id / generation_id / fuel_type_id / gear_id /
transmission_id / modification / seats_count), e.g.:

  {"generation_years": [2026, 2025, 2024], "title": {...}}
  {"category_id": [{"id": 1, "name": "Sedan"}], "title": {...}}
  {"generation_id": [{"id": 32, "name": "2024 - 2026, I", "photo_url": "..."}], ...}
  {"fuel_type_id": [{"id": 6, "name": "Plug-in Hibrid"}, {"id": 4, "name": "Elektro"}], ...}
  {"gear_id": [{"id": 1, "name": "Arxa"}], ...}
  {"transmission_id": [{"id": 6, "name": "Avtomat (Reduktor)"}], ...}
  {"modification": [{"catalog_item_id": 80997, "name": "56.12 kWh / 252 a.g."}], ...}
  {"seats_count": [{"id": 5, "name": "5"}], ...}

So a full tree for one model requires walking every year -> category ->
generation -> fuel -> gear -> transmission -> modification -> seats branch.
In practice branch factors are small (often 1 category/generation per year,
1-3 fuel types, 1 gear/transmission, 1-2 modifications) so a single model
is usually 10-30 requests, not hundreds.

Usage:
  python3 scripts/fetch-external-posting-catalog.py --make-id 163 --model-id 8679
  python3 scripts/fetch-external-posting-catalog.py --make-id 163 --model-id 8679 --json
"""

from __future__ import annotations

import argparse
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

BASE_URL = "https://turbo.az/api/v2/catalog/form_data.json"
REQUEST_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json",
    "Referer": "https://turbo.az/autos/new",
    "X-Requested-With": "XMLHttpRequest",
}

DEFAULT_DELAY = 0.3


def build_query(q: dict[str, Any]) -> str:
    """Ransack-style query string: nests every predicate under q[...],
    repeating the key for array values (q[generation_years][]=2025)."""
    parts: list[tuple[str, str]] = [("is_key", "true")]
    for key, value in q.items():
        if value is None:
            continue
        if isinstance(value, (list, tuple)):
            for v in value:
                parts.append((f"q[{key}][]", str(v)))
        else:
            parts.append((f"q[{key}]", str(value)))
    return urllib.parse.urlencode(parts)


def _shared_throttle():
    """The autocatalog fetcher owns the one cross-process request budget + block breaker; every
    request to the source must go through it (this endpoint used to call urlopen directly and
    retry 403s, outside the throttle)."""
    import importlib.util
    from pathlib import Path
    global _FETCHER
    try:
        return _FETCHER
    except NameError:
        spec = importlib.util.spec_from_file_location(
            "fetch_external_autocatalog", Path(__file__).resolve().parent / "fetch-external-autocatalog.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        _FETCHER = mod
        return mod


def fetch_form_data(
    q: dict[str, Any],
    *,
    catalog_item_id: str | int | None = None,
    max_retries: int = 3,
) -> dict[str, Any]:
    qs = build_query(q)
    if catalog_item_id is not None:
        qs += f"&catalog_item_id={catalog_item_id}"
    url = f"{BASE_URL}?{qs}"
    throttle = _shared_throttle()

    last_error: Exception | None = None
    for attempt in range(1, max_retries + 1):
        req = urllib.request.Request(url, headers=REQUEST_HEADERS)
        throttle.wait_for_source_slot()   # raises SourceBlockedError during a cool-down
        try:
            with urllib.request.urlopen(req, timeout=throttle.REQUEST_IDLE_TIMEOUT_S) as resp:
                body = throttle.read_with_deadline(resp, throttle.REQUEST_TOTAL_DEADLINE_S)
            throttle.report_source_ok()
            return json.loads(body.decode("utf-8"))
        except urllib.error.HTTPError as exc:
            last_error = exc
            if exc.code in throttle.BLOCK_STATUSES:
                throttle.report_source_block(exc.code)   # raises — never retry a refusal
            raise
        except (urllib.error.URLError, TimeoutError, ConnectionResetError, OSError) as exc:
            last_error = exc
            if attempt < max_retries:
                time.sleep(attempt * 10.0)
                continue
            raise
    raise last_error or RuntimeError("fetch_form_data failed with no error captured")


_GEN_LABEL_RE = re.compile(
    r"^(?P<years>\d{4}\s*-\s*\d{4}|\d{4}\s*-\s*i\.z\.?)\s*,?\s*(?P<name>.*)$"
)


def parse_generation_label(raw: str) -> tuple[str, str]:
    """'2024 - 2026, I' -> (name='I', yearsLabel='2024 – 2026').
    '2025 - i.z., I Restaylinq' -> (name='I Restaylinq', yearsLabel='2025 – i.z.').
    Falls back to (raw, '') if the leading year pattern isn't found."""
    m = _GEN_LABEL_RE.match(raw.strip())
    if not m:
        return raw.strip(), ""
    years = m.group("years").strip()
    years_label = re.sub(r"\s*-\s*", " – ", years)
    name = m.group("name").strip()
    return name, years_label


_MOD_SEGMENT_RE = re.compile(r"(\d+(?:[.,]\d+)?)\s*(l|kwh)\b", re.IGNORECASE)
_MOD_POWER_RE = re.compile(r"(\d+)\s*a\.g\.?", re.IGNORECASE)


def parse_modification_name(raw: str) -> dict[str, Any]:
    """Best-effort split of the source's display string into structured fields —
    handles combustion ("1.6L / 132 a.g."), electric ("56.12 kWh / 252 a.g."),
    and plug-in hybrid ("1.5 l / 28.39 kWh / 218 a.g.") forms alike. The raw
    string itself is always kept verbatim as optionName by the caller — this
    parse is a bonus for the structured fields, not load-bearing for display."""
    out: dict[str, Any] = {}
    for value, unit in _MOD_SEGMENT_RE.findall(raw):
        amount = float(value.replace(",", "."))
        if unit.lower() == "l":
            out["engineCapacityLiters"] = amount
            out["engineVolumeCc"] = round(amount * 1000)
        else:
            out["batteryCapacity"] = amount
    power_match = _MOD_POWER_RE.search(raw)
    if power_match:
        out["powerHp"] = int(power_match.group(1))
    return out


def crawl_model(
    make_id: str,
    model_id: str,
    make_name: str = "",
    model_name: str = "",
    delay: float = DEFAULT_DELAY,
    log=lambda *a, **k: None,
) -> dict[str, Any]:
    """Full year -> category -> generation -> fuel -> gear -> transmission ->
    modification -> seats crawl for one model. Returns a shard-compatible
    dict: {modelId, modelName, generations: [...]}."""
    base_q = {"make_id_eq": make_id, "model_id_eq": model_id}

    years_resp = fetch_form_data(base_q)
    years = years_resp.get("generation_years") or []
    title = years_resp.get("title") or {}
    resolved_model_name = title.get("model") or model_name

    generations_by_id: dict[str, dict[str, Any]] = {}
    # A (category, generation) pair's fuel/gear/transmission/modification/seats
    # sub-tree never varies by which year within the generation's own range
    # triggered the lookup (verified live: same generation_id + category_id
    # returns byte-identical fuel_type_id lists for two different years) — only
    # the outer year -> category -> generation discovery walk is genuinely
    # year-scoped. Without this, a long-production nameplate (e.g. BMW 530,
    # sold 1976-2026) re-walks the same handful of generations once per
    # covered year, multiplying request count ~10x for no new data.
    expanded_generations: set[tuple[str, str]] = set()

    for year in years:
        time.sleep(delay)
        year_q = {**base_q, "generation_years": [year]}
        cat_resp = fetch_form_data(year_q)
        categories = cat_resp.get("category_id") or []

        for cat in categories:
            cat_id = str(cat.get("id"))
            cat_name = cat.get("name") or ""
            time.sleep(delay)
            cat_q = {**year_q, "category_id_eq": cat_id}
            gen_resp = fetch_form_data(cat_q)
            gens = gen_resp.get("generation_id") or []

            for gen in gens:
                gen_id = str(gen.get("id"))
                gen_name, years_label = parse_generation_label(gen.get("name") or "")
                photo_url = gen.get("photo_url")

                generation = generations_by_id.setdefault(
                    gen_id,
                    {
                        "id": gen_id,
                        "name": gen_name,
                        "yearsLabel": years_label,
                        "photoUrl": photo_url,
                        "thumbnailUrl": photo_url,
                        "categories": {},
                    },
                )
                category = generation["categories"].setdefault(
                    cat_id, {"id": cat_id, "name": cat_name, "modifications": {}}
                )

                if (cat_id, gen_id) in expanded_generations:
                    continue
                expanded_generations.add((cat_id, gen_id))

                time.sleep(delay)
                gen_q = {**cat_q, "generation_id_eq": gen_id}
                fuel_resp = fetch_form_data(gen_q)
                fuel_types = fuel_resp.get("fuel_type_id") or []
                log(f"      gen {gen_id} ({gen_name}, {years_label}) / {cat_name}: {len(fuel_types)} fuel types")

                for fuel in fuel_types:
                    fuel_id = str(fuel.get("id"))
                    fuel_name = fuel.get("name") or ""
                    time.sleep(delay)
                    fuel_q = {**gen_q, "fuel_type_id_eq": fuel_id}
                    gear_resp = fetch_form_data(fuel_q)
                    gears = gear_resp.get("gear_id") or []

                    for gear in gears:
                        gear_id = str(gear.get("id"))
                        gear_name = gear.get("name") or ""
                        time.sleep(delay)
                        gear_q = {**fuel_q, "gear_id_eq": gear_id}
                        trans_resp = fetch_form_data(gear_q)
                        transmissions = trans_resp.get("transmission_id") or []

                        for trans in transmissions:
                            trans_id = str(trans.get("id"))
                            trans_name = trans.get("name") or ""
                            time.sleep(delay)
                            trans_q = {**gear_q, "transmission_id_eq": trans_id}
                            mod_resp = fetch_form_data(trans_q)
                            mods = mod_resp.get("modification") or []

                            for mod in mods:
                                mod_id = str(mod.get("catalog_item_id"))
                                mod_raw_name = mod.get("name") or ""
                                time.sleep(delay)
                                seats_resp = fetch_form_data(trans_q, catalog_item_id=mod_id)
                                seats_list = seats_resp.get("seats_count") or []
                                seats = int(seats_list[0]["id"]) if seats_list else None

                                entry = {
                                    "id": mod_id,
                                    "optionName": mod_raw_name,
                                    "modelId": model_id,
                                    "modelName": resolved_model_name,
                                    "generationId": gen_id,
                                    "generationName": gen_name,
                                    "categoryId": cat_id,
                                    "categoryName": cat_name,
                                    "fuelTypeId": fuel_id,
                                    "fuelTypeName": fuel_name,
                                    "gearId": gear_id,
                                    "gearName": gear_name,
                                    "transmissionId": trans_id,
                                    "transmissionName": trans_name,
                                    "seats": seats,
                                    "doors": None,
                                    "photoUrl": photo_url,
                                    "thumbnailUrl": photo_url,
                                }
                                entry.update(parse_modification_name(mod_raw_name))
                                category["modifications"][mod_id] = entry

    generations = []
    for gen in generations_by_id.values():
        gen["categories"] = [
            {**cat, "modifications": list(cat["modifications"].values())}
            for cat in gen["categories"].values()
        ]
        generations.append(gen)

    return {
        "modelId": model_id,
        "modelName": resolved_model_name,
        "generations": generations,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--make-id", required=True)
    parser.add_argument("--model-id", required=True)
    parser.add_argument("--make-name", default="")
    parser.add_argument("--model-name", default="")
    parser.add_argument("--delay", type=float, default=DEFAULT_DELAY)
    parser.add_argument("--json", action="store_true", help="Print the full JSON tree instead of a summary")
    args = parser.parse_args()

    def log(msg: str) -> None:
        print(msg)

    result = crawl_model(
        args.make_id, args.model_id, args.make_name, args.model_name, args.delay, log=log
    )

    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        print(f"\nmodel {result['modelId']} ({result['modelName']}): {len(result['generations'])} generation(s)")
        for gen in result["generations"]:
            mod_count = sum(len(c["modifications"]) for c in gen["categories"])
            print(f"  gen {gen['id']} {gen['name']} ({gen['yearsLabel']}): "
                  f"{len(gen['categories'])} categories, {mod_count} modifications")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
