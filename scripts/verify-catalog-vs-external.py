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
import sys
import time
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
REPORT_PATH = STATE_DIR / "report.md"
CHECKLIST_PATH = STATE_DIR / "checklist.md"

DEFAULT_LIMIT = 20
DEFAULT_DELAY = 2.5  # seconds between models — polite, not a speed race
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
        grouped = grouped_model_ids(make)
        suggested_names = set(suggestions.get(make_id, []))
        models = [m for m in (make.get("models") or []) if m["id"] not in grouped]
        popular_models = [m for m in models if m["name"] in suggested_names]
        other_models = sorted(
            (m for m in models if m["name"] not in suggested_names),
            key=lambda m: m["name"].lower(),
        )
        for m in popular_models + other_models:
            result.append((make_id, m["id"], make["name"], m["name"]))
    return result


def due_for_check(entry: dict[str, Any] | None, recheck_after_days: int) -> bool:
    if entry is None:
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


def fetch_fresh_model(fetcher, make_id: str, model_id: str, model_name: str, *, discover_delay: float, discover_workers: int) -> dict[str, Any] | None:
    """Live the external source generations+modifications for exactly this one model, in
    the same shape as our stored shards — base fetch for the generation list,
    then full fuel/transmission discovery per generation (scoped to this one
    model, so it's fast — seconds, not the 30+ minutes a whole-make discovery
    run takes)."""
    try:
        html = fetcher.fetch_autocatalog_html(make_id, model_id, {})
    except Exception as exc:  # noqa: BLE001 — network/parsing errors are reported, not fatal
        print(f"    fetch error: {exc}", file=sys.stderr)
        return None

    raw_generations = fetcher.parse_generations_json(html)
    if not raw_generations:
        return None

    catalog = fetcher.load_catalog(CATALOG_PATH)
    fuel_ids = fetcher.catalog_fuel_ids(catalog)
    trans_ids = fetcher.catalog_transmission_ids(catalog)

    targets = {
        (mid, gid) for (mid, gid) in fetcher.extract_targets(raw_generations) if mid == model_id
    }
    discovered: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for mid, gid in targets:
        discovered[(mid, gid)] = fetcher.discover_modifications_for_target(
            make_id, mid, gid, fuel_ids, trans_ids,
            discover_delay=discover_delay, discover_workers=discover_workers,
        )
        time.sleep(discover_delay)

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


def diff_models(stored: dict[str, Any], fresh: dict[str, Any]) -> list[str]:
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

    stored_gens = {g["id"]: g for g in (stored.get("generations") or [])}
    fresh_gens = {g["id"]: g for g in (fresh.get("generations") or [])}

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

        s_mods: dict[str, dict[str, Any]] = {}
        for cat in s_gen.get("categories") or []:
            for m in cat.get("modifications") or []:
                s_mods[m.get("id") or f"nokey:{mod_key(m)}"] = m
        f_mods: dict[str, dict[str, Any]] = {}
        for cat in f_gen.get("categories") or []:
            for m in cat.get("modifications") or []:
                f_mods[m.get("id") or f"nokey:{mod_key(m)}"] = m

        for mod_id in set(s_mods) - set(f_mods):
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


def append_report(lines: list[str]) -> None:
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    header = f"\n## Run {datetime.now(timezone.utc).isoformat(timespec='seconds')}Z\n\n"
    body = "\n".join(lines) + "\n"
    existing = REPORT_PATH.read_text(encoding="utf-8") if REPORT_PATH.exists() else "# Catalog vs the external source verification report\n"
    # Newest run on top, right under the title line.
    title, _, rest = existing.partition("\n")
    REPORT_PATH.write_text(title + "\n" + header + body + rest, encoding="utf-8")


STATUS_ICON = {"ok": "✅", "mismatch": "⚠️", "error": "❌"}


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
    checked = len(entries)
    print(f"Checked: {checked}/{total}  ok={ok}  mismatch={mismatch}  error={error}  remaining={total - checked}")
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
    parser.add_argument("--status", action="store_true", help="Print progress and exit, no network calls")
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

    if args.status:
        write_checklist(state, priority)
        print_status(state, len(priority))
        print(f"\nChecklist: {CHECKLIST_PATH}")
        return 0

    fetcher.apply_request_auth()

    todo = [p for p in priority if due_for_check(entries.get(f"{p[0]}:{p[1]}"), args.recheck_after_days)]
    batch = todo[: args.limit]
    print(f"Checking {len(batch)} of {len(todo)} due models ({len(priority)} total in catalog)...")

    report_lines: list[str] = []
    for make_id, model_id, make_name, model_name in batch:
        key = f"{make_id}:{model_id}"
        print(f"- {make_name} {model_name} ({key})")
        stored = find_stored_model(make_id, model_id)
        if stored is None:
            entries[key] = {
                "status": "ok", "makeName": make_name, "modelName": model_name, "years": "—",
                "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                "issues": [], "note": "no generation data on our side to compare (variant-only or no catalog data)",
            }
            report_lines.append(f"- OK  {make_name} {model_name} — nothing stored to compare (variant-only model)")
            save_json(STATE_PATH, state)
            time.sleep(args.delay)
            continue

        years = years_span(stored)
        try:
            fresh = fetch_fresh_model(
                fetcher, make_id, model_id, model_name,
                discover_delay=args.discover_delay, discover_workers=args.discover_workers,
            )
        except Exception as exc:  # noqa: BLE001
            entries[key] = {
                "status": "error", "makeName": make_name, "modelName": model_name, "years": years,
                "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                "issues": [str(exc)],
            }
            report_lines.append(f"- ERROR  {make_name} {model_name} ({years}) — {exc}")
            save_json(STATE_PATH, state)
            time.sleep(args.delay)
            continue

        if fresh is None:
            entries[key] = {
                "status": "error", "makeName": make_name, "modelName": model_name, "years": years,
                "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                "issues": ["the external source returned no generations live for this model right now"],
            }
            report_lines.append(f"- ERROR  {make_name} {model_name} ({years}) — no live data returned (rate limit or model removed?)")
            save_json(STATE_PATH, state)
            time.sleep(args.delay)
            continue

        issues = diff_models(stored, fresh)
        status = "mismatch" if issues else "ok"
        entries[key] = {
            "status": status, "makeName": make_name, "modelName": model_name, "years": years,
            "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "issues": issues,
        }
        if issues:
            report_lines.append(f"- MISMATCH  {make_name} {model_name} ({years})")
            report_lines.extend(f"    - {issue}" for issue in issues)
        else:
            report_lines.append(f"- OK  {make_name} {model_name} ({years})")

        save_json(STATE_PATH, state)  # persist after every model — a killed run loses nothing
        time.sleep(args.delay)

    append_report(report_lines)
    write_checklist(state, priority)
    print()
    print_status(state, len(priority))
    print(f"\nFull report: {REPORT_PATH}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
