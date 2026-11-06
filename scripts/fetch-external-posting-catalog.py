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
      &q[generation_years][]=<year>&q[generation_years][]=<year>
                                           (once a year is picked — TWICE, see year_range)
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


YEAR_QUERY = "closed-range"


def year_range(year: int | str) -> list[int | str]:
    """The source reads q[generation_years][] as a range [from, to], not as one year: a single value
    is an open range "from that year on". The posting page itself sends the year twice. Sending it
    once (as this script did until 2026-11-03) answered every later year's bodies and generations
    too — Kia Optima 2005 Sedan gave all 8 generations up to 2018 – 2020 instead of the 3 the page
    shows — and that was copied into offeredYears for Kia, Land Rover, Changan, LADA and Hyundai
    (docs/catalog-parity/ROOT-CAUSES-PLAN.md §11)."""
    return [year, year]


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


_DOORS_RE = re.compile(r"(\d+)\s*qap[ıi]", re.IGNORECASE)


def doors_from_body(category_name: str) -> int | None:
    """'Offroader / SUV, 5 qapı' -> 5; a body name without a door count -> None."""
    m = _DOORS_RE.search(category_name or "")
    return int(m.group(1)) if m else None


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
    # The skip above rests on "the sub-tree does not depend on the year". It is re-proven for every
    # model instead of trusted: for each (body, generation) the source lists under more than one
    # year, the fuel list — and each fuel's drivetrain list — is asked again for another year and
    # compared (2026-10-24, full verification). A difference lands in yearProbeDiffs.
    expanded_year: dict[tuple[str, str], int] = {}
    later_years: dict[tuple[str, str], list[int]] = {}
    expanded_fuels: dict[tuple[str, str], dict[str, list[str]]] = {}

    for year in years:
        time.sleep(delay)
        year_q = {**base_q, "generation_years": year_range(year)}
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
                    later_years.setdefault((cat_id, gen_id), []).append(year)
                    continue
                expanded_generations.add((cat_id, gen_id))
                expanded_year[(cat_id, gen_id)] = year

                time.sleep(delay)
                gen_q = {**cat_q, "generation_id_eq": gen_id}
                fuel_resp = fetch_form_data(gen_q)
                fuel_types = fuel_resp.get("fuel_type_id") or []
                log(f"      gen {gen_id} ({gen_name}, {years_label}) / {cat_name}: {len(fuel_types)} fuel types")
                gears_by_fuel = expanded_fuels.setdefault((cat_id, gen_id), {})

                for fuel in fuel_types:
                    fuel_id = str(fuel.get("id"))
                    fuel_name = fuel.get("name") or ""
                    time.sleep(delay)
                    fuel_q = {**gen_q, "fuel_type_id_eq": fuel_id}
                    gear_resp = fetch_form_data(fuel_q)
                    gears = gear_resp.get("gear_id") or []
                    gears_by_fuel[fuel_id] = sorted(str(g.get("id")) for g in gears)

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
                                # every seat count the source offers for this modification (not only the first)
                                seats_options = sorted(int(x["id"]) for x in seats_list if str(x.get("id")).isdigit())
                                seats = seats_options[0] if seats_options else None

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
                                    "seatsOptions": seats_options,
                                    # the source has no door step: the count is part of the body name ("…, 5 qapı")
                                    "doors": doors_from_body(cat_name),
                                    "photoUrl": photo_url,
                                    "thumbnailUrl": photo_url,
                                }
                                entry.update(parse_modification_name(mod_raw_name))
                                category["modifications"][mod_id] = entry

    year_probe_diffs: list[str] = []
    for (cat_id, gen_id), years_seen in later_years.items():
        probe_year = min(years_seen)  # the furthest year from the one expanded
        if probe_year == expanded_year[(cat_id, gen_id)]:
            continue
        time.sleep(delay)
        probe_q = {**base_q, "generation_years": year_range(probe_year), "category_id_eq": cat_id, "generation_id_eq": gen_id}
        fuels_now = sorted(str(f.get("id")) for f in fetch_form_data(probe_q).get("fuel_type_id") or [])
        before = expanded_fuels.get((cat_id, gen_id), {})
        if fuels_now != sorted(before):
            year_probe_diffs.append(f"cat {cat_id} gen {gen_id}: fuels {expanded_year[(cat_id, gen_id)]} {sorted(before)} vs {probe_year} {fuels_now}")
            continue
        for fuel_id, gears_before in before.items():
            time.sleep(delay)
            gears_now = sorted(str(g.get("id")) for g in
                               fetch_form_data({**probe_q, "fuel_type_id_eq": fuel_id}).get("gear_id") or [])
            if gears_now != gears_before:
                year_probe_diffs.append(f"cat {cat_id} gen {gen_id} fuel {fuel_id}: gears "
                                        f"{expanded_year[(cat_id, gen_id)]} {gears_before} vs {probe_year} {gears_now}")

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
        "yearProbeDiffs": year_probe_diffs,
    }


