#!/usr/bin/env python3
"""
Fast, lightweight pass over the WHOLE catalog: for every stored (make, model),
does this model still resolve to real generation data live on the external source at
all? No field-by-field diffing (that's verify-catalog-vs-external.py's job,
and it's slow — full fuel/transmission discovery per generation). This script
only asks the cheap yes/no question, so it can scan the entire catalog in
hours instead of days — istifadəçi: "yalnız boşluq olanları yoxla, vaxta
qənaət etmiş olarıq".

A "gap" here specifically means: the source's own catalog no longer has this
exact model as its own addressable entry — usually because the external source merged
or renamed it since we last did a full import (e.g. Kia "Cerato Koup" (our
modelId 1180) turned out to only exist live under plain "Cerato" (526) now —
see gaps-report.md for the concrete instance this script was built for).
It is NOT a "data is wrong" signal — that's what the other script's mismatch
report means. A gap means "re-sync this model's catalog id/structure",
not "fix a field".

State: scripts/catalog-verify/gaps-state.json (separate from the main
  verifier's state — this is a different, faster, independent pass).
Report: scripts/catalog-verify/gaps-report.md — ONLY the gaps, nothing else,
  so re-syncing can go straight down this list.
Checklist: scripts/catalog-verify/gaps-checklist.md — every model, checked
  or not (same "full visibility" idea as the main script's checklist).

Usage:
  python3 scripts/find-catalog-gaps.py --limit 1000
  python3 scripts/find-catalog-gaps.py --status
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
STATE_PATH = STATE_DIR / "gaps-state.json"
REPORT_PATH = STATE_DIR / "gaps-report.md"
CHECKLIST_PATH = STATE_DIR / "gaps-checklist.md"

DEFAULT_LIMIT = 1000
DEFAULT_DELAY = 0.6  # much lighter than the full verifier — no discovery, one request per model

NON_PASSENGER_MAKE_NAMES = {"KamAz", "International", "KTM", "Piaggio"}


def load_fetcher():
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


def grouped_model_ids(make: dict[str, Any]) -> set[str]:
    """Model ids folded into a NAMED group (e.g. BMW "530" under "5-series",
    Mercedes "230 E" under "E-Class") — our own picker (ModelPickerPanel,
    pickerModelsForMake) never offers these as their own pick, only the group
    itself, which already resolves correctly via buildGroupProfile. Checking
    "does 230 E exist live" is pointless noise: no real user can ever reach
    that exact modelId — istifadəçi's own 530/Cerato Koup findings is what
    this guards against turning into hundreds of meaningless false "gaps"."""
    ids: set[str] = set()
    for g in make.get("modelGroups", []) or []:
        if g.get("name") and g.get("id"):
            for mo in g.get("models", []) or []:
                ids.add(mo["id"])
    return ids


def build_priority_list(fetcher, catalog: dict[str, Any], suggestions: dict[str, list[str]]) -> list[tuple[str, str, str, str]]:
    makes_by_id = {m["id"]: m for m in catalog["makes"] if m["name"] not in NON_PASSENGER_MAKE_NAMES}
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


def filter_to_locally_empty(priority: list[tuple[str, str, str, str]]) -> list[tuple[str, str, str, str]]:
    """The network-free shortcut — istifadəçi: "ən sürətli yol ilk bizdəki
    dataları yoxlamaq, hansında boşluq varsa sırf onları xarici mənbədə
    axtarmaq, hamısını deyil". Every gap found so far (Cerato Koup, 170 V, AMG One,
    Brabus M V12, ...) already had 0 stored generations locally — a model
    that already has real generation data synced is extremely unlikely to
    have vanished from the external source since, so there's no need to spend a network
    request confirming it. Loads each make's shard once (not once per model)."""
    cache: dict[str, dict[str, int]] = {}  # makeId -> {modelId: storedGenCount}

    def stored_count(make_id: str, model_id: str) -> int:
        if make_id not in cache:
            path = GENERATIONS_DIR / f"{make_id}.json"
            counts: dict[str, int] = {}
            if path.exists():
                data = load_json(path)
                for m in data.get("models", []):
                    counts[str(m.get("modelId"))] = len(m.get("generations") or [])
            cache[make_id] = counts
        return cache[make_id].get(model_id, 0)

    return [p for p in priority if stored_count(p[0], p[1]) == 0]


def find_stored_model(make_id: str, model_id: str) -> dict[str, Any] | None:
    path = GENERATIONS_DIR / f"{make_id}.json"
    if not path.exists():
        return None
    data = load_json(path)
    for m in data.get("models", []):
        if str(m.get("modelId")) == str(model_id):
            return m
    return None


def model_exists_live(fetcher, make_id: str, model_id: str) -> tuple[bool, int, str | None]:
    """(exists, live_generation_count_for_this_model, note). One HTTP request,
    no discovery — just: does ANY modification in the base autocatalog
    response actually belong to this model_id?"""
    try:
        html = fetcher.fetch_autocatalog_html(make_id, model_id, {})
    except Exception as exc:  # noqa: BLE001
        return False, 0, f"fetch error: {exc}"

    raw_generations = fetcher.parse_generations_json(html)
    if not raw_generations:
        return False, 0, "empty response from the external source"

    targets = {mid for (mid, _gid) in fetcher.extract_targets(raw_generations) if mid == model_id}
    if not targets:
        return False, 0, None
    gen_ids = {gid for (mid, gid) in fetcher.extract_targets(raw_generations) if mid == model_id}
    return True, len(gen_ids), None


