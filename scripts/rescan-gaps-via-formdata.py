#!/usr/bin/env python3
"""
Re-verifies every one of the 366 "gap" models found by find-catalog-gaps.py
(which only checked the source's public /autocatalog browse page) against the
REAL, authoritative source: the source's own ad-posting catalog API
(api/v2/catalog/form_data.json — see fetch-external-posting-catalog.py for how
this was discovered and why it's a different, more complete data source).

For each gap model: crawl_model() and record whether it actually has real
generation data there. Confirmed case: Kia "Cerato Koup" (previously filed
as "hidden_under_parent" — thought to need Cerato's data via category
filtering) in fact has its OWN full 2-generation, 8-modification tree
directly — the parent-fallback mechanism built for it (and 24 siblings) may
be entirely unnecessary.

State: scripts/catalog-verify/formdata-state.json
Report: scripts/catalog-verify/formdata-report.md

Usage:
  python3 scripts/rescan-gaps-via-formdata.py --limit 1000
  python3 scripts/rescan-gaps-via-formdata.py --status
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
GAPS_STATE_PATH = REPO_ROOT / "scripts/catalog-verify/gaps-state.json"
STATE_PATH = REPO_ROOT / "scripts/catalog-verify/formdata-state.json"
REPORT_PATH = REPO_ROOT / "scripts/catalog-verify/formdata-report.md"
TREES_DIR = REPO_ROOT / "scripts/catalog-verify/formdata-trees"

DEFAULT_LIMIT = 1000
DEFAULT_DELAY = 0.2


def load_crawler():
    spec = importlib.util.spec_from_file_location(
        "fetch_external_posting_catalog", REPO_ROOT / "scripts/fetch-external-posting-catalog.py"
    )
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
    d = load_json(GAPS_STATE_PATH)
    return [
        (k.split(":")[0], k.split(":")[1], v["makeName"], v["modelName"])
        for k, v in d["entries"].items()
        if not v["exists"]
    ]


def write_report(state: dict[str, Any]) -> None:
    entries = state["entries"]
    has_real_data = [(k, v) for k, v in entries.items() if v["generationCount"] > 0]
    truly_empty = [(k, v) for k, v in entries.items() if v["generationCount"] == 0 and v.get("error") is None]
    errored = [(k, v) for k, v in entries.items() if v.get("error")]

    def fmt(items):
        lines = []
        for k, v in sorted(items, key=lambda kv: (kv[1]["makeName"], kv[1]["modelName"])):
            extra = f" — {v['generationCount']} gen(s), {v['modificationCount']} mod(s)" if v["generationCount"] else ""
            if v.get("error"):
                extra = f" — ERROR: {v['error']}"
            lines.append(f"- **{v['makeName']} {v['modelName']}** ({k}){extra}")
        return lines

    lines = [
        "# Re-scan report — 366 gaps checked against the source's REAL ad-posting catalog API",
        "",
        "The original 366 gaps (find-catalog-gaps.py) only checked the source's public",
        "`/autocatalog` browse page. That page can be empty for a model while the source's own",
        "`api/v2/catalog/form_data.json` — what sellers actually use to post a car — has real,",
        "current data. This rescan checks every one of the 366 against that correct source.",
        "",
        f"_{len(entries)} of {len(load_gaps())} gap(s) rescanned._",
        "",
        f"## ✅ Actually HAS real data on the external source (methodology was wrong) ({len(has_real_data)})",
        "",
        "These need their generation/modification tree imported into "
        "`vehicle-generations/{makeId}.json` — they were never real gaps.",
        "",
        *fmt(has_real_data),
        "",
        f"## ❌ Genuinely nothing, confirmed via the correct API too ({len(truly_empty)})",
        "",
        *fmt(truly_empty),
        "",
        f"## ⚠️ Errored during rescan, needs a retry ({len(errored)})",
        "",
        *fmt(errored),
        "",
    ]
    REPORT_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")


def print_status(state: dict[str, Any], total: int) -> None:
    entries = state["entries"]
    has_data = sum(1 for e in entries.values() if e["generationCount"] > 0)
    empty = sum(1 for e in entries.values() if e["generationCount"] == 0 and not e.get("error"))
    errored = sum(1 for e in entries.values() if e.get("error"))
    print(f"Rescanned: {len(entries)}/{total}  has_real_data={has_data}  truly_empty={empty}  errored={errored}  remaining={total - len(entries)}")
    print(f"Report: {REPORT_PATH}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--limit", type=int, default=DEFAULT_LIMIT)
    parser.add_argument("--delay", type=float, default=DEFAULT_DELAY)
    parser.add_argument("--status", action="store_true")
    args = parser.parse_args()

    gaps = load_gaps()
    state = load_state()
    entries = state["entries"]

    if args.status:
        print_status(state, len(gaps))
        write_report(state)
        return 0

    crawler = load_crawler()
    TREES_DIR.mkdir(parents=True, exist_ok=True)

    todo = [g for g in gaps if f"{g[0]}:{g[1]}" not in entries]
    batch = todo[: args.limit]
    print(f"Rescanning {len(batch)} of {len(todo)} gaps ({len(gaps)} total) via the real catalog API...")

    for i, (make_id, model_id, make_name, model_name) in enumerate(batch, 1):
        key = f"{make_id}:{model_id}"
        try:
            tree = crawler.crawl_model(make_id, model_id, make_name, model_name, delay=args.delay)
            gen_count = len(tree["generations"])
            mod_count = sum(len(c["modifications"]) for g in tree["generations"] for c in g["categories"])
            if gen_count > 0:
                save_json(TREES_DIR / f"{key.replace(':', '_')}.json", tree)
            entries[key] = {
                "makeName": make_name,
                "modelName": model_name,
                "generationCount": gen_count,
                "modificationCount": mod_count,
                "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                "error": None,
            }
            mark = "✅" if gen_count > 0 else "❌"
            print(f"[{i}/{len(batch)}] {mark} {make_name} {model_name}: {gen_count} gen(s), {mod_count} mod(s)")
        except Exception as exc:  # noqa: BLE001
            entries[key] = {
                "makeName": make_name,
                "modelName": model_name,
                "generationCount": 0,
                "modificationCount": 0,
                "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                "error": str(exc),
            }
            print(f"[{i}/{len(batch)}] ⚠️  {make_name} {model_name}: ERROR {exc}")

        if i % 10 == 0:
            save_json(STATE_PATH, state)

    save_json(STATE_PATH, state)
    write_report(state)
    print()
    print_status(state, len(gaps))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
