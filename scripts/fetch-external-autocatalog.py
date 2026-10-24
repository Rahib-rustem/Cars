#!/usr/bin/env python3
"""
Fetch per-make generation/modification trees from external source autocatalog SSR pages.

external source embeds only ONE default modification per category in the base HTML.
Additional fuel/transmission variants require query params:
  fuel_type={id}&transmission={id}

Writes one JSON shard per make:
  backend/src/main/resources/data/vehicle-generations/{makeId}.json

Usage:
  python3 scripts/fetch-external-autocatalog.py
  python3 scripts/fetch-external-autocatalog.py --make-id 1
  python3 scripts/fetch-external-autocatalog.py --resume
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from itertools import product
from pathlib import Path
from typing import Any

DEFAULT_CATALOG = Path("backend/src/main/resources/data/vehicle-catalog.json")
DEFAULT_SPECS = Path("backend/src/main/resources/data/vehicle-model-specs.json")
DEFAULT_OUTPUT_DIR = Path("backend/src/main/resources/data/vehicle-generations")
CHECKPOINT_FILE = Path("backend/src/main/resources/data/vehicle-generations/.checkpoint.json")

# Make fetch outcomes recorded in checkpoint + shard JSON.
STATUS_OK = "ok"
STATUS_EMPTY = "empty_on_source"
STATUS_RATE_LIMIT = "skipped_rate_limit"
STATUS_FAILED = "failed"
STATUS_IN_PROGRESS = "in_progress"

# Popular makes in external source UI order — Mercedes first for data quality checks.
POPULAR_MAKE_ORDER = ["4", "1", "23", "8", "3", "5", "41", "2", "29", "163", "7", "20"]

# Extra seed models per make (external source autocatalog tree varies by seed model_id).
MAKE_MODEL_PREFIXES: dict[str, list[str]] = {
    "4": [
        "A ", "C ", "E ", "S ", "GLA", "GLB", "GLC", "GLE", "GLS", "GL ",
        "ML ", "G ", "CLS", "AMG GT", "EQ ", "Vito", "Sprinter", "V ", "CLA ",
    ],
    "1": ["Elantra", "Sonata", "Tucson", "Santa Fe", "Accent", "Terracan", "Creta", "Palisade"],
    "3": ["320", "520", "X5", "X3", "118", "218", "420", "530"],
    "23": ["Camry", "Corolla", "RAV4", "Land Cruiser", "Prius", "Highlander"],
    "8": ["Sportage", "Sorento", "Rio", "Cerato", "Optima", "K5"],
}
USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/150.0.0.0 Safari/537.36"
)
AUTOCATALOG_URL = "https://turbo.az/autocatalog?make={make_id}&model={model_id}"

# Set from --cookie-file / TURBO_COOKIE / TURBO_COOKIE_FILE in main().
REQUEST_HEADERS: dict[str, str] = {
    "User-Agent": USER_AGENT,
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "az-AZ,az;q=0.9,en-US;q=0.8,en;q=0.7,ru;q=0.6",
    "Referer": "https://turbo.az/autocatalog",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "same-origin",
}


def load_catalog(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def load_cookie_header(cookie_file: Path | None = None) -> str | None:
    """
    Load Cookie header for Cloudflare / session bypass.
    Priority: TURBO_COOKIE env → --cookie-file / TURBO_COOKIE_FILE.
    File may be a raw Cookie header line, or name=value lines (one per cookie).
    """
    env_cookie = (os.environ.get("TURBO_COOKIE") or "").strip()
    if env_cookie:
        return env_cookie

    path_str = os.environ.get("TURBO_COOKIE_FILE")
    path = cookie_file or (Path(path_str) if path_str else None)
    if path is None or not path.exists():
        return None

    raw = path.read_text(encoding="utf-8").strip()
    if not raw:
        return None
    # Single-line Cookie header
    if "\n" not in raw and "=" in raw and ":" not in raw.split("=", 1)[0]:
        return " ".join(raw.split())
    # Multi-line name=value (DevTools export style) or "Cookie: ..."
    parts: list[str] = []
    for line in raw.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if line.lower().startswith("cookie:"):
            line = line.split(":", 1)[1].strip()
        # Skip tab-separated DevTools rows — take first column if it looks like name=value
        if "\t" in line:
            line = line.split("\t", 1)[0].strip()
        if "=" not in line:
            continue
        parts.append(line.rstrip(";").strip())
    return "; ".join(parts) if parts else None


def apply_request_auth(*, cookie_file: Path | None = None) -> None:
    cookie = load_cookie_header(cookie_file)
    REQUEST_HEADERS["User-Agent"] = os.environ.get("TURBO_USER_AGENT", USER_AGENT).strip() or USER_AGENT
    if cookie:
        REQUEST_HEADERS["Cookie"] = cookie
        print("Using browser Cookie header for external source requests", flush=True)
    else:
        REQUEST_HEADERS.pop("Cookie", None)


def catalog_fuel_ids(catalog: dict[str, Any]) -> list[str]:
    return [str(f["id"]) for f in catalog.get("fuelTypes") or []]


def catalog_transmission_ids(catalog: dict[str, Any]) -> list[str]:
    return [str(t["id"]) for t in catalog.get("transmissions") or []]


# A tarpitted connection drips a few bytes at a time: urllib's `timeout` is per socket operation,
# so it never fires and one request hung BMW's import for ~18 h (2026-10-16). Every request now
# also has a TOTAL deadline; past it the read is abandoned as a TimeoutError and retried.
REQUEST_IDLE_TIMEOUT_S = 20
REQUEST_TOTAL_DEADLINE_S = 30

# One budget for EVERY process that talks to the source (nightly checker, imports, ad-hoc runs):
# a file lock serialises the "next allowed request" slot across processes, so parallel runs can
# never add up to a burst. A 403/429/503 puts everyone into a shared cool-down.
THROTTLE_FILE = Path(os.environ.get("SOURCE_THROTTLE_FILE", str(Path.home() / ".cache" / "avtoline" / "source-throttle.json")))
# Pace like one slow human reader, never like a crawler (2026-10-19: 2 s spacing + retries on 403
# still ended in 411× HTTP 403). Every request waits MIN_INTERVAL_S plus a random 0..JITTER_S, so
# the gaps are uneven (~8 s average, ≤ ~450 requests/hour) — and is also capped per hour and per day.
MIN_INTERVAL_S = float(os.environ.get("SOURCE_MIN_INTERVAL_S", "6.0"))
JITTER_S = float(os.environ.get("SOURCE_JITTER_S", "4.0"))
HOURLY_CAP = int(os.environ.get("SOURCE_HOURLY_CAP", "450"))
# Daily ceiling back (2026-10-23): with none, the source soft-blocked us (2 h of empty 200 pages)
# after ~3–4k requests in a morning (with the same 6–10 s spacing as now). 3000/day stayed under
# that. 2026-10-24 (user decision): no daily ceiling — the every-year full check needs ~665k
# requests; the pace (spacing + hourly cap) and the breakers (403/429/503, soft-block streak) are
# the protection. SOURCE_DAILY_CAP=<n> sets one again; 0 = none.
DAILY_CAP = int(os.environ.get("SOURCE_DAILY_CAP", "0"))
# Circuit breaker: the FIRST 403/429/503 stops all traffic — no retries, retrying is what turns a
# warning into a ban. Cool-down: 1 h for the first block in 24 h, 12 h for any further one.
FIRST_BLOCK_COOLDOWN_S = float(os.environ.get("SOURCE_FIRST_BLOCK_COOLDOWN_S", str(3600)))
REPEAT_BLOCK_COOLDOWN_S = float(os.environ.get("SOURCE_REPEAT_BLOCK_COOLDOWN_S", str(12 * 3600)))
BLOCK_STATUSES = {403, 429, 503}


class SourceBlockedError(RuntimeError):
    """The source refused us, or today's request budget is spent — stop all traffic for now."""


