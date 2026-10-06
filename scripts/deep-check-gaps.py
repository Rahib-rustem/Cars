#!/usr/bin/env python3
"""
Second-pass, deeper check over every confirmed gap from find-catalog-gaps.py:
before concluding "the external source has nothing for this model at all", also try the
"Cerato Koup hiding inside plain Cerato" possibility — strip trailing words
off the model name (1 word, then 2) and see if a PARENT model exists in our
own catalog with that shorter name; if so, fetch the parent's live data and
check whether any of its modification option-names or body-type categories
actually match the stripped suffix (e.g. parent "Corolla" has a category
named "Offroader/SUV" matching "Cross", or parent "Cerato" has a modification
option-name containing "Koup"/"Coupe").

Istifadəçi: "tam yoxla ... bütün reportunda olanları yoxla" — this is the
systematic version of the manual check already done by hand for Cerato Koup
and Corolla Cross, run over the whole gaps-report.md list.

Result per gap: one of
  - "hidden_under_parent": found a parent model whose live data plausibly
    covers it (Cerato Koup-style) — actionable, needs a human call on how to
    remap, NOT an automatic fix.
  - "no_parent_candidate": no shorter-name model exists in our catalog at all.
  - "parent_checked_no_match": a parent model exists, but its live
    modifications/categories don't obviously match the suffix — genuinely
    nothing on the external source for this (Corolla Cross-style).

State: scripts/catalog-verify/deep-check-state.json
Report: scripts/catalog-verify/deep-check-report.md

Usage:
  python3 scripts/deep-check-gaps.py --limit 1000
  python3 scripts/deep-check-gaps.py --status
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
IMPORT_SCRIPT = REPO_ROOT / "scripts" / "fetch-external-autocatalog.py"
CATALOG_PATH = REPO_ROOT / "backend/src/main/resources/data/vehicle-catalog.json"
MODEL_SPECS_PATH = REPO_ROOT / "backend/src/main/resources/data/vehicle-model-specs.json"
GAPS_STATE_PATH = REPO_ROOT / "scripts/catalog-verify/gaps-state.json"
STATE_PATH = REPO_ROOT / "scripts/catalog-verify/deep-check-state.json"
REPORT_PATH = REPO_ROOT / "scripts/catalog-verify/deep-check-report.md"

DEFAULT_LIMIT = 1000
DEFAULT_DELAY = 0.6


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


def load_gaps() -> list[tuple[str, str, str, str]]:
    """(makeId, modelId, makeName, modelName) for every confirmed gap."""
    d = load_json(GAPS_STATE_PATH)
    return [
        (k.split(":")[0], k.split(":")[1], v["makeName"], v["modelName"])
        for k, v in d["entries"].items()
        if not v["exists"]
    ]


def find_parent_candidate(
    catalog: dict[str, Any], make_id: str, model_id: str, model_name: str
) -> tuple[str, str] | None:
    """Strip 1 then 2 trailing words off model_name; return (parentModelId,
    parentName) for the first shorter name that exists as its OWN model in
    this make, different from the gap's own id."""
    make = next((m for m in catalog["makes"] if m["id"] == make_id), None)
    if not make:
        return None
    by_name = {m["name"].strip().lower(): m["id"] for m in make.get("models", [])}

    words = model_name.split()
    for strip_count in (1, 2):
        if len(words) <= strip_count:
            break
        candidate = " ".join(words[:-strip_count]).strip()
        candidate_id = by_name.get(candidate.lower())
        if candidate_id and candidate_id != model_id:
            return candidate_id, candidate
    return None


def gap_own_categories(make_id: str, model_id: str) -> set[str]:
    """The gap model's OWN stored body-type categories (from our one-time
    import, vehicle-model-specs.json) — e.g. Kia Cerato Koup's own spec entry
    already says categories=[{"name": "Kupe"}]. Checking the PARENT's live
    categories against THIS (not fuzzy-matching English "Koup" against
    Azerbaijani "Kupe" in the model name, which silently fails) is the
    reliable version of the same idea."""
    if not MODEL_SPECS_PATH.exists():
        return set()
    specs = load_json(MODEL_SPECS_PATH)["specs"]
    entry = specs.get(f"{make_id}:{model_id}")
    if not entry:
        return set()
    return {c["name"] for c in (entry.get("categories") or []) if c.get("name")}


def check_parent_for_match(
    fetcher, make_id: str, model_id: str, parent_id: str
) -> tuple[bool, list[str]]:
    """Fetch the parent's live data; does it have a category matching one of
    the gap model's OWN known body types? Returns (matched, evidence)."""
    own_categories = gap_own_categories(make_id, model_id)
    if not own_categories:
        return False, []

    try:
        html = fetcher.fetch_autocatalog_html(make_id, parent_id, {})
    except Exception as exc:  # noqa: BLE001
        return False, [f"fetch error: {exc}"]

    gens = fetcher.parse_generations_json(html)
    live_categories: set[str] = set()
    for g in gens:
        for cat in g.get("categories") or []:
            mod = fetcher.normalize_modification(cat.get("modification") or {}, cat.get("name") or "", cat.get("icon"))
            if mod and mod.get("modelId") == parent_id and mod.get("categoryName"):
                live_categories.add(mod["categoryName"])

    matched = own_categories & live_categories
    if matched:
        return True, [f"ban növü üst-üstə düşür: {', '.join(sorted(matched))}"]
    return False, [f"bizdə ban növü: {', '.join(sorted(own_categories))}; valideyndə canlı: {', '.join(sorted(live_categories)) or '(heç biri)'}"]