def write_checklist(
    state: dict[str, Any],
    full_priority: list[tuple[str, str, str, str]],
    checkable: list[tuple[str, str, str, str]],
) -> None:
    """Lists every reachable model (full visibility, istifadəçi: "yoxlanılanlar
    göstərilməlidir") — but models that already have stored generation data
    are marked ⏭️ skip rather than ⏳, since filter_to_locally_empty never
    sends them to the external source at all (no network check needed or done)."""
    entries = state["entries"]
    checkable_keys = {f"{p[0]}:{p[1]}" for p in checkable}
    checked = sum(1 for k in checkable_keys if k in entries)
    lines = [
        "# Catalog gap-scan checklist (existence only, no field diffing)",
        "",
        f"_Regenerated {datetime.now(timezone.utc).isoformat(timespec='seconds')}Z — "
        f"{checked}/{len(checkable)} checked over network, {len(checkable) - checked} pending "
        f"({len(full_priority) - len(checkable)} more already have local data — skipped, no network call needed)._",
        "",
    ]
    current_make = None
    for make_id, model_id, make_name, model_name in full_priority:
        if make_name != current_make:
            lines.append(f"\n## {make_name}")
            current_make = make_name
        key = f"{make_id}:{model_id}"
        if key not in checkable_keys:
            lines.append(f"- ⏭️ {model_name} — already has local data, not network-checked")
            continue
        entry = entries.get(key)
        if entry is None:
            lines.append(f"- ⏳ {model_name} — not checked yet")
            continue
        icon = "✅" if entry["exists"] else "🕳️"
        lines.append(f"- {icon} {model_name}  _checked {entry['checkedAt'][:10]}_")
    CHECKLIST_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_gaps_report(state: dict[str, Any]) -> None:
    entries = state["entries"]
    gaps = [(k, v) for k, v in entries.items() if not v["exists"]]
    gaps.sort(key=lambda kv: (kv[1]["makeName"], kv[1]["modelName"]))
    lines = [
        "# Catalog gaps — models not found live on the external source",
        "",
        "Re-sync candidates only (scripts/fetch-external-autocatalog.py --make-id <id> "
        "--force-refetch) — this is a model-existence/structure problem, not a field-value "
        "one; see the script's own docstring.",
        "",
        f"_{len(gaps)} gap(s) found so far, out of {len(entries)} checked._",
        "",
    ]
    for key, e in gaps:
        make_id, model_id = key.split(":")
        stored = find_stored_model(make_id, model_id)
        stored_gens = len(stored.get("generations") or []) if stored else 0
        note = f" — {e['note']}" if e.get("note") else ""
        lines.append(f"- **{e['makeName']} {e['modelName']}** ({key}) — bizdə {stored_gens} nəsil var, canlıda tapılmadı{note}")
    REPORT_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")


def print_status(state: dict[str, Any], total: int) -> None:
    entries = state["entries"]
    gaps = sum(1 for e in entries.values() if not e["exists"])
    checked = len(entries)
    print(f"Checked: {checked}/{total}  exists={checked - gaps}  gaps={gaps}  remaining={total - checked}")
    print(f"Gaps report: {REPORT_PATH}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--limit", type=int, default=DEFAULT_LIMIT)
    parser.add_argument("--delay", type=float, default=DEFAULT_DELAY)
    parser.add_argument("--make-id", action="append", dest="make_ids")
    parser.add_argument("--status", action="store_true")
    args = parser.parse_args()

    catalog = load_json(CATALOG_PATH)
    suggestions = load_json(SUGGESTIONS_PATH).get("suggestions", {})
    fetcher = load_fetcher()
    full_priority = build_priority_list(fetcher, catalog, suggestions)
    if args.make_ids:
        wanted = set(args.make_ids)
        full_priority = [p for p in full_priority if p[0] in wanted]
    # Network-free shortcut — only models with 0 stored generations are worth
    # asking the external source about at all (see filter_to_locally_empty's own doc).
    priority = filter_to_locally_empty(full_priority)

    state = load_state()
    entries = state["entries"]

    if args.status:
        write_checklist(state, full_priority, priority)
        write_gaps_report(state)
        print_status(state, len(priority))
        return 0

    fetcher.apply_request_auth()

    todo = [p for p in priority if f"{p[0]}:{p[1]}" not in entries]
    batch = todo[: args.limit]
    print(f"Checking {len(batch)} of {len(todo)} unchecked models ({len(priority)} total)...")

    for i, (make_id, model_id, make_name, model_name) in enumerate(batch, 1):
        key = f"{make_id}:{model_id}"
        exists, gen_count, note = model_exists_live(fetcher, make_id, model_id)
        entries[key] = {
            "exists": exists, "makeName": make_name, "modelName": model_name,
            "liveGenerationCount": gen_count, "note": note,
            "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        }
        marker = "✅" if exists else "🕳️ GAP"
        print(f"[{i}/{len(batch)}] {marker}  {make_name} {model_name}")
        if i % 25 == 0:
            save_json(STATE_PATH, state)
        time.sleep(args.delay)

    save_json(STATE_PATH, state)
    write_checklist(state, full_priority, priority)
    write_gaps_report(state)
    print()
    print_status(state, len(priority))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