def _throttle_update(fn):
    import fcntl
    THROTTLE_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(THROTTLE_FILE, "a+") as fh:
        fcntl.flock(fh, fcntl.LOCK_EX)
        fh.seek(0)
        try:
            state = json.loads(fh.read() or "{}")
        except ValueError:
            state = {}
        result = fn(state, time.time())
        fh.seek(0)
        fh.truncate()
        fh.write(json.dumps(state))
        return result


def wait_for_source_slot() -> None:
    """Reserve the next global request slot (shared by every process) and sleep until it.

    Raises SourceBlockedError while a block cool-down is running or the daily budget is spent;
    when the hourly budget is spent the slot moves to the start of the next hour window.
    """
    import random

    def reserve(state, now):
        cooldown = state.get("cooldownUntil", 0.0)
        if cooldown > now:
            raise SourceBlockedError(
                f"source cool-down after HTTP {state.get('lastBlock', {}).get('code')} until "
                f"{time.strftime('%Y-%m-%d %H:%M', time.localtime(cooldown))}")
        start = max(now, state.get("next", 0.0))
        day = time.strftime("%Y-%m-%d", time.localtime(start))
        if state.get("day") != day:
            state["day"], state["dayCount"] = day, 0
        if DAILY_CAP and state["dayCount"] >= DAILY_CAP:
            raise SourceBlockedError(f"daily request budget spent ({DAILY_CAP} on {day}) — continue tomorrow")
        hour_start = state.get("hourStart", 0.0)
        if start - hour_start >= 3600:
            state["hourStart"], state["hourCount"] = start, 0
        elif state.get("hourCount", 0) >= HOURLY_CAP:
            start = hour_start + 3600
            state["hourStart"], state["hourCount"] = start, 0
        state["dayCount"] += 1
        state["hourCount"] = state.get("hourCount", 0) + 1
        state["next"] = start + MIN_INTERVAL_S + random.uniform(0, JITTER_S)
        return start - now

    delay = _throttle_update(reserve)
    if delay > 0:
        time.sleep(delay)


def report_source_block(code: int) -> None:
    """Record a refusal, open the breaker for everyone, and stop the caller (always raises)."""
    def block(state, now):
        recent = [t for t in state.get("blocks24h", []) if now - t < 24 * 3600]
        pause = FIRST_BLOCK_COOLDOWN_S if not recent else REPEAT_BLOCK_COOLDOWN_S
        state["blocks24h"] = recent + [now]
        state["blockStreak"] = int(state.get("blockStreak", 0)) + 1
        state["cooldownUntil"] = max(state.get("cooldownUntil", 0.0), now + pause)
        state["lastBlock"] = {"code": code, "at": now}
        return len(recent) + 1, state["cooldownUntil"]
    count, until = _throttle_update(block)
    msg = (f"source answered HTTP {code} (block #{count} in 24 h) — all source traffic stops until "
           f"{time.strftime('%Y-%m-%d %H:%M', time.localtime(until))}")
    print(f"    {msg}", file=sys.stderr)
    raise SourceBlockedError(msg)


def report_source_ok() -> None:
    def ok(state, now):
        state["blockStreak"] = 0
    _throttle_update(ok)


def source_blocked_now() -> bool:
    """True while a block cool-down is running or today's budget is spent."""
    def check(state, now):
        if state.get("cooldownUntil", 0.0) > now:
            return True
        return state.get("day") == time.strftime("%Y-%m-%d") and DAILY_CAP > 0 and state.get("dayCount", 0) >= DAILY_CAP
    return _throttle_update(check)


def read_with_deadline(resp, deadline_s: float) -> bytes:
    started = time.monotonic()
    chunks: list[bytes] = []
    while True:
        if time.monotonic() - started > deadline_s:
            raise TimeoutError(f"response not complete within {deadline_s:.0f}s (slow/tarpitted connection)")
        chunk = resp.read(65536)
        if not chunk:
            return b"".join(chunks)
        chunks.append(chunk)