class EmptyStepError(RuntimeError):
    """A step the source's form had just offered came back with no options — twice. Either the
    source starts blocking mid-model (it answers 200 with empty lists, 2026-10-23) or the branch is
    truly empty; either way the model's tree is incomplete and must not be recorded as a result."""


EMPTY_STEP_RETRY_WAIT_S = 30.0


def crawl_model_every_year(
    make_id: str,
    model_id: str,
    make_name: str = "",
    model_name: str = "",
    delay: float = DEFAULT_DELAY,
) -> dict[str, Any]:
    """The seller's whole chain for EVERY year, nothing assumed (2026-10-24, user: "tam yol
    keçirilsin"). crawl_model() opens each (body, generation) sub-tree for one year only, on the
    assumption that it does not depend on the year — this walks it again for every year the source
    lists the generation under and records each year's own option lists.

    Returns crawl_model's shard-compatible shape plus:
      yearTrees: {year: {bodyId: {"name", "gens": {genId: {"name", "yearsLabel", "photo",
                 "fuels": {fuelId: {"name", "gears": {gearId: {"name", "trans": {transId:
                 {"name", "mods": [modId, ...]}}}}}}}}}}} — exactly what the form offered, per year
      each modification: offeredYears (years it was offered under its path) and seatsByYear
      sourceConflicts: a modification id seen under two different paths/names (never merged silently)
    """
    base_q = {"make_id_eq": make_id, "model_id_eq": model_id}
    years_resp = fetch_form_data(base_q)
    years = years_resp.get("generation_years") or []
    resolved_model_name = (years_resp.get("title") or {}).get("model") or model_name

    def step(q: dict[str, Any], key: str, where: str) -> list[Any]:
        """The options of the next step. Every step below the year list was reached through an
        option the source itself offered, so an empty answer is suspicious: asked once more after a
        pause, and still empty → EmptyStepError (the caller does not record the model)."""
        resp = fetch_form_data(q).get(key) or []
        if resp:
            return resp
        time.sleep(max(delay, EMPTY_STEP_RETRY_WAIT_S))
        resp = fetch_form_data(q).get(key) or []
        if not resp:
            raise EmptyStepError(f"{where} → {key}: empty twice")
        return resp

    generations_by_id: dict[str, dict[str, Any]] = {}
    year_trees: dict[str, dict[str, Any]] = {}
    conflicts: list[str] = []

    for year in years:
        time.sleep(delay)
        year_q = {**base_q, "generation_years": year_range(year)}
        ytree = year_trees.setdefault(str(year), {})
        for cat in step(year_q, "category_id", f"{year}"):
            cat_id, cat_name = str(cat.get("id")), cat.get("name") or ""
            time.sleep(delay)
            cat_q = {**year_q, "category_id_eq": cat_id}
            ctree = ytree.setdefault(cat_id, {"name": cat_name, "gens": {}})
            for gen in step(cat_q, "generation_id", f"{year} › {cat_name}"):
                gen_id = str(gen.get("id"))
                gen_name, years_label = parse_generation_label(gen.get("name") or "")
                photo_url = gen.get("photo_url")
                generation = generations_by_id.setdefault(gen_id, {
                    "id": gen_id, "name": gen_name, "yearsLabel": years_label,
                    "photoUrl": photo_url, "thumbnailUrl": photo_url, "categories": {}})
                category = generation["categories"].setdefault(cat_id, {"id": cat_id, "name": cat_name, "modifications": {}})
                gtree = ctree["gens"].setdefault(gen_id, {"name": gen_name, "yearsLabel": years_label,
                                                           "photo": bool(photo_url), "fuels": {}})
                time.sleep(delay)
                gen_q = {**cat_q, "generation_id_eq": gen_id}
                for fuel in step(gen_q, "fuel_type_id", f"{year} › {cat_name} › {gen_name}"):
                    fuel_id, fuel_name = str(fuel.get("id")), fuel.get("name") or ""
                    ftree = gtree["fuels"].setdefault(fuel_id, {"name": fuel_name, "gears": {}})
                    time.sleep(delay)
                    fuel_q = {**gen_q, "fuel_type_id_eq": fuel_id}
                    for gear in step(fuel_q, "gear_id", f"{year} › {cat_name} › {gen_name} › {fuel_name}"):
                        gear_id, gear_name = str(gear.get("id")), gear.get("name") or ""
                        geartree = ftree["gears"].setdefault(gear_id, {"name": gear_name, "trans": {}})
                        time.sleep(delay)
                        gear_q = {**fuel_q, "gear_id_eq": gear_id}
                        for trans in step(gear_q, "transmission_id",
                                          f"{year} › {cat_name} › {gen_name} › {fuel_name} › {gear_name}"):
                            trans_id, trans_name = str(trans.get("id")), trans.get("name") or ""
                            ttree = geartree["trans"].setdefault(trans_id, {"name": trans_name, "mods": []})
                            time.sleep(delay)
                            trans_q = {**gear_q, "transmission_id_eq": trans_id}
                            for mod in step(trans_q, "modification",
                                            f"{year} › {cat_name} › {gen_name} › {fuel_name} › {gear_name} › {trans_name}"):
                                mod_id = str(mod.get("catalog_item_id"))
                                mod_raw_name = mod.get("name") or ""
                                ttree["mods"].append(mod_id)
                                time.sleep(delay)
                                seats_list = fetch_form_data(trans_q, catalog_item_id=mod_id).get("seats_count") or []
                                seats_options = sorted(int(x["id"]) for x in seats_list if str(x.get("id")).isdigit())
                                path = (fuel_id, gear_id, trans_id, mod_raw_name)
                                entry = category["modifications"].get(mod_id)
                                if entry is None:
                                    entry = {
                                        "id": mod_id, "optionName": mod_raw_name, "modelId": model_id,
                                        "modelName": resolved_model_name, "generationId": gen_id,
                                        "generationName": gen_name, "categoryId": cat_id, "categoryName": cat_name,
                                        "fuelTypeId": fuel_id, "fuelTypeName": fuel_name, "gearId": gear_id,
                                        "gearName": gear_name, "transmissionId": trans_id, "transmissionName": trans_name,
                                        "seats": None, "seatsOptions": [], "seatsByYear": {}, "offeredYears": [],
                                        "doors": doors_from_body(cat_name),
                                        "photoUrl": photo_url, "thumbnailUrl": photo_url,
                                    }
                                    entry.update(parse_modification_name(mod_raw_name))
                                    category["modifications"][mod_id] = entry
                                elif (entry["fuelTypeId"], entry["gearId"], entry["transmissionId"], entry["optionName"]) != path:
                                    conflicts.append(f"{year} body {cat_id} gen {gen_id}: mod {mod_id} under "
                                                     f"{path} but earlier under {(entry['fuelTypeId'], entry['gearId'], entry['transmissionId'], entry['optionName'])}")
                                if year not in entry["offeredYears"]:
                                    entry["offeredYears"].append(year)
                                entry["seatsByYear"][str(year)] = seats_options
                                entry["seatsOptions"] = sorted(set(entry["seatsOptions"]) | set(seats_options))
                                entry["seats"] = entry["seatsOptions"][0] if entry["seatsOptions"] else None

    generations = []
    for gen in generations_by_id.values():
        for cat in gen["categories"].values():
            for m in cat["modifications"].values():
                m["offeredYears"] = sorted(m["offeredYears"])
        gen["categories"] = [{**cat, "modifications": list(cat["modifications"].values())}
                             for cat in gen["categories"].values()]
        generations.append(gen)
    # yearQuery marks how the year was asked, so year-dependent values from crawls made before the
    # closed-range fix (no marker) are never taken over (apply-verified-snapshots.py).
    return {"modelId": model_id, "modelName": resolved_model_name, "generations": generations,
            "yearTrees": year_trees, "sourceConflicts": conflicts, "yearQuery": YEAR_QUERY}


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
