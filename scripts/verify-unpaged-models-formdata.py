#!/usr/bin/env python3
"""
Quick check for the models the source's public catalog page shows nothing for (status
"unverified" in scripts/catalog-verify/state.json — 426 on 2026-10-20). Their data came from the
source's ad-posting form API (fetch-external-posting-catalog.py), so they are checked there:
1 request per model returns the model's production years, compared with the years our
generations cover.

  years equal     → status "ok"        (note: years only, via the posting form)
  years differ    → status "mismatch"  (issue lists the years missing on each side)
  no years at all → stays "unverified" (note says so)

Uses the shared request budget and block breaker (fetch-external-autocatalog.py): one request
at a time, ~8 s apart, stop on the first 403. Network failures are not results: nothing is
recorded and the run stops after 3 in a row.

--crawl-missing: for each model whose years differ, walk ONLY the years we lack through the form
(year → body → generation → fuel → drive → transmission → modification → seats) and save it as a
snapshot (scripts/catalog-verify/snapshots/<make>/<model>.json, "partial": true) for
apply-verified-snapshots.py to copy in — it then adds what is missing and never lists the rest
of the model as "only ours".

Usage:
  python3 scripts/verify-unpaged-models-formdata.py                  # all unverified
  python3 scripts/verify-unpaged-models-formdata.py --limit 20
  python3 scripts/verify-unpaged-models-formdata.py --crawl-missing  # fill the year gaps
"""

from __future__ import annotations

import argparse
import fcntl
import importlib.util
import json
import re
import urllib.error
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
STATE = ROOT / "scripts/catalog-verify/state.json"
SHARDS = ROOT / "backend/src/main/resources/data/vehicle-generations"
SNAPSHOTS = ROOT / "scripts/catalog-verify/snapshots-formdata"
LOCK = ROOT / "scripts/catalog-verify/.run.lock"


def load_module(name: str, file: str):
    spec = importlib.util.spec_from_file_location(name, ROOT / "scripts" / file)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def our_years(model: dict[str, Any] | None) -> set[int]:
    years: set[int] = set()
    now = datetime.now().year
    for g in (model or {}).get("generations") or []:
        label = g.get("yearsLabel") or ""
        nums = [int(n) for n in re.findall(r"\b(?:19|20)\d{2}\b", label)]
        if not nums:
            continue
        start = nums[0]
        end = now if "i.z." in label else (nums[1] if len(nums) > 1 else start)
        years.update(range(start, end + 1))
    return years


def compact(years: set[int]) -> str:
    out, run = [], []
    for y in sorted(years):
        if run and y == run[-1] + 1:
            run.append(y)
        else:
            if run:
                out.append(f"{run[0]}–{run[-1]}" if len(run) > 1 else str(run[0]))
            run = [y]
    if run:
        out.append(f"{run[0]}–{run[-1]}" if len(run) > 1 else str(run[0]))
    return ", ".join(out) or "—"