def fetch_autocatalog_html(
    make_id: str,
    model_id: str,
    params: dict[str, str] | None = None,
    *,
    max_retries: int = 4,
) -> str:
    qs = f"make={make_id}&model={model_id}"
    for key, value in (params or {}).items():
        if value:
            qs += f"&{key}={value}"
    url = f"https://turbo.az/autocatalog?{qs}"
    last_error: Exception | None = None

    for attempt in range(1, max_retries + 1):
        req = urllib.request.Request(url, headers=dict(REQUEST_HEADERS))
        wait_for_source_slot()
        try:
            with urllib.request.urlopen(req, timeout=REQUEST_IDLE_TIMEOUT_S) as resp:
                body = read_with_deadline(resp, REQUEST_TOTAL_DEADLINE_S).decode("utf-8", errors="replace")
            report_source_ok()
            return body
        except urllib.error.HTTPError as exc:
            last_error = exc
            if exc.code in BLOCK_STATUSES:
                report_source_block(exc.code)   # raises SourceBlockedError — never retry a refusal
            raise
        except (urllib.error.URLError, TimeoutError, ConnectionResetError, ConnectionError, OSError) as exc:
            last_error = exc
            if attempt < max_retries:
                time.sleep(attempt * 10.0)
                continue
            raise

    if last_error:
        raise last_error
    raise RuntimeError("fetch_autocatalog_html failed without error")


def parse_generations_json(html: str) -> list[dict[str, Any]]:
    marker = "window.catalogGenerations = "
    start = html.find(marker)
    if start < 0:
        return []
    start += len(marker)
    data, _ = json.JSONDecoder().raw_decode(html, start)
    return data if isinstance(data, list) else []


def parse_years_label(label: str) -> tuple[int | None, int | None]:
    if not label:
        return None, None
    normalized = label.replace("–", "-").replace("—", "-").strip()
    if "i.z." in normalized.lower():
        m = re.search(r"(\d{4})", normalized)
        if m:
            y = int(m.group(1))
            return y, datetime.now(timezone.utc).year
        return None, None
    parts = [p.strip() for p in normalized.split("-") if p.strip()]
    nums = [int(p) for p in parts if re.fullmatch(r"\d{4}", p)]
    if len(nums) >= 2:
        return min(nums), max(nums)
    if len(nums) == 1:
        return nums[0], nums[0]
    return None, None


def parse_power_hp(raw: Any) -> int | None:
    if raw is None:
        return None
    m = re.search(r"(\d+)", str(raw))
    return int(m.group(1)) if m else None


def parse_liters(raw: Any) -> float | None:
    if not raw or raw == "-":
        return None
    m = re.search(r"([\d.]+)", str(raw))
    return float(m.group(1)) if m else None


def parse_int_field(raw: Any) -> int | None:
    if raw is None or raw == "":
        return None
    if isinstance(raw, int):
        return raw
    m = re.search(r"(\d+)", str(raw))
    return int(m.group(1)) if m else None


def extract_section_int(sections: list[dict[str, Any]], label_contains: str) -> int | None:
    for section in sections or []:
        for field in section.get("fields") or []:
            label = str(field.get("label") or "").lower()
            if label_contains.lower() in label:
                return parse_int_field(field.get("value"))
    return None


def extract_engine_cc(sections: list[dict[str, Any]], liters: float | None) -> int | None:
    for section in sections or []:
        for field in section.get("fields") or []:
            label = str(field.get("label") or "").lower()
            if "həcmi" in label and "sm" in label:
                cc = parse_int_field(field.get("value"))
                if cc:
                    return cc
    if liters is not None:
        return int(round(liters * 1000))
    return None


def normalize_modification(raw: dict[str, Any], category_name: str, category_icon: str | None) -> dict[str, Any] | None:
    if not raw:
        return None
    model = raw.get("model") or {}
    model_id = model.get("id")
    if model_id is None:
        return None

    fuel = raw.get("fuel_type") or {}
    gear = raw.get("gear") or {}
    transmission = raw.get("transmission") or {}
    generation = raw.get("generation") or {}
    category = raw.get("category") or {}

    liters = parse_liters(raw.get("engine_capacity"))
    sections = raw.get("sections") or []
    seats = extract_section_int(sections, "yerlərin sayı")
    doors = extract_section_int(sections, "qapıların sayı")
    engine_cc = extract_engine_cc(sections, liters)
    photos = raw.get("photos") or []
    thumbnails = raw.get("thumbnails") or []

    return {
        "id": str(raw.get("id") or ""),
        "optionName": raw.get("option_name") or "",
        "modelId": str(model_id),
        "modelName": model.get("name") or "",
        "generationId": str(generation.get("id") or ""),
        "generationName": generation.get("name") or "",
        "categoryId": str(category.get("id") or ""),
        "categoryName": category.get("name") or category_name,
        "categoryIcon": category_icon,
        "fuelTypeId": str(fuel.get("id") or ""),
        "fuelTypeName": fuel.get("name") or "",
        "gearId": str(gear.get("id") or "") if gear.get("id") is not None else None,
        "gearName": gear.get("name") or None,
        "transmissionId": str(transmission.get("id") or "") if transmission.get("id") is not None else None,
        "transmissionName": transmission.get("name") or None,
        "engineCapacityLiters": liters,
        "engineVolumeCc": engine_cc,
        "powerHp": parse_power_hp(raw.get("power")),
        "seats": seats,
        "doors": doors,
        "photoUrl": photos[0] if photos else (thumbnails[0] if thumbnails else None),
        "thumbnailUrl": thumbnails[0] if thumbnails else None,
    }


def extract_model_ids(raw_generations: list[dict[str, Any]]) -> set[str]:
    ids: set[str] = set()
    for gen in raw_generations:
        for cat in gen.get("categories") or []:
            mod = normalize_modification(cat.get("modification") or {}, cat.get("name") or "", cat.get("icon"))
            if mod and mod.get("modelId"):
                ids.add(mod["modelId"])
    return ids


def load_spec_model_keys() -> set[str]:
    if not DEFAULT_SPECS.exists():
        return set()
    try:
        with DEFAULT_SPECS.open(encoding="utf-8") as f:
            return set((json.load(f).get("specs") or {}).keys())
    except (json.JSONDecodeError, OSError):
        return set()


def choose_seed_model_ids(
    make: dict[str, Any],
    *,
    spec_keys: set[str],
    max_seeds: int,
) -> list[str]:
    """Pick multiple catalog model ids — autocatalog HTML differs per seed model."""
    make_id = str(make["id"])
    catalog_models = make.get("models") or []
    by_id = {str(m["id"]): m["name"] for m in catalog_models}
    seeds: list[str] = []

    if catalog_models:
        seeds.append(str(catalog_models[0]["id"]))

    prefixes = MAKE_MODEL_PREFIXES.get(make_id, [])
    for prefix in prefixes:
        for model_id, name in by_id.items():
            if name.startswith(prefix) or name == prefix:
                seeds.append(model_id)

    for key in sorted(spec_keys):
        if not key.startswith(f"{make_id}:"):
            continue
        model_id = key.split(":", 1)[1]
        if model_id in by_id:
            seeds.append(model_id)

    return list(dict.fromkeys(seeds))[:max_seeds]


