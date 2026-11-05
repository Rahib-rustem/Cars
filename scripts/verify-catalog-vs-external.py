#!/usr/bin/env python3
"""
Daily, slow, resumable verification: compares our stored
backend/src/main/resources/data/vehicle-generations/{makeId}.json against
live external-source data, model by model — generation names/years/photo, and every
modification's fuel type, engine volume, horsepower, transmission, drivetrain,
doors and seats.

This is deliberately NOT the import script (fetch-external-autocatalog.py) —
that one WRITES the catalog; this one only READS the external source and REPORTS
differences, so it can run safely, slowly, and on a schedule without ever
touching the stored data. It reuses that script's own (already-working) fetch
and discovery functions instead of re-implementing the external-source-specific
parsing — see IMPORT_SCRIPT below.

State: scripts/catalog-verify/state.json — one entry per "{makeId}:{modelId}",
  never checked twice for no reason (stale ones are re-checked after
  --recheck-after-days). This is how the script "remembers" progress across
  daily runs and how you always know what's checked vs not.
Report: scripts/catalog-verify/report.md — appended every run, newest on top.
Checklist: scripts/catalog-verify/checklist.md — regenerated in full every run
  from state + the whole catalog, every make/model on its own line (✅/⚠️/❌/⏳
  — checked or not, istifadəçi: "yoxlanılanlar göstərilməlidir ki siyahını
  update edə bilək"), with the years each generation covers next to it.

Usage:
  python3 scripts/verify-catalog-vs-external.py                  # today's slow batch
  python3 scripts/verify-catalog-vs-external.py --limit 10        # smaller batch
  python3 scripts/verify-catalog-vs-external.py --status          # progress only, no network
  python3 scripts/verify-catalog-vs-external.py --make-id 23      # just one make
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import re
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
IMPORT_SCRIPT = REPO_ROOT / "scripts" / "fetch-external-autocatalog.py"
CATALOG_PATH = REPO_ROOT / "backend/src/main/resources/data/vehicle-catalog.json"
SUGGESTIONS_PATH = REPO_ROOT / "backend/src/main/resources/data/vehicle-picker-suggestions.json"
GENERATIONS_DIR = REPO_ROOT / "backend/src/main/resources/data/vehicle-generations"
STATE_DIR = REPO_ROOT / "scripts" / "catalog-verify"
STATE_PATH = STATE_DIR / "state.json"
# Exactly what the source returned for each checked model (same shape as our shards), so a fix
# is copied from the source's own answer, never re-typed: scripts/apply-verified-snapshots.py.
SNAPSHOT_DIR = STATE_DIR / "snapshots"
REPORT_PATH = STATE_DIR / "report.md"
CHECKLIST_PATH = STATE_DIR / "checklist.md"

PARITY_DIR = REPO_ROOT / "docs" / "catalog-parity"

DEFAULT_LIMIT = 20
DEFAULT_DELAY = 1.0  # seconds between models per worker
DEFAULT_WORKERS = 3  # models checked in parallel; × --discover-workers requests in flight
RECHECK_AFTER_DAYS_DEFAULT = 30


def load_fetcher():
    """Import fetch-external-autocatalog.py as a module despite the hyphenated
    filename — reuses its already-tested the external source fetch/parse/discovery
    functions instead of duplicating them (and risking a second, drifting
    copy of fragile HTML-scraping logic)."""
    spec = importlib.util.spec_from_file_location("fetch_external_autocatalog", IMPORT_SCRIPT)
    module = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(module)
    return module


def load_json(path: Path) -> Any:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def save_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    with tmp.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2, sort_keys=True)
    tmp.replace(path)


def load_state() -> dict[str, Any]:
    if STATE_PATH.exists():
        return load_json(STATE_PATH)
    return {"version": 1, "entries": {}}


# Avtoline only lists passenger vehicles ("minik avtomobilləri") — istifadəçi:
# "Unutma ki bizdə yalnız minik avtomobilləridir, yalnız minik avtomobillərini
# yoxlayacayıq". vehicle-catalog.json's own body-type categories (Sedan,
# Hetçbek, Offroader/SUV, Universal, Pikap, Minivan, Van...) are already all
# passenger-vehicle types — there's no truck/bus/moto category at all — so the
# only real outliers are whole MAKES that build heavy trucks or motorcycles,
# not passenger cars. Short, explicit denylist rather than guessing at all 364
# make names; extend this if a daily run turns up another one.
NON_PASSENGER_MAKE_NAMES = {
    "KamAz",       # heavy trucks only
    "International",  # heavy trucks only (US)
    "KTM",         # motorcycles only
    "Piaggio",     # scooters/mopeds
}


def grouped_model_ids(make: dict[str, Any]) -> set[str]:
    """Model ids folded into a NAMED group (e.g. BMW "530" under "5-series",
    Mercedes "230 E" under "E-Class") — our own picker (ModelPickerPanel,
    pickerModelsForMake) never offers these as their own pick, only the group
    itself, which already resolves correctly via buildGroupProfile. Diffing
    "230 E" against a live per-model fetch is pointless noise: no real user
    can ever reach that exact modelId through the UI, so a live-data miss on
    it isn't a mismatch worth reporting — istifadəçi's own 530/Cerato Koup
    findings is what this guards against turning into hundreds of false
    positives (same fix applied to find-catalog-gaps.py)."""
    ids: set[str] = set()
    for g in make.get("modelGroups", []) or []:
        if g.get("name") and g.get("id"):
            for mo in g.get("models", []) or []:
                ids.add(mo["id"])
    return ids


def build_priority_list(fetcher, catalog: dict[str, Any], suggestions: dict[str, list[str]]) -> list[tuple[str, str, str, str]]:
    """(makeId, modelId, makeName, modelName), popular makes first (fetcher's own
    POPULAR_MAKE_ORDER), then remaining makes by adCount; within a make, models
    whose name is in that make's picker-suggestions list first (same order the
    "suggested" chips use), then everything else alphabetically. Truck/moto-only
    makes (NON_PASSENGER_MAKE_NAMES) are skipped entirely, as are models folded
    into a named group (grouped_model_ids — unreachable as their own pick)."""
    makes_by_id = {
        m["id"]: m for m in catalog["makes"] if m["name"] not in NON_PASSENGER_MAKE_NAMES
    }
    popular_ids = [mid for mid in fetcher.POPULAR_MAKE_ORDER if mid in makes_by_id]
    rest_ids = sorted(
        (mid for mid in makes_by_id if mid not in popular_ids),
        key=lambda mid: -(makes_by_id[mid].get("adCount") or 0),
    )
    ordered_make_ids = popular_ids + rest_ids

    result: list[tuple[str, str, str, str]] = []
    for make_id in ordered_make_ids:
        make = makes_by_id[make_id]
        # Group members ARE checked (2026-10-19): a series group's picker profile is built from
        # its members' data, so skipping them hid 683 of 726 Mercedes models and every BMW
        # series from the check. Order: members of our curated popular groups (picker order),
        # then the source's suggestions, then the rest alphabetically.
        models = list(make.get("models") or [])
        popular_ids: list[str] = []
        for g in sorted((g for g in make.get("modelGroups") or [] if g.get("popular")),
                        key=lambda g: g.get("sortOrder") or 0):
            popular_ids += [mo["id"] for mo in g.get("models") or [] if mo["id"] not in popular_ids]
        suggested_names = set(suggestions.get(make_id, []))
        by_id = {m["id"]: m for m in models}
        first = [by_id[i] for i in popular_ids if i in by_id]
        seen = {m["id"] for m in first}
        suggested = [m for m in models if m["id"] not in seen and m["name"] in suggested_names]
        seen |= {m["id"] for m in suggested}
        rest = sorted((m for m in models if m["id"] not in seen), key=lambda m: m["name"].lower())
        for m in first + suggested + rest:
            result.append((make_id, m["id"], make["name"], m["name"]))
    return result


def due_for_check(entry: dict[str, Any] | None, recheck_after_days: int) -> bool:
    if entry is None:
        return True
    # An error (block, timeout) is not a result — retry it in the next round, not days later.
    if entry.get("status") == "error":
        return True
    checked_at = entry.get("checkedAt")
    if not checked_at:
        return True
    age_days = (datetime.now(timezone.utc) - datetime.fromisoformat(checked_at)).days
    return age_days >= recheck_after_days


def find_stored_model(make_id: str, model_id: str) -> dict[str, Any] | None:
    path = GENERATIONS_DIR / f"{make_id}.json"
    if not path.exists():
        return None
    data = load_json(path)
    for m in data.get("models", []):
        if str(m.get("modelId")) == str(model_id):
            return m
    return None


def fetch_fresh_model(fetcher, make_id: str, model_id: str, model_name: str, *, discover_delay: float,
                      discover_workers: int, deep: bool = True) -> dict[str, Any] | None:
    """Live the external source generations+modifications for exactly this one model, in
    the same shape as our stored shards — base fetch for the generation list,
    then full fuel/transmission discovery per generation (scoped to this one
    model, so it's fast — seconds, not the 30+ minutes a whole-make discovery
    run takes)."""
    try:
        html = fetcher.fetch_autocatalog_html(make_id, model_id, {})
    except fetcher.SourceBlockedError:
        raise
    # Any other fetch error propagates and is recorded as status=error by the caller. Returning
    # None here used to make a timeout indistinguishable from "the source has no generations".

    raw_generations = fetcher.parse_generations_json(html)
    if not raw_generations:
        return None

    catalog = fetcher.load_catalog(CATALOG_PATH)
    fuel_ids = fetcher.catalog_fuel_ids(catalog)
    trans_ids = fetcher.catalog_transmission_ids(catalog)

    # Quick depth stops here: the model page alone (1 request) lists every generation with its
    # years and body types, plus one sample modification per body type. Deep depth also walks
    # every fuel × transmission combination (~100–150 requests per model).
    targets = {
        (mid, gid) for (mid, gid) in fetcher.extract_targets(raw_generations) if mid == model_id
    } if deep else set()
    discovered: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for mid, gid in targets:
        discovered[(mid, gid)] = fetcher.discover_modifications_for_target(
            make_id, mid, gid, fuel_ids, trans_ids,
            discover_delay=discover_delay, discover_workers=discover_workers,
        )
        time.sleep(discover_delay)

    # Discovery swallows per-request errors; a block during it must not pass as "no modifications".
    if fetcher.source_blocked_now():
        raise fetcher.SourceBlockedError("source blocked during modification discovery")
    shard = fetcher.build_make_shard(make_id, model_name, raw_generations, {model_id: model_name}, discovered)
    for m in shard.get("models", []):
        if str(m.get("modelId")) == str(model_id):
            return m
    return None


def years_span(model: dict[str, Any] | None) -> str:
    """One compact label covering every generation's years — istifadəçi: "bütün
    marka, modelləri illər üzrə yoxlamalıyıq", so each checklist/report line
    names the actual year range checked, not just the model name."""
    if not model:
        return "—"
    labels = [g.get("yearsLabel") for g in (model.get("generations") or []) if g.get("yearsLabel")]
    if not labels:
        return "—"
    years: list[int] = []
    for label in labels:
        for part in label.replace("–", "-").replace("—", "-").split("-"):
            part = part.strip()
            if part.isdigit():
                years.append(int(part))
    if not years:
        return "; ".join(sorted(set(labels)))
    lo, hi = min(years), max(years)
    open_ended = any("i.z." in label.lower() for label in labels)
    return f"{lo}–{hi}{'+' if open_ended else ''}"


def mod_key(mod: dict[str, Any]) -> tuple:
    """Fallback only — used when a modification has no the external source id (shouldn't
    normally happen, see diff_models' comment on why id is the primary key)."""
    return (
        mod.get("categoryName"),
        mod.get("fuelTypeName"),
        mod.get("engineVolumeCc"),
        mod.get("powerHp"),
    )


def mod_label(mod: dict[str, Any]) -> str:
    return f"{mod.get('categoryName')}/{mod.get('fuelTypeName')}/{mod.get('engineVolumeCc')}cc/{mod.get('powerHp')}hp"


# (field, az label) — istifadəçi: "marka, model, il, nəsil, mühərrik, ban,
# bütünlükdə avtomobil aid bütünlükdə yoxlamalıyıq" — every one of these is a
# real field on a modification, diffed explicitly below (not just inferred
# from two entries failing to match each other).
MOD_FIELDS: list[tuple[str, str]] = [
    ("categoryName", "ban növü"),
    ("fuelTypeName", "yanacaq"),
    ("engineVolumeCc", "mühərrik həcmi (cc)"),
    ("powerHp", "at gücü"),
    ("transmissionName", "sürətlər qutusu"),
    ("gearName", "ötürücü"),
    ("doors", "qapı sayı"),
    ("seats", "yer sayı"),
]


def diff_models(stored: dict[str, Any], fresh: dict[str, Any], *, quick: bool = False) -> list[str]:
    """Human-readable mismatch lines — empty list means a clean match.

    Modifications are matched by the source's own stable modification id
    (every stored one has it — see the sample in the script's own commit),
    not by guessing from a handful of fields — that way, if e.g. the engine
    or fuel type of a specific modification genuinely changed on the external source,
    this reports it as one precise "field X: ours=A live=B" line instead of
    two unrelated-looking "ours-only" / "live-only" entries that don't tell
    you WHAT changed.
    """
    issues: list[str] = []

    # The source reuses a generation id for two different generations within one model (Kia K4
    # id 32 = "I (China Market) 2014–2018" and "I 2024–i.z."). Keyed by id alone, one silently
    # overwrote the other; key by (id, name) and flag the reuse, since our DB keeps only one.
    def gen_key(g: dict[str, Any]) -> str:
        return f"{g.get('id')}·{(g.get('name') or '').strip()}"

    for side, gens in (("canlıda", fresh.get("generations") or []), ("bizdə", stored.get("generations") or [])):
        ids = [g.get("id") for g in gens]
        for dup in sorted({i for i in ids if ids.count(i) > 1}):
            names = [f"{g.get('name')} ({g.get('yearsLabel')})" for g in gens if g.get("id") == dup]
            issues.append(f"EYNİ NƏSİL ID {dup} {side} {len(names)} nəsildə: {'; '.join(names)} — DB yalnız birini saxlayır")

    stored_gens = {gen_key(g): g for g in (stored.get("generations") or [])}
    fresh_gens = {gen_key(g): g for g in (fresh.get("generations") or [])}

    missing_in_fresh = set(stored_gens) - set(fresh_gens)
    new_in_fresh = set(fresh_gens) - set(stored_gens)
    if missing_in_fresh:
        names = [f"{gid} ({stored_gens[gid].get('name')})" for gid in missing_in_fresh]
        issues.append(f"generations in our data but not found live: {', '.join(names)}")
    if new_in_fresh:
        names = [f"{gid} ({fresh_gens[gid].get('name')})" for gid in new_in_fresh]
        issues.append(f"generations live on the external source but missing from ours: {', '.join(names)}")

    for gid in set(stored_gens) & set(fresh_gens):
        s_gen, f_gen = stored_gens[gid], fresh_gens[gid]
        if (s_gen.get("name") or "") != (f_gen.get("name") or ""):
            issues.append(f"gen {gid} nəsil adı: ours='{s_gen.get('name')}' live='{f_gen.get('name')}'")
        if (s_gen.get("yearsLabel") or "") != (f_gen.get("yearsLabel") or ""):
            issues.append(f"gen {gid} illər: ours='{s_gen.get('yearsLabel')}' live='{f_gen.get('yearsLabel')}'")
        if bool(s_gen.get("photoUrl")) and not f_gen.get("photoUrl"):
            issues.append(f"gen {gid} ({s_gen.get('name')}): bizdə şəkil var, canlıda indi yoxdur")

        # The model page lists every body type of the generation, even at quick depth.
        s_cats = {c.get("name") for c in s_gen.get("categories") or [] if c.get("name")}
        f_cats = {c.get("name") for c in f_gen.get("categories") or [] if c.get("name")}
        if s_cats != f_cats:
            if f_cats - s_cats:
                issues.append(f"gen {gid} ({s_gen.get('name')}): ban növü canlıda var, bizdə yoxdur — {', '.join(sorted(f_cats - s_cats))}")
            if s_cats - f_cats:
                issues.append(f"gen {gid} ({s_gen.get('name')}): ban növü bizdə var, canlıda yoxdur — {', '.join(sorted(s_cats - f_cats))}")

        s_mods: dict[str, dict[str, Any]] = {}
        for cat in s_gen.get("categories") or []:
            for m in cat.get("modifications") or []:
                s_mods[m.get("id") or f"nokey:{mod_key(m)}"] = m
        f_mods: dict[str, dict[str, Any]] = {}
        for cat in f_gen.get("categories") or []:
            for m in cat.get("modifications") or []:
                f_mods[m.get("id") or f"nokey:{mod_key(m)}"] = m

        # At quick depth the live side holds only one sample per body type, so "ours has more"
        # means nothing there; a live sample we lack, or one whose fields differ, still counts.
        for mod_id in (set() if quick else set(s_mods) - set(f_mods)):
            issues.append(f"gen {gid}: modifikasiya bizdə var, canlıda yoxdur — {mod_label(s_mods[mod_id])} (id={mod_id})")
        for mod_id in set(f_mods) - set(s_mods):
            issues.append(f"gen {gid}: modifikasiya canlıda var, bizdə yoxdur — {mod_label(f_mods[mod_id])} (id={mod_id})")

        for mod_id in set(s_mods) & set(f_mods):
            s_mod, f_mod = s_mods[mod_id], f_mods[mod_id]
            for field, label in MOD_FIELDS:
                if s_mod.get(field) != f_mod.get(field):
                    issues.append(
                        f"gen {gid} modifikasiya {mod_id} ({mod_label(s_mod)}) — {label}: "
                        f"ours='{s_mod.get(field)}' live='{f_mod.get(field)}'"
                    )
    return issues


def api_issues(api_base: str, make_id: str, model_id: str, fresh: dict[str, Any], *, quick: bool = False) -> list[str]:
    """What a dealer is actually OFFERED on Avtoline, per generation, vs the source — the
    service merges more than the JSON (e.g. model-wide specs), so a correct shard can still be
    served wrong. That is exactly how the 2012 Sorento got Hybrid (found 2026-10-18)."""
    issues: list[str] = []
    for gen in fresh.get("generations") or []:
        mods = [m for c in gen.get("categories") or [] for m in c.get("modifications") or []]
        # A freshly fetched shard carries only "2009 – 2012"; stored ones also have yearFrom.
        year = gen.get("yearFrom")
        if not year:
            found = re.search(r"\b(19|20)\d{2}\b", gen.get("yearsLabel") or "")
            year = int(found.group(0)) if found else None
        if not mods or not year:
            continue
        qs = urllib.parse.urlencode({"year": year, "generationId": gen.get("id")})
        url = f"{api_base}/api/vehicle/makes/{make_id}/models/{model_id}/profile?{qs}"
        try:
            with urllib.request.urlopen(url, timeout=15) as resp:
                profile = json.loads(resp.read().decode("utf-8"))
        except Exception as exc:  # noqa: BLE001 — reported, not fatal
            issues.append(f"API gen {gen.get('id')} ({gen.get('name')}): sorğu alınmadı — {exc}")
            continue
        label = f"{gen.get('name')}, {gen.get('yearsLabel') or year}"
        for field, ours_key, title in (
            ("fuelTypeName", "fuelTypes", "yanacaq növləri"),
            ("transmissionName", "transmissions", "sürətlər qutusu"),
        ):
            source = sorted({m.get(field) for m in mods if m.get(field)})
            ours = sorted({o.get("name") for o in profile.get(ours_key) or [] if o.get("name")})
            if quick:
                lacking = sorted(set(source) - set(ours))
                if lacking:
                    issues.append(f"SAYT gen {gen.get('id')} ({label}): {title} — mənbədə var, saytda yoxdur: {lacking}")
            elif source != ours:
                issues.append(f"SAYT gen {gen.get('id')} ({label}): {title} — saytda={ours} mənbədə={source}")
    return issues


_STAMP_RE = re.compile(r"\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?(?:\+00:00)?(?: UTC|Z)?")


def write_if_changed(path: Path, text: str) -> bool:
    """Write generated notes only when something besides the generation timestamp changed —
    every round used to rewrite ~700 per-make files whose only diff was "son yeniləmə" (2026-10-21)."""
    if path.exists():
        old = path.read_text(encoding="utf-8")
        if _STAMP_RE.sub("", old) == _STAMP_RE.sub("", text):
            return False
    path.write_text(text, encoding="utf-8")
    return True


def make_slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def notes_path(make_id: str, make_name: str, popular_ids: set[str]) -> Path:
    """Popular makes have their own agent (catalog-make-<slug>) and folder; the rest share
    catalog-make-others and one file per make under others/."""
    slug = make_slug(make_name)
    if make_id in popular_ids:
        return PARITY_DIR / slug / "NOTES.md"
    return PARITY_DIR / "others" / f"{slug}.md"


def write_make_notes(make_id: str, make_name: str, state: dict[str, Any], popular_ids: set[str]) -> Path:
    """NOTES for the make's owner agent: open problems (oldest first, with first-seen date) and
    recently resolved ones. Regenerated from state every run, so it is always current."""
    entries = {k: v for k, v in state["entries"].items() if k.split(":")[0] == make_id}
    resolved = [r for r in state.get("resolved", []) if r["key"].split(":")[0] == make_id]
    open_items = sorted(
        ((k, v) for k, v in entries.items() if v.get("status") in ("mismatch", "error")),
        key=lambda kv: kv[1].get("openSince") or kv[1].get("checkedAt") or "",
    )
    ok = sum(1 for v in entries.values() if v.get("status") == "ok")
    lines = [
        f"# {make_name} (make id {make_id}) — mənbə ilə uyğunluq qeydləri",
        "",
        f"_Avtomatik yaradılır: `scripts/verify-catalog-vs-external.py`, son yeniləmə "
        f"{datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}. Əl ilə redaktə etməyin — "
        f"agentin öz şərhləri üçün `AGENT-LOG.md` istifadə edin._",
        "",
        f"**Yoxlanılıb:** {len(entries)} model · **uyğun:** {ok} · **açıq problem:** {len(open_items)}",
        "",
        "## Açıq problemlər",
        "",
    ]
    if not open_items:
        lines.append("Yoxdur.")
    for key, v in open_items:
        lines.append(
            f"### {v.get('modelName')} ({v.get('years')}) — `{key}` — {v.get('status')}, "
            f"ilk dəfə {str(v.get('openSince') or v.get('checkedAt'))[:10]}, son yoxlama {str(v.get('checkedAt'))[:10]}"
        )
        lines.extend(f"- {issue}" for issue in v.get("issues") or [])
        lines.append("")
    lines += ["", "## Həll olunanlar (son 50)", ""]
    if not resolved:
        lines.append("Hələ yoxdur.")
    for r in resolved[-50:][::-1]:
        lines.append(f"- {str(r['resolvedAt'])[:10]} — {r.get('modelName')} (`{r['key']}`): {len(r.get('previousIssues') or [])} problem bağlandı")
    path = notes_path(make_id, make_name, popular_ids)
    path.parent.mkdir(parents=True, exist_ok=True)
    write_if_changed(path, "\n".join(lines) + "\n")
    return path


def write_make_facts(make_id: str, make_name: str, popular_ids: set[str]) -> None:
    """What we currently store for the make — the owner agent's starting knowledge."""
    shard_path = GENERATIONS_DIR / f"{make_id}.json"
    if not shard_path.exists():
        return
    shard = load_json(shard_path)
    lines = [f"# {make_name} (make id {make_id}) — bizdəki kataloq", "",
             f"_Avtomatik: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}_", "",
             "| Model | Nəsil | İllər | Kuzov | Yanacaq | Sürətlər qutusu | Modifikasiya |",
             "|---|---|---|---|---|---|---|"]
    for m in sorted(shard.get("models") or [], key=lambda x: (x.get("modelName") or "").lower()):
        for g in m.get("generations") or []:
            mods = [x for c in g.get("categories") or [] for x in c.get("modifications") or []]
            cats = sorted({c.get("name") for c in g.get("categories") or [] if c.get("name")})
            fuels = sorted({x.get("fuelTypeName") for x in mods if x.get("fuelTypeName")})
            trans = sorted({x.get("transmissionName") for x in mods if x.get("transmissionName")})
            lines.append(f"| {m.get('modelName')} | {g.get('name')} | {g.get('yearsLabel') or ''} | "
                         f"{', '.join(cats)} | {', '.join(fuels)} | {', '.join(trans)} | {len(mods)} |")
    base = notes_path(make_id, make_name, popular_ids)
    path = base.with_name("FACTS.md") if make_id in popular_ids else base.with_name(f"{make_slug(make_name)}.facts.md")
    path.parent.mkdir(parents=True, exist_ok=True)
    write_if_changed(path, "\n".join(lines) + "\n")


def api_reachable(api_base: str | None) -> bool:
    if not api_base:
        return False
    try:
        with urllib.request.urlopen(f"{api_base}/api/vehicle/makes/popular", timeout=5) as resp:
            return resp.status == 200
    except Exception:  # noqa: BLE001
        return False


def append_report(lines: list[str]) -> None:
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    header = f"\n## Run {datetime.now(timezone.utc).isoformat(timespec='seconds')}Z\n\n"
    body = "\n".join(lines) + "\n"
    existing = REPORT_PATH.read_text(encoding="utf-8") if REPORT_PATH.exists() else "# Catalog vs the external source verification report\n"
    # Newest run on top, right under the title line.
    title, _, rest = existing.partition("\n")
    REPORT_PATH.write_text(title + "\n" + header + body + rest, encoding="utf-8")


STATUS_ICON = {"ok": "✅", "mismatch": "⚠️", "error": "❌", "unverified": "❔"}


def write_checklist(state: dict[str, Any], priority: list[tuple[str, str, str, str]]) -> None:
    """Full make/model list, checked or not — istifadəçi: "yoxlanılanlar
    göstərilməlidir ki siyahını update edə bilək". Regenerated whole every
    run (cheap: a few thousand short lines) so it's always the single
    current source of truth for progress, grouped by make in priority order."""
    entries = state["entries"]
    checked = sum(1 for p in priority if f"{p[0]}:{p[1]}" in entries)
    lines = [
        "# Catalog verification checklist",
        "",
        f"_Regenerated {datetime.now(timezone.utc).isoformat(timespec='seconds')}Z — "
        f"{checked}/{len(priority)} checked, {len(priority) - checked} pending._",
        "",
    ]
    current_make = None
    for make_id, model_id, make_name, model_name in priority:
        if make_name != current_make:
            lines.append(f"\n## {make_name}")
            current_make = make_name
        key = f"{make_id}:{model_id}"
        entry = entries.get(key)
        if entry is None:
            lines.append(f"- ⏳ {model_name} — not checked yet")
            continue
        icon = STATUS_ICON.get(entry["status"], "?")
        years = entry.get("years", "—")
        suffix = f" — {len(entry['issues'])} issue(s)" if entry["status"] == "mismatch" else ""
        lines.append(f"- {icon} {model_name} ({years}){suffix}  _checked {entry['checkedAt'][:10]}_")
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    CHECKLIST_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")


def print_status(state: dict[str, Any], total: int) -> None:
    entries = state["entries"]
    ok = sum(1 for e in entries.values() if e["status"] == "ok")
    mismatch = sum(1 for e in entries.values() if e["status"] == "mismatch")
    error = sum(1 for e in entries.values() if e["status"] == "error")
    unverified = sum(1 for e in entries.values() if e["status"] == "unverified")
    checked = len(entries)
    print(f"Checked: {checked}/{total}  ok={ok}  mismatch={mismatch}  error={error}  unverified={unverified}  remaining={total - checked}")
    if mismatch:
        print("\nModels with a mismatch:")
        for key, e in sorted(entries.items(), key=lambda kv: kv[1].get("checkedAt", "")):
            if e["status"] == "mismatch":
                print(f"  {key}  ({e.get('makeName')} {e.get('modelName')}) — {len(e['issues'])} issue(s), last checked {e['checkedAt']}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--limit", type=int, default=DEFAULT_LIMIT, help="Max (make, model) pairs to check this run")
    parser.add_argument("--delay", type=float, default=DEFAULT_DELAY, help="Seconds between models")
    parser.add_argument("--discover-delay", type=float, default=0.08)
    parser.add_argument("--discover-workers", type=int, default=2)
    parser.add_argument("--recheck-after-days", type=int, default=RECHECK_AFTER_DAYS_DEFAULT)
    parser.add_argument("--make-id", action="append", dest="make_ids", help="Only these makes (repeatable)")
    parser.add_argument("--model-id", action="append", dest="model_ids",
                        help="Only these models (repeatable; re-checks them even if not due)")
    parser.add_argument("--status", action="store_true", help="Print progress and exit, no network calls")
    parser.add_argument("--depth", choices=("quick", "deep"), default="quick",
                        help="quick: 1 request per model (generations, years, body types); "
                             "deep: every fuel × transmission (~100–150 requests per model) — popular makes "
                             "and models with an open quick mismatch only")
    parser.add_argument("--workers", type=int, default=DEFAULT_WORKERS, help="Models checked in parallel")
    parser.add_argument("--api-base", default="http://localhost:8080",
                        help="Also compare what our running API offers per generation ('' to skip)")
    parser.add_argument("--notes-only", action="store_true",
                        help="Regenerate docs/catalog-parity notes/facts from state, no network")
    args = parser.parse_args()

    catalog = load_json(CATALOG_PATH)
    suggestions = load_json(SUGGESTIONS_PATH).get("suggestions", {})
    fetcher = load_fetcher()
    priority = build_priority_list(fetcher, catalog, suggestions)
    if args.make_ids:
        wanted = set(args.make_ids)
        priority = [p for p in priority if p[0] in wanted]

    state = load_state()
    entries = state["entries"]
    popular_ids = set(catalog.get("popularMakeIds") or [])
    # Group members (E-Class, 3-series…): the source's page for a member id lists no generations
    # (2026-10-20: all 425 "source has no generations" findings were group members). That is how
    # the source is built, not a catalog problem — record "unverified", never "mismatch".
    group_member_keys = {
        f"{mk['id']}:{mo['id']}"
        for mk in catalog["makes"] for g in mk.get("modelGroups") or [] for mo in g.get("models") or []
    }
    for k, v in entries.items():
        if (k in group_member_keys and v.get("status") == "mismatch"
                and any("mənbədə bu model üçün nəsil yoxdur" in i for i in v.get("issues") or [])):
            v["status"] = "unverified"
            v["issues"] = ["mənbənin kataloq səhifəsi bu model üçün boşdur (datası mənbənin elan formasından gəlib) — bu səhifə ilə yoxlanmır; elan forması ilə: verify-unpaged-models-formdata.py"]
    make_names = {m["id"]: m["name"] for m in catalog["makes"]}

    def write_notes() -> None:
        touched = sorted({k.split(":")[0] for k in entries} | ({p[0] for p in priority} & popular_ids))
        for mid in touched:
            if mid in make_names:
                write_make_notes(mid, make_names[mid], state, popular_ids)
                write_make_facts(mid, make_names[mid], popular_ids)
        print(f"Notes: {PARITY_DIR} ({len(touched)} makes)")

    if args.notes_only:
        write_notes()
        return 0

    if args.status:
        write_checklist(state, priority)
        print_status(state, len(priority))
        print(f"\nChecklist: {CHECKLIST_PATH}")
        return 0

    # Only one checker at a time (the 03:00 run must not overlap a manual one): both would
    # rewrite state.json and double the load on the source.
    import fcntl
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    run_lock = open(STATE_DIR / ".run.lock", "w")
    try:
        fcntl.flock(run_lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        print("Another checker run is in progress — exiting without doing anything.")
        return 0

    if fetcher.source_blocked_now():
        print("Source circuit breaker is open (repeated blocks) — not sending anything this run.")
        return 0

    fetcher.apply_request_auth()

    deep = args.depth == "deep"
    if args.model_ids:
        # Accept both "35" and "3:35".
        wanted_models = {m.split(":")[-1] for m in args.model_ids}
        todo = [p for p in priority if p[1] in wanted_models]
    elif deep:
        def deep_due(p: tuple[str, str, str, str]) -> bool:
            e = entries.get(f"{p[0]}:{p[1]}") or {}
            if p[0] not in popular_ids and e.get("status") != "mismatch":
                return False
            return due_for_check({"checkedAt": e.get("deepCheckedAt")}, args.recheck_after_days)
        todo = sorted((p for p in priority if deep_due(p)),
                      key=lambda p: (entries.get(f"{p[0]}:{p[1]}") or {}).get("status") != "mismatch")
    else:
        todo = [p for p in priority if due_for_check(entries.get(f"{p[0]}:{p[1]}"), args.recheck_after_days)]
    batch = todo[: args.limit]
    print(f"Checking {len(batch)} of {len(todo)} due models ({len(priority)} total in catalog), depth={args.depth}...")

    use_api = api_reachable(args.api_base)
    print(f"API check: {'on — ' + args.api_base if use_api else 'off (backend not reachable)'}; workers={args.workers}")

    report_lines: list[str] = []
    lock = threading.Lock()
    now = lambda: datetime.now(timezone.utc).isoformat(timespec="seconds")  # noqa: E731

    def record(key: str, entry: dict[str, Any], lines: list[str]) -> None:
        with lock:
            previous = entries.get(key) or {}
            entry["depth"] = args.depth
            if entry["status"] != "error":
                if deep:
                    entry["deepCheckedAt"] = entry["checkedAt"]
                    entry["deepIssues"] = list(entry.get("issues") or [])
                elif previous.get("deepIssues"):
                    # A quick run cannot see engine/transmission-level problems, so it must not
                    # close the ones the last deep run found; merged, deduplicated.
                    entry["deepCheckedAt"] = previous.get("deepCheckedAt")
                    entry["deepIssues"] = previous["deepIssues"]
                    merged = list(dict.fromkeys((entry.get("issues") or []) + previous["deepIssues"]))
                    entry["issues"] = merged
                    if merged and entry["status"] == "ok":
                        entry["status"] = "mismatch"
                elif previous.get("deepCheckedAt"):
                    entry["deepCheckedAt"] = previous.get("deepCheckedAt")
            if entry["status"] in ("mismatch", "error"):
                entry["openSince"] = previous.get("openSince") if previous.get("status") in ("mismatch", "error") else entry["checkedAt"]
            elif entry["status"] == "ok" and previous.get("status") in ("mismatch", "error"):
                state.setdefault("resolved", []).append({
                    "key": key, "modelName": entry.get("modelName"), "resolvedAt": entry["checkedAt"],
                    "openSince": previous.get("openSince"), "previousIssues": previous.get("issues"),
                })
            entries[key] = entry
            report_lines.extend(lines)
            save_json(STATE_PATH, state)  # persist after every model — a killed run loses nothing

    stop_event = threading.Event()
    # Our own connection dropping is not a finding about the model: don't record anything (the
    # previous result stays, an unchecked model stays due) and stop after a few in a row, instead
    # of marking hundreds of models "error" while the Wi-Fi is down. The next round (launchd,
    # every 10 min) picks up where this one stopped.
    MAX_NETWORK_FAILURES = 3
    network_failures = [0]
    # Soft block (2026-10-23): for ~2 h the source answered 200 with EMPTY catalog pages instead
    # of 403 — the breaker never tripped, ~670 models were wrongly marked unverified and the run
    # kept sending. A page that had generations last time and is empty now, several times in a
    # row, is a block: record nothing, open the shared breaker, stop.
    SOFT_BLOCK_STREAK = 5
    empty_where_data_was = [0]

    def check(item: tuple[str, str, str, str]) -> None:
        make_id, model_id, make_name, model_name = item
        if stop_event.is_set():
            return
        key = f"{make_id}:{model_id}"
        print(f"- {make_name} {model_name} ({key})", flush=True)
        base = {"makeName": make_name, "modelName": model_name, "checkedAt": now()}
        stored = find_stored_model(make_id, model_id)
        # No data on our side used to be recorded as "ok" without asking the source — a false
        # all-clear (BMW 530/535/528… with live listings). Now: compare against an empty model.
        years = years_span(stored) if stored is not None else "—"
        if stored is None:
            stored = {"generations": []}
        if stop_event.is_set():
            return
        try:
            fresh = fetch_fresh_model(fetcher, make_id, model_id, model_name,
                                      discover_delay=args.discover_delay, discover_workers=args.discover_workers,
                                      deep=deep)
        except fetcher.SourceBlockedError as exc:
            print(f"STOP: {exc}", flush=True)
            stop_event.set()
            return
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as exc:
            if isinstance(exc, urllib.error.HTTPError):
                record(key, {**base, "status": "error", "years": years, "issues": [f"HTTP {exc.code}: {exc}"]},
                       [f"- ERROR  {make_name} {model_name} ({years}) — HTTP {exc.code}"])
                return
            with lock:
                network_failures[0] += 1
                failures = network_failures[0]
            print(f"  network failure #{failures} ({make_name} {model_name}): {exc!r} — not recorded", flush=True)
            if failures >= MAX_NETWORK_FAILURES:
                print(f"STOP: {failures} network failures in a row — connection down? Next round retries.", flush=True)
                stop_event.set()
            return
        except Exception as exc:  # noqa: BLE001
            record(key, {**base, "status": "error", "years": years, "issues": [str(exc)]},
                   [f"- ERROR  {make_name} {model_name} ({years}) — {exc}"])
            time.sleep(args.delay)
            return
        if fresh is None:
            network_failures[0] = 0
            prev_seen = entries.get(key) or {}
            had_data_before = prev_seen.get("status") in ("ok", "mismatch") and prev_seen.get("depth") != "formdata-years" \
                and bool(stored.get("generations"))
            if had_data_before:
                with lock:
                    empty_where_data_was[0] += 1
                    streak = empty_where_data_was[0]
                print(f"  empty catalog page where there was data before (#{streak} in a row) — not recorded", flush=True)
                if streak >= SOFT_BLOCK_STREAK:
                    try:
                        fetcher.report_source_block(299)  # pseudo-status: soft block (empty 200 pages)
                    except fetcher.SourceBlockedError as exc:
                        print(f"STOP: soft block — {streak} empty pages in a row: {exc}", flush=True)
                    stop_event.set()
                return
            # Fetch errors now raise (status=error above), so None means the source page loaded
            # and lists no generations for this model. Removing anything on that basis still
            # needs a second confirmation on another day.
            ours = len(stored.get("generations") or [])
            prev = entries.get(key) or {}
            if prev.get("depth") == "formdata-years":
                # Checked through the posting form instead (the only place the source has it);
                # an empty catalog page says nothing new about it — keep that result.
                print(f"  catalog page empty — keeping the posting-form result ({prev.get('status')})", flush=True)
            elif key in group_member_keys:
                record(key, {**base, "status": "unverified", "years": years, "issues": ["mənbənin kataloq səhifəsi bu model üçün boşdur (datası mənbənin elan formasından gəlib) — bu səhifə ilə yoxlanmır; elan forması ilə: verify-unpaged-models-formdata.py"]},
                       [f"- UNVERIFIED  {make_name} {model_name} ({years}) — group member, source has no own page"])
            elif ours:
                record(key, {**base, "status": "mismatch", "years": years,
                             "issues": [f"mənbədə bu model üçün nəsil yoxdur, bizdə {ours} nəsil var (silmədən əvvəl 2-ci təsdiq)"]},
                       [f"- MISMATCH  {make_name} {model_name} ({years}) — source lists no generations, ours has {ours}"])
            else:
                record(key, {**base, "status": "ok", "years": years, "issues": [],
                             "note": "nə bizdə, nə mənbədə nəsil datası yoxdur"},
                       [f"- OK  {make_name} {model_name} — no generations on either side"])
            time.sleep(args.delay)
            return
        network_failures[0] = 0
        empty_where_data_was[0] = 0
        snap = SNAPSHOT_DIR / make_id / f"{model_id}.json"
        snap.parent.mkdir(parents=True, exist_ok=True)
        save_json(snap, {"makeId": make_id, "modelId": model_id, "makeName": make_name, "depth": args.depth,
                         "fetchedAt": base["checkedAt"], "model": fresh})
        issues = diff_models(stored, fresh, quick=not deep)
        if use_api:
            issues += api_issues(args.api_base, make_id, model_id, fresh, quick=not deep)
        lines = [f"- {'MISMATCH' if issues else 'OK'}  {make_name} {model_name} ({years})"]
        lines += [f"    - {issue}" for issue in issues]
        record(key, {**base, "status": "mismatch" if issues else "ok", "years": years, "issues": issues}, lines)
        time.sleep(args.delay)

    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        list(pool.map(check, batch))

    write_notes()
    append_report(report_lines)
    write_checklist(state, priority)
    print()
    print_status(state, len(priority))
    print(f"\nFull report: {REPORT_PATH}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