def crawl_missing(posting, throttle, state: dict[str, Any], limit: int) -> int:
    fetcher = throttle
    entries = state["entries"]
    todo = [(k, v) for k, v in entries.items()
            if v.get("depth") == "formdata-years" and v.get("status") == "mismatch"][:limit]
    print(f"Crawling the missing years of {len(todo)} models via the posting form...", flush=True)
    for key, entry in todo:
        make_id, model_id = key.split(":")
        snap_years = json.loads((SNAPSHOTS / make_id / f"{model_id}.json").read_text(encoding="utf-8"))
        shard = json.loads((SHARDS / f"{make_id}.json").read_text(encoding="utf-8"))
        ours_model = next((m for m in shard.get("models") or [] if str(m.get("modelId")) == model_id), None)
        missing = sorted(set(snap_years["generation_years"]) - our_years(ours_model), reverse=True)
        print(f"- {entry.get('makeName')} {entry.get('modelName')} ({key}): years {compact(set(missing))}", flush=True)
        real = posting.fetch_form_data

        def only_missing_years(q, **kw):
            resp = real(q, **kw)
            if set(q) == {"make_id_eq", "model_id_eq"} and not kw:
                resp = {**resp, "generation_years": missing}
            return resp

        posting.fetch_form_data = only_missing_years
        try:
            model = posting.crawl_model(make_id, model_id, entry.get("makeName") or "", entry.get("modelName") or "",
                                        delay=0)
        except throttle.SourceBlockedError as exc:
            print(f"STOP: {exc}", flush=True)
            return 0
        finally:
            posting.fetch_form_data = real
        for g in model.get("generations") or []:
            yf, yt = fetcher.parse_years_label(g.get("yearsLabel") or "")
            g["yearFrom"], g["yearTo"] = yf, yt
            g["yearsLabel"] = (g.get("yearsLabel") or "").replace(" - ", " – ")
        now = datetime.now(timezone.utc).isoformat(timespec="seconds")
        out = SNAPSHOTS.parent / "snapshots" / make_id / f"{model_id}.json"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps({"makeId": make_id, "modelId": model_id, "makeName": entry.get("makeName"),
                                   "depth": "formdata-full", "partial": True, "years": missing,
                                   "fetchedAt": now, "model": model}, ensure_ascii=False, indent=2), encoding="utf-8")
        n = sum(len(c.get("modifications") or []) for g in model.get("generations") or [] for c in g.get("categories") or [])
        print(f"  {len(model.get('generations') or [])} generations, {n} modifications → {out.name}", flush=True)
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--limit", type=int, default=10_000)
    ap.add_argument("--recheck-after-days", type=int, default=3)
    ap.add_argument("--crawl-missing", action="store_true")
    args = ap.parse_args()

    lock = open(LOCK, "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        print("Another checker run holds the lock — exiting.")
        return 0

    posting = load_module("posting", "fetch-external-posting-catalog.py")
    throttle = posting._shared_throttle()
    if throttle.source_blocked_now():
        print("Source cool-down in progress — not sending anything.")
        return 0

    state = json.loads(STATE.read_text(encoding="utf-8"))
    entries = state["entries"]
    if args.crawl_missing:
        return crawl_missing(posting, throttle, state, args.limit)
    def due(v: dict[str, Any]) -> bool:
        if v.get("depth") != "formdata-years":
            return v.get("status") == "unverified"
        age = datetime.now(timezone.utc) - datetime.fromisoformat(v["checkedAt"])
        return age.days >= args.recheck_after_days

    todo = [(k, v) for k, v in entries.items() if due(v)][: args.limit]
    print(f"Checking {len(todo)} unverified models via the posting form (years)...", flush=True)
    shards: dict[str, dict[str, Any]] = {}
    failures = 0
    counts = {"ok": 0, "mismatch": 0, "none": 0}

    for key, entry in todo:
        make_id, model_id = key.split(":")
        print(f"- {entry.get('makeName')} {entry.get('modelName')} ({key})", flush=True)
        try:
            resp = posting.fetch_form_data({"make_id_eq": make_id, "model_id_eq": model_id})
        except throttle.SourceBlockedError as exc:
            print(f"STOP: {exc}", flush=True)
            break
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as exc:
            if isinstance(exc, urllib.error.HTTPError):
                print(f"  HTTP {exc.code} — skipped", flush=True)
                continue
            failures += 1
            print(f"  network failure #{failures}: {exc!r} — not recorded", flush=True)
            if failures >= 3:
                print("STOP: 3 network failures in a row — connection down?", flush=True)
                break
            continue
        failures = 0
        src_years = {int(y) for y in resp.get("generation_years") or []}
        if make_id not in shards:
            shards[make_id] = json.loads((SHARDS / f"{make_id}.json").read_text(encoding="utf-8"))
        ours_model = next((m for m in shards[make_id].get("models") or [] if str(m.get("modelId")) == model_id), None)
        ours = our_years(ours_model)
        now = datetime.now(timezone.utc).isoformat(timespec="seconds")
        snap = SNAPSHOTS / make_id / f"{model_id}.json"
        snap.parent.mkdir(parents=True, exist_ok=True)
        snap.write_text(json.dumps({"fetchedAt": now, "generation_years": sorted(src_years),
                                    "title": resp.get("title")}, ensure_ascii=False, indent=2), encoding="utf-8")
        base = {**entry, "checkedAt": now, "depth": "formdata-years"}
        if not src_years:
            entries[key] = {**base, "status": "unverified",
                            "issues": ["mənbənin nə kataloq səhifəsində, nə elan formasında il yoxdur — yoxlana bilmir"]}
            counts["none"] += 1
        elif src_years == ours:
            entries[key] = {**base, "status": "ok", "issues": [],
                            "note": f"elan formu ilə illər eynidir ({compact(src_years)}); nəsil/modifikasiya hələ yoxlanmayıb"}
            counts["ok"] += 1
        else:
            issues = []
            if src_years - ours:
                issues.append(f"illər mənbədə var, bizdə yox: {compact(src_years - ours)} (elan formu)")
            if ours - src_years:
                issues.append(f"illər bizdə var, mənbədə yox: {compact(ours - src_years)} (elan formu)")
            entries[key] = {**base, "status": "mismatch", "issues": issues,
                            "openSince": entry.get("openSince") or now}
            counts["mismatch"] += 1
        STATE.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"Done: {counts}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