def fetch_raw_generations_for_make(
    make_id: str,
    seed_model_ids: list[str],
    *,
    delay: float,
    max_retries: int,
) -> tuple[list[dict[str, Any]], str | None]:
    """
    Returns (generations, error_tag).
    error_tag is set when every seed failed (e.g. 'HTTP 403') — do not treat as empty catalog.
    """
    merged: list[dict[str, Any]] = []
    known_models: set[str] = set()
    last_fail: str | None = None
    any_http_ok = False

    for i, seed_id in enumerate(seed_model_ids, start=1):
        raw: list[dict[str, Any]] = []
        for attempt in range(1, max_retries + 1):
            try:
                html = fetch_autocatalog_html(make_id, seed_id)
                raw = parse_generations_json(html)
                any_http_ok = True
                last_fail = None
                break
            except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError) as exc:
                if isinstance(exc, urllib.error.HTTPError):
                    last_fail = f"HTTP {exc.code}"
                else:
                    last_fail = type(exc).__name__
                if attempt == max_retries:
                    print(f"    seed {i}/{len(seed_model_ids)} model={seed_id}: FAILED {exc}", file=sys.stderr)
                else:
                    backoff = attempt * 3.0
                    if isinstance(exc, urllib.error.HTTPError) and exc.code in {403, 429}:
                        backoff = attempt * 10.0
                    time.sleep(backoff)

        if not raw:
            if delay > 0:
                time.sleep(delay)
            continue

        new_models = extract_model_ids(raw) - known_models
        if new_models or not known_models:
            merged.extend(raw)
            known_models |= extract_model_ids(raw)
            print(
                f"    seed {i}/{len(seed_model_ids)} model={seed_id}: "
                f"+{len(new_models)} models (total {len(known_models)})",
                flush=True,
            )
        elif len(seed_model_ids) > 1:
            print(f"    seed {i}/{len(seed_model_ids)} model={seed_id}: no new models, skip", flush=True)

        if delay > 0:
            time.sleep(delay)

    if not merged and not any_http_ok and last_fail:
        return [], last_fail
    return merged, None


def extract_targets(raw_generations: list[dict[str, Any]]) -> set[tuple[str, str]]:
    targets: set[tuple[str, str]] = set()
    for gen in raw_generations:
        gen_id = str(gen.get("id") or "")
        for cat in gen.get("categories") or []:
            mod = normalize_modification(cat.get("modification") or {}, cat.get("name") or "", cat.get("icon"))
            if mod and mod.get("modelId") and gen_id:
                targets.add((mod["modelId"], gen_id))
    return targets


def discovery_param_combos(fuel_ids: list[str], trans_ids: list[str]) -> list[dict[str, str]]:
    combos: list[dict[str, str]] = [{}]
    combos.extend({"fuel_type": ft} for ft in fuel_ids)
    combos.extend({"fuel_type": ft, "transmission": tr} for ft, tr in product(fuel_ids, trans_ids))
    return combos


def discover_modifications_for_target(
    make_id: str,
    model_id: str,
    generation_id: str,
    fuel_ids: list[str],
    trans_ids: list[str],
    *,
    discover_delay: float,
    discover_workers: int,
) -> list[dict[str, Any]]:
    """Fetch all modification variants external source exposes via fuel/transmission params."""
    seen: dict[str, dict[str, Any]] = {}
    lock = threading.Lock()
    combos = discovery_param_combos(fuel_ids, trans_ids)

    def fetch_combo(params: dict[str, str]) -> list[dict[str, Any]]:
        found: list[dict[str, Any]] = []
        try:
            html = fetch_autocatalog_html(
                make_id,
                model_id,
                {"generation_id": generation_id, **params},
            )
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ConnectionResetError, ConnectionError, OSError):
            return found

        for gen in parse_generations_json(html):
            if str(gen.get("id") or "") != generation_id:
                continue
            for cat in gen.get("categories") or []:
                mod = normalize_modification(cat.get("modification") or {}, cat.get("name") or "", cat.get("icon"))
                if not mod or mod.get("modelId") != model_id:
                    continue
                mod_id = mod.get("id")
                if mod_id:
                    found.append(mod)

        if discover_delay > 0:
            time.sleep(discover_delay)
        return found

    workers = max(1, discover_workers)
    with ThreadPoolExecutor(max_workers=workers) as executor:
        futures = [executor.submit(fetch_combo, params) for params in combos]
        for future in as_completed(futures):
            try:
                result = future.result()
            except Exception as exc:
                print(f"    discovery combo error (skipped): {exc}", file=sys.stderr, flush=True)
                continue
            for mod in result:
                mod_id = mod.get("id")
                if not mod_id:
                    continue
                with lock:
                    if mod_id not in seen:
                        seen[mod_id] = mod

    return list(seen.values())