def write_report(state: dict[str, Any]) -> None:
    entries = state["entries"]
    hidden = [(k, v) for k, v in entries.items() if v["result"] == "hidden_under_parent"]
    no_parent = [(k, v) for k, v in entries.items() if v["result"] == "no_parent_candidate"]
    checked_no_match = [(k, v) for k, v in entries.items() if v["result"] == "parent_checked_no_match"]

    def fmt(items):
        lines = []
        for k, v in sorted(items, key=lambda kv: (kv[1]["makeName"], kv[1]["modelName"])):
            lines.append(f"- **{v['makeName']} {v['modelName']}** ({k})" + (f" — {v['detail']}" if v.get("detail") else ""))
        return lines

    lines = [
        "# Deep-check report — every gap, re-checked for a hidden parent model",
        "",
        f"_{len(entries)} gap(s) deep-checked._",
        "",
        f"## 🔗 Hidden under a parent model — needs a human decision ({len(hidden)})",
        "",
        "the external source has real live data for these, just reachable through a different "
        "(shorter) model name — same pattern as Kia Cerato Koup → Cerato. Re-syncing "
        "blindly won't fix these; each needs a call on whether to merge/remap.",
        "",
        *fmt(hidden),
        "",
        f"## ❌ Genuinely nothing on the external source ({len(no_parent) + len(checked_no_match)})",
        "",
        "No parent model exists in our catalog, or the parent's live data doesn't "
        "cover this variant either — the source's own reference database simply "
        "doesn't have this model yet (or anymore).",
        "",
        *fmt(no_parent + checked_no_match),
        "",
    ]
    REPORT_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")


def print_status(state: dict[str, Any], total: int) -> None:
    entries = state["entries"]
    hidden = sum(1 for e in entries.values() if e["result"] == "hidden_under_parent")
    none_found = sum(1 for e in entries.values() if e["result"] != "hidden_under_parent")
    print(f"Deep-checked: {len(entries)}/{total}  hidden_under_parent={hidden}  nothing_found_externally={none_found}  remaining={total - len(entries)}")
    print(f"Report: {REPORT_PATH}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--limit", type=int, default=DEFAULT_LIMIT)
    parser.add_argument("--delay", type=float, default=DEFAULT_DELAY)
    parser.add_argument("--status", action="store_true")
    args = parser.parse_args()

    catalog = load_json(CATALOG_PATH)
    gaps = load_gaps()
    state = load_state()
    entries = state["entries"]

    if args.status:
        print_status(state, len(gaps))
        write_report(state)
        return 0

    fetcher = load_fetcher()
    fetcher.apply_request_auth()

    todo = [g for g in gaps if f"{g[0]}:{g[1]}" not in entries]
    batch = todo[: args.limit]
    print(f"Deep-checking {len(batch)} of {len(todo)} gaps ({len(gaps)} total)...")

    for i, (make_id, model_id, make_name, model_name) in enumerate(batch, 1):
        key = f"{make_id}:{model_id}"
        parent = find_parent_candidate(catalog, make_id, model_id, model_name)
        if parent is None:
            entries[key] = {
                "result": "no_parent_candidate", "makeName": make_name, "modelName": model_name,
                "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"), "detail": None,
            }
            print(f"[{i}/{len(batch)}] ❌ no parent  {make_name} {model_name}")
        else:
            parent_id, parent_name = parent
            matched, evidence = check_parent_for_match(fetcher, make_id, model_id, parent_id)
            if matched:
                entries[key] = {
                    "result": "hidden_under_parent", "makeName": make_name, "modelName": model_name,
                    "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                    "detail": f"parent='{parent_name}' (id={parent_id}), evidence: {'; '.join(evidence)}",
                }
                print(f"[{i}/{len(batch)}] 🔗 FOUND under '{parent_name}'  {make_name} {model_name}")
            else:
                entries[key] = {
                    "result": "parent_checked_no_match", "makeName": make_name, "modelName": model_name,
                    "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                    "detail": f"checked parent='{parent_name}' (id={parent_id}), no matching trim/category live",
                }
                print(f"[{i}/{len(batch)}] ❌ parent checked, no match  {make_name} {model_name}")
            time.sleep(args.delay)
        if i % 25 == 0:
            save_json(STATE_PATH, state)

    save_json(STATE_PATH, state)
    write_report(state)
    print()
    print_status(state, len(gaps))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