def build_make_shard(
    make_id: str,
    make_name: str,
    raw_generations: list[dict[str, Any]],
    model_names: dict[str, str],
    discovered: dict[tuple[str, str], list[dict[str, Any]]],
) -> dict[str, Any]:
    models: dict[str, dict[str, Any]] = {}

    for gen in raw_generations:
        gen_id = str(gen.get("id") or "")
        gen_name = gen.get("name") or ""
        years_label = gen.get("years") or ""
        year_from, year_to = parse_years_label(years_label)

        for cat in gen.get("categories") or []:
            base_mod = normalize_modification(cat.get("modification") or {}, cat.get("name") or "", cat.get("icon"))
            if not base_mod:
                continue

            model_id = base_mod["modelId"]
            target_mods = discovered.get((model_id, gen_id)) or [base_mod]

            if model_id not in models:
                models[model_id] = {
                    "modelId": model_id,
                    "modelName": model_names.get(model_id) or base_mod["modelName"],
                    "generations": {},
                }

            gen_key = f"{gen_id}:{years_label}"
            gen_bucket = models[model_id]["generations"].setdefault(
                gen_key,
                {
                    "id": gen_id,
                    "name": gen_name,
                    "yearsLabel": years_label,
                    "yearFrom": year_from,
                    "yearTo": year_to,
                    "photoUrl": base_mod.get("photoUrl"),
                    "thumbnailUrl": base_mod.get("thumbnailUrl"),
                    "categories": {},
                },
            )

            if not gen_bucket.get("photoUrl") and base_mod.get("photoUrl"):
                gen_bucket["photoUrl"] = base_mod["photoUrl"]
                gen_bucket["thumbnailUrl"] = base_mod.get("thumbnailUrl")

            cat_id = base_mod["categoryId"] or base_mod["categoryName"]
            cat_bucket = gen_bucket["categories"].setdefault(
                cat_id,
                {
                    "id": base_mod["categoryId"],
                    "name": base_mod["categoryName"],
                    "icon": base_mod.get("categoryIcon"),
                    "modifications": [],
                },
            )

            existing_ids = {m["id"] for m in cat_bucket["modifications"]}
            for mod in target_mods:
                if mod.get("categoryId") and mod["categoryId"] != cat_bucket["id"]:
                    continue
                if mod.get("categoryName") and mod["categoryName"] != cat_bucket["name"]:
                    continue
                mod_key = mod.get("id")
                if mod_key and mod_key not in existing_ids:
                    cat_bucket["modifications"].append(mod)
                    existing_ids.add(mod_key)

    result_models: list[dict[str, Any]] = []
    for model_id, model_data in sorted(models.items(), key=lambda x: x[1]["modelName"].lower()):
        generations = []
        for gen_data in model_data["generations"].values():
            categories = list(gen_data["categories"].values())
            categories.sort(key=lambda c: c["name"])
            gen_data["categories"] = categories
            generations.append(gen_data)
        generations.sort(key=lambda g: (g.get("yearFrom") or 0, g.get("name") or ""))
        result_models.append({
            "modelId": model_data["modelId"],
            "modelName": model_data["modelName"],
            "generations": generations,
        })

    return {
        "version": 1,
        "source": "cars-catalog",
        "makeId": make_id,
        "makeName": make_name,
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "fetchStatus": STATUS_OK,
        "note": "Full autocatalog tree with modification discovery.",
        "modelCount": len(result_models),
        "models": result_models,
    }


def load_checkpoint_doc() -> dict[str, Any]:
    if not CHECKPOINT_FILE.exists():
        return {"completedMakeIds": [], "makes": {}, "updatedAt": None}
    try:
        with CHECKPOINT_FILE.open(encoding="utf-8") as f:
            data = json.load(f)
        if not isinstance(data, dict):
            return {"completedMakeIds": [], "makes": {}, "updatedAt": None}
        data.setdefault("completedMakeIds", [])
        data.setdefault("makes", {})
        return data
    except (json.JSONDecodeError, OSError):
        return {"completedMakeIds": [], "makes": {}, "updatedAt": None}


def load_checkpoint() -> set[str]:
    data = load_checkpoint_doc()
    return set(str(x) for x in data.get("completedMakeIds") or [])


def save_checkpoint(
    completed: set[str],
    *,
    make_update: dict[str, Any] | None = None,
    catalog_make_ids: list[str] | None = None,
) -> None:
    """
    Merge completed ids + per-make status so we always know:
      ok / empty_on_source / skipped_rate_limit / failed / remaining
    """
    CHECKPOINT_FILE.parent.mkdir(parents=True, exist_ok=True)
    doc = load_checkpoint_doc()
    merged_ids = set(str(x) for x in (doc.get("completedMakeIds") or [])) | {str(x) for x in completed}
    makes: dict[str, Any] = dict(doc.get("makes") or {})

    if make_update:
        mid = str(make_update["makeId"])
        prev = dict(makes.get(mid) or {})
        prev.update(make_update)
        prev["updatedAt"] = datetime.now(timezone.utc).isoformat()
        makes[mid] = prev
        status = prev.get("status")
        # Terminal "done for resume" statuses stay in completedMakeIds.
        if status in {STATUS_OK, STATUS_EMPTY, STATUS_RATE_LIMIT}:
            merged_ids.add(mid)
        elif status == STATUS_FAILED:
            # Keep out of completed so --resume retries; still recorded under makes.
            merged_ids.discard(mid)

    summary = _checkpoint_summary(merged_ids, makes, catalog_make_ids)
    payload = {
        "completedMakeIds": sorted(merged_ids, key=lambda x: int(x) if x.isdigit() else x),
        "makes": dict(sorted(makes.items(), key=lambda kv: int(kv[0]) if kv[0].isdigit() else kv[0])),
        "summary": summary,
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "note": (
            "Per-make status in makes{}. "
            "skipped_rate_limit / empty_on_source / ok are in completedMakeIds (resume skips). "
            "failed stays out of completedMakeIds so --resume retries. "
            "Re-run rate-limited with --force-refetch --make-id <id>."
        ),
    }
    tmp = CHECKPOINT_FILE.with_suffix(".tmp")
    with tmp.open("w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write("\n")
    tmp.replace(CHECKPOINT_FILE)


def _checkpoint_summary(
    completed_ids: set[str],
    makes: dict[str, Any],
    catalog_make_ids: list[str] | None,
) -> dict[str, Any]:
    by_status: dict[str, list[str]] = {
        STATUS_OK: [],
        STATUS_EMPTY: [],
        STATUS_RATE_LIMIT: [],
        STATUS_FAILED: [],
        STATUS_IN_PROGRESS: [],
    }
    for mid, info in makes.items():
        st = str(info.get("status") or "")
        if st in by_status:
            by_status[st].append(str(mid))

    catalog_ids = [str(x) for x in (catalog_make_ids or [])]
    remaining = [mid for mid in catalog_ids if mid not in completed_ids] if catalog_ids else []

    return {
        "ok": len(by_status[STATUS_OK]),
        "empty_on_source": len(by_status[STATUS_EMPTY]),
        "skipped_rate_limit": len(by_status[STATUS_RATE_LIMIT]),
        "failed": len(by_status[STATUS_FAILED]),
        "in_progress": len(by_status[STATUS_IN_PROGRESS]),
        "completedMakeIds": len(completed_ids),
        "remaining": len(remaining),
        "remainingMakeIds": remaining[:50],  # cap list size in checkpoint
        "remainingMakeIdsTruncated": max(0, len(remaining) - 50),
        "failedMakeIds": by_status[STATUS_FAILED],
        "rateLimitedMakeIds": by_status[STATUS_RATE_LIMIT],
        "emptyMakeIds": by_status[STATUS_EMPTY],
    }


def print_checkpoint_status(catalog_make_ids: list[str] | None = None) -> None:
    doc = load_checkpoint_doc()
    summary = doc.get("summary") or _checkpoint_summary(
        set(str(x) for x in doc.get("completedMakeIds") or []),
        dict(doc.get("makes") or {}),
        catalog_make_ids,
    )
    print("=== catalog fetch status ===", flush=True)
    print(
        f"  ok={summary.get('ok', 0)}  empty={summary.get('empty_on_source', 0)}  "
        f"rate_limited={summary.get('skipped_rate_limit', 0)}  failed={summary.get('failed', 0)}  "
        f"remaining={summary.get('remaining', '?')}",
        flush=True,
    )
    for label, key in (
        ("failed", "failedMakeIds"),
        ("rate_limited", "rateLimitedMakeIds"),
        ("empty", "emptyMakeIds"),
    ):
        ids = summary.get(key) or []
        if ids:
            print(f"  {label}: {', '.join(ids)}", flush=True)
    rem = summary.get("remainingMakeIds") or []
    trunc = summary.get("remainingMakeIdsTruncated") or 0
    if rem:
        extra = f" (+{trunc} more)" if trunc else ""
        print(f"  remaining sample: {', '.join(rem)}{extra}", flush=True)


def record_make_status(
    completed: set[str],
    *,
    make_id: str,
    make_name: str,
    status: str,
    note: str,
    catalog_make_ids: list[str] | None = None,
    **extra: Any,
) -> None:
    update = {
        "makeId": make_id,
        "makeName": make_name,
        "status": status,
        "note": note,
        **extra,
    }
    if status in {STATUS_OK, STATUS_EMPTY, STATUS_RATE_LIMIT}:
        completed.add(make_id)
    elif status == STATUS_FAILED:
        completed.discard(make_id)
    save_checkpoint(completed, make_update=update, catalog_make_ids=catalog_make_ids)


def shard_looks_complete(path: Path) -> bool:
    """True when shard is finished work (has models, or confirmed empty / rate-limit skip)."""
    try:
        with path.open(encoding="utf-8") as f:
            data = json.load(f)
        if data.get("fetchStatus") in {STATUS_EMPTY, STATUS_RATE_LIMIT}:
            return True
        models = data.get("models") or []
        return isinstance(models, list) and len(models) > 0
    except (json.JSONDecodeError, OSError, TypeError):
        return False


def build_empty_shard(make_id: str, make_name: str) -> dict[str, Any]:
    """Make exists in catalog but autocatalog returns no generations."""
    return {
        "version": 1,
        "source": "external-catalog",
        "makeId": make_id,
        "makeName": make_name,
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "fetchStatus": STATUS_EMPTY,
        "modelCount": 0,
        "models": [],
        "note": "Autocatalog returned catalogGenerations=[]; no tree to fetch.",
    }


def build_rate_limit_shard(make_id: str, make_name: str, detail: str) -> dict[str, Any]:
    return {
        "version": 1,
        "source": "external-catalog",
        "makeId": make_id,
        "makeName": make_name,
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "fetchStatus": STATUS_RATE_LIMIT,
        "modelCount": 0,
        "models": [],
        "note": (
            f"Skipped after HTTP error during catalog fetch ({detail}); "
            "re-run with --force-refetch --make-id later if needed."
        ),
    }


def sync_checkpoint_from_shards(output_dir: Path, completed: set[str]) -> set[str]:
    """Backfill checkpoint completed ids + per-make status from on-disk shards."""
    doc = load_checkpoint_doc()
    makes_map: dict[str, Any] = dict(doc.get("makes") or {})
    added_ids = 0
    added_status = 0

    for path in sorted(output_dir.glob("*.json")):
        if path.name.startswith("."):
            continue
        make_id = path.stem
        if not shard_looks_complete(path):
            continue
        try:
            with path.open(encoding="utf-8") as f:
                data = json.load(f)
        except (json.JSONDecodeError, OSError):
            continue

        if make_id not in completed:
            completed.add(make_id)
            added_ids += 1

        fetch_status = data.get("fetchStatus")
        if fetch_status == STATUS_EMPTY:
            status = STATUS_EMPTY
        elif fetch_status == STATUS_RATE_LIMIT:
            status = STATUS_RATE_LIMIT
        else:
            status = STATUS_OK

        prev = makes_map.get(make_id) or {}
        # Don't overwrite a richer live status with a weaker backfill unless missing.
        if prev.get("status") in {STATUS_OK, STATUS_EMPTY, STATUS_RATE_LIMIT, STATUS_FAILED} and prev.get("note"):
            # Still refresh counts if missing
            if "modelCount" not in prev:
                prev["modelCount"] = data.get("modelCount") or len(data.get("models") or [])
                makes_map[make_id] = prev
            continue

        makes_map[make_id] = {
            "makeId": make_id,
            "makeName": str(data.get("makeName") or make_id),
            "status": status,
            "note": data.get("note")
            or (
                "Restored from on-disk shard (full tree)."
                if status == STATUS_OK
                else str(fetch_status or status)
            ),
            "modelCount": data.get("modelCount") or len(data.get("models") or []),
            "updatedAt": data.get("fetchedAt") or datetime.now(timezone.utc).isoformat(),
        }
        added_status += 1

    if added_ids or added_status:
        # Persist via save_checkpoint with merged makes
        CHECKPOINT_FILE.parent.mkdir(parents=True, exist_ok=True)
        # Seed doc makes then save
        seeded = load_checkpoint_doc()
        seeded["makes"] = makes_map
        seeded["completedMakeIds"] = sorted(completed, key=lambda x: int(x) if x.isdigit() else x)
        tmp = CHECKPOINT_FILE.with_suffix(".tmp")
        with tmp.open("w", encoding="utf-8") as f:
            json.dump(seeded, f, ensure_ascii=False, indent=2)
            f.write("\n")
        tmp.replace(CHECKPOINT_FILE)
        save_checkpoint(completed)  # recompute summary
        print(
            f"Synced checkpoint from shards: +{added_ids} ids, +{added_status} status entries "
            f"(completed={len(completed)})",
            flush=True,
        )
    return completed

def iter_makes(
    catalog: dict[str, Any],
    *,
    popular_only: bool,
    make_ids: list[str] | None,
) -> list[dict[str, Any]]:
    popular = set(catalog.get("popularMakeIds") or [])
    makes = catalog.get("makes") or []
    if make_ids:
        id_set = set(make_ids)
        return [m for m in makes if str(m["id"]) in id_set]
    if popular_only:
        order = {mid: idx for idx, mid in enumerate(POPULAR_MAKE_ORDER)}
        popular_makes = [m for m in makes if str(m["id"]) in popular]
        popular_makes.sort(key=lambda m: order.get(str(m["id"]), 999))
        return popular_makes
    return makes


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch external source autocatalog generation trees")
    parser.add_argument("--catalog", type=Path, default=DEFAULT_CATALOG)
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR)
    parser.add_argument("--popular-only", action="store_true")
    parser.add_argument("--make-id", action="append", dest="make_ids")
    parser.add_argument("--delay", type=float, default=0.4, help="Seconds between make requests")
    parser.add_argument(
        "--discover-delay",
        type=float,
        default=0.06,
        help="Seconds between modification discovery requests (per worker)",
    )
    parser.add_argument(
        "--discover-workers",
        type=int,
        default=2,
        help="Parallel workers for modification discovery per target",
    )
    parser.add_argument("--skip-discovery", action="store_true", help="Only store default modification per category")
    parser.add_argument(
        "--discovery-progress-every",
        type=int,
        default=5,
        help="Print discovery progress every N model/generation targets (default 5)",
    )
    parser.add_argument("--resume", action="store_true", help="Skip makes already in checkpoint / on-disk shards")
    parser.add_argument("--force-refetch", action="store_true", help="Ignore checkpoint for selected makes")
    parser.add_argument(
        "--cookie-file",
        type=Path,
        default=None,
        help="Browser Cookie header file (or set TURBO_COOKIE / TURBO_COOKIE_FILE). Do not commit.",
    )
    parser.add_argument(
        "--multi-seed",
        action="store_true",
        help="Fetch autocatalog with multiple model seeds per make (recommended for Mercedes)",
    )
    parser.add_argument(
        "--max-seeds",
        type=int,
        default=80,
        help="Max seed model ids per make when --multi-seed is set",
    )
    parser.add_argument("--max-retries", type=int, default=3)
    parser.add_argument(
        "--status",
        action="store_true",
        help="Print checkpoint status (ok / failed / rate_limited / remaining) and exit",
    )
    args = parser.parse_args()
    apply_request_auth(cookie_file=args.cookie_file)

    if not args.catalog.exists():
        print(f"Catalog not found: {args.catalog}. Run catalog:fetch first.", file=sys.stderr)
        return 1

    catalog = load_catalog(args.catalog)
    catalog_make_ids = [str(m["id"]) for m in (catalog.get("makes") or [])]
    fuel_ids = catalog_fuel_ids(catalog)
    trans_ids = catalog_transmission_ids(catalog)
    makes = iter_makes(catalog, popular_only=args.popular_only, make_ids=args.make_ids)
    if not makes:
        print("No makes to fetch.", file=sys.stderr)
        return 1

    if args.status:
        completed = load_checkpoint()
        completed = sync_checkpoint_from_shards(args.output_dir, completed)
        save_checkpoint(completed, catalog_make_ids=catalog_make_ids)
        print_checkpoint_status(catalog_make_ids)
        return 0

    use_multi_seed = args.multi_seed or args.popular_only or bool(args.make_ids)
    spec_keys = load_spec_model_keys() if use_multi_seed else set()

    args.output_dir.mkdir(parents=True, exist_ok=True)
    completed = load_checkpoint()
    completed = sync_checkpoint_from_shards(args.output_dir, completed)
    if args.force_refetch:
        for make in makes:
            completed.discard(str(make["id"]))

    save_checkpoint(completed, catalog_make_ids=catalog_make_ids)
    print_checkpoint_status(catalog_make_ids)

    ok = 0
    skipped = 0
    failed: list[str] = []

    for i, make in enumerate(makes, start=1):
        make_id = str(make["id"])
        make_name = make["name"]

        if make_id in completed:
            skipped += 1
            continue

        models = make.get("models") or []
        if not models:
            print(f"[{i}/{len(makes)}] {make_name} ({make_id}): no models, skip")
            record_make_status(
                completed,
                make_id=make_id,
                make_name=make_name,
                status=STATUS_EMPTY,
                note="Make has no models in vehicle-catalog.json.",
                catalog_make_ids=catalog_make_ids,
            )
            continue

        first_model_id = str(models[0]["id"])
        model_names = {str(m["id"]): m["name"] for m in models}

        record_make_status(
            completed,
            make_id=make_id,
            make_name=make_name,
            status=STATUS_IN_PROGRESS,
            note="Fetch started.",
            catalog_make_ids=catalog_make_ids,
        )
        completed.discard(make_id)
        save_checkpoint(completed, catalog_make_ids=catalog_make_ids)

        raw_gens: list[dict[str, Any]] = []
        fetch_error: str | None = None
        if use_multi_seed:
            seed_ids = choose_seed_model_ids(make, spec_keys=spec_keys, max_seeds=args.max_seeds)
            print(
                f"[{i}/{len(makes)}] {make_name} ({make_id}): "
                f"fetching {len(seed_ids)} seed models...",
                flush=True,
            )
            raw_gens, fetch_error = fetch_raw_generations_for_make(
                make_id,
                seed_ids,
                delay=args.delay,
                max_retries=args.max_retries,
            )
        else:
            for attempt in range(1, args.max_retries + 1):
                try:
                    html = fetch_autocatalog_html(make_id, first_model_id)
                    raw_gens = parse_generations_json(html)
                    fetch_error = None
                    break
                except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError) as exc:
                    if isinstance(exc, urllib.error.HTTPError):
                        fetch_error = f"HTTP {exc.code}"
                    else:
                        fetch_error = type(exc).__name__
                    if attempt == args.max_retries:
                        print(f"[{i}/{len(makes)}] {make_name} ({make_id}): FAILED {exc}", file=sys.stderr)
                        failed.append(make_id)
                        if isinstance(exc, urllib.error.HTTPError) and exc.code in {403, 429}:
                            print("  rate limited — pausing 90s before next make", flush=True)
                            time.sleep(90)
                    else:
                        backoff = attempt * 3.0
                        if isinstance(exc, urllib.error.HTTPError) and exc.code in {403, 429}:
                            backoff = attempt * 10.0
                        time.sleep(backoff)

        if fetch_error and not raw_gens:
            out_path = args.output_dir / f"{make_id}.json"
            is_rate = fetch_error.startswith("HTTP 403") or fetch_error.startswith("HTTP 429")
            if is_rate:
                shard = build_rate_limit_shard(make_id, make_name, fetch_error)
                with out_path.open("w", encoding="utf-8") as f:
                    json.dump(shard, f, ensure_ascii=False, indent=2)
                    f.write("\n")
                record_make_status(
                    completed,
                    make_id=make_id,
                    make_name=make_name,
                    status=STATUS_RATE_LIMIT,
                    note=shard["note"],
                    catalog_make_ids=catalog_make_ids,
                )
                print(
                    f"[{i}/{len(makes)}] {make_name} ({make_id}): "
                    f"skipped ({fetch_error}) — noted in checkpoint; "
                    f"re-run with --force-refetch --make-id {make_id}",
                    flush=True,
                )
            else:
                if make_id not in failed:
                    failed.append(make_id)
                record_make_status(
                    completed,
                    make_id=make_id,
                    make_name=make_name,
                    status=STATUS_FAILED,
                    note=f"Fetch failed: {fetch_error}. Will retry on --resume.",
                    catalog_make_ids=catalog_make_ids,
                )
            if args.delay > 0:
                time.sleep(args.delay)
            continue

        if not raw_gens:
            out_path = args.output_dir / f"{make_id}.json"
            empty = build_empty_shard(make_id, make_name)
            with out_path.open("w", encoding="utf-8") as f:
                json.dump(empty, f, ensure_ascii=False, indent=2)
                f.write("\n")
            record_make_status(
                completed,
                make_id=make_id,
                make_name=make_name,
                status=STATUS_EMPTY,
                note=empty["note"],
                modelCount=0,
                catalog_make_ids=catalog_make_ids,
            )
            print(
                f"[{i}/{len(makes)}] {make_name} ({make_id}): "
                f"empty on source — marked done (no generations)",
                flush=True,
            )
            if args.delay > 0:
                time.sleep(args.delay)
            continue

        discovered: dict[tuple[str, str], list[dict[str, Any]]] = {}
        if not args.skip_discovery:
            targets = extract_targets(raw_gens)
            combos_n = len(discovery_param_combos(fuel_ids, trans_ids))
            est_min = (len(targets) * combos_n * max(args.discover_delay, 0.05)) / 60.0
            print(
                f"[{i}/{len(makes)}] {make_name} ({make_id}): discovering mods for "
                f"{len(targets)} model/generation pairs "
                f"(~{combos_n} requests each, ~{est_min:.0f} min at delay={args.discover_delay}s)...",
                flush=True,
            )
            t0 = time.monotonic()
            for j, (model_id, gen_id) in enumerate(sorted(targets), start=1):
                mods = discover_modifications_for_target(
                    make_id,
                    model_id,
                    gen_id,
                    fuel_ids,
                    trans_ids,
                    discover_delay=args.discover_delay,
                    discover_workers=args.discover_workers,
                )
                discovered[(model_id, gen_id)] = mods
                every = max(1, args.discovery_progress_every)
                if j % every == 0 or j == len(targets):
                    elapsed = time.monotonic() - t0
                    rate = j / elapsed if elapsed > 0 else 0
                    remain = (len(targets) - j) / rate / 60.0 if rate > 0 else 0
                    print(
                        f"  ... {j}/{len(targets)} targets "
                        f"({len(mods)} mods last, {elapsed/60:.1f} min elapsed, ~{remain:.0f} min left)",
                        flush=True,
                    )
                    record_make_status(
                        completed,
                        make_id=make_id,
                        make_name=make_name,
                        status=STATUS_IN_PROGRESS,
                        note=f"Discovery {j}/{len(targets)} targets.",
                        discoveryDone=j,
                        discoveryTotal=len(targets),
                        catalog_make_ids=catalog_make_ids,
                    )
                    completed.discard(make_id)

        shard = build_make_shard(make_id, make_name, raw_gens, model_names, discovered)
        if args.skip_discovery:
            shard["note"] = (
                "Default modifications only (--skip-discovery); "
                "fuel/trans variants not expanded."
            )
        out_path = args.output_dir / f"{make_id}.json"
        with out_path.open("w", encoding="utf-8") as f:
            json.dump(shard, f, ensure_ascii=False, indent=2)
            f.write("\n")

        mod_count = sum(
            len(c.get("modifications") or [])
            for m in shard["models"]
            for g in m.get("generations") or []
            for c in g.get("categories") or []
        )
        record_make_status(
            completed,
            make_id=make_id,
            make_name=make_name,
            status=STATUS_OK,
            note=shard.get("note") or "Full autocatalog tree.",
            modelCount=shard["modelCount"],
            modificationCount=mod_count,
            catalog_make_ids=catalog_make_ids,
        )
        ok += 1
        print(
            f"[{i}/{len(makes)}] {make_name} ({make_id}): "
            f"{shard['modelCount']} models, {len(raw_gens)} raw generations, {mod_count} modifications",
            flush=True,
        )

        if args.delay > 0:
            time.sleep(args.delay)

    save_checkpoint(completed, catalog_make_ids=catalog_make_ids)
    print(f"\nDone: {ok} written, {skipped} skipped, {len(failed)} failed", flush=True)
    print_checkpoint_status(catalog_make_ids)
    if failed:
        print(f"Failed make ids: {', '.join(failed)}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
