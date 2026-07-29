#!/usr/bin/env python3
"""
Automated catalog parity audit — verify our data/logic without manual UI testing.

Checks:
  1. Group category merge integrity (C-Class bug class)
  2. Picker model list vs external source API
  3. Regression cases (known make/model/year expectations)
  4. Optional: live backend API profile vs expected categories

Usage:
  python3 scripts/catalog-audit.py
  python3 scripts/catalog-audit.py --api http://localhost:8080
  python3 scripts/catalog-audit.py --live          # also compare picker with external source
  python3 scripts/catalog-audit.py --report /tmp/catalog-audit.json
"""

from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "backend/src/main/resources/data"
REGRESSION = ROOT / "backend/src/test/resources/catalog-regression-cases.json"

SOURCE_PICKER = "https://turbo.az/api/v2/makes/{make_id}/models"
DEFAULT_API = "http://localhost:8080/api/vehicle"


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def merge_generations(generations: list[dict]) -> dict[str, dict]:
    """Mirror backend merge logic — union categories per generation id."""
    by_id: dict[str, dict] = {}
    for gen in generations:
        gid = gen.get("id")
        if not gid:
            continue
        if gid not in by_id:
            by_id[gid] = {
                "id": gid,
                "name": gen.get("name"),
                "yearsLabel": gen.get("yearsLabel"),
                "yearFrom": gen.get("yearFrom"),
                "yearTo": gen.get("yearTo"),
                "categories": {},
            }
        target = by_id[gid]
        for cat in gen.get("categories") or []:
            cid = cat.get("id")
            if not cid:
                continue
            if cid not in target["categories"]:
                target["categories"][cid] = {
                    "id": cid,
                    "name": cat.get("name"),
                    "mods": set(),
                }
            for mod in cat.get("modifications") or []:
                mid = mod.get("id")
                if mid:
                    target["categories"][cid]["mods"].add(mid)
    return by_id


def naive_generations(generations: list[dict]) -> dict[str, dict]:
    """Old buggy putIfAbsent — first trim wins."""
    by_id: dict[str, dict] = {}
    for gen in generations:
        gid = gen.get("id")
        if gid and gid not in by_id:
            cats = {
                c.get("id"): c.get("name")
                for c in (gen.get("categories") or [])
                if c.get("id")
            }
            by_id[gid] = {"categories": cats}
    return by_id


def categories_for_year(merged: dict[str, dict], year: int) -> set[str]:
    names: set[str] = set()
    for gen in merged.values():
        yf, yt = gen.get("yearFrom"), gen.get("yearTo")
        if yf is None or yt is None or not (yf <= year <= yt):
            continue
        for cat in gen["categories"].values():
            if cat.get("name"):
                names.add(cat["name"])
    return names


def audit_group_merge(catalog: dict, gen_dir: Path) -> dict:
    issues: list[dict] = []
    checked_groups = 0
    risky_groups = 0

    for make in catalog["makes"]:
        shard_path = gen_dir / f"{make['id']}.json"
        if not shard_path.exists():
            continue
        shard = load_json(shard_path)
        by_model = {m["modelId"]: m for m in shard.get("models") or []}

        for group in make.get("modelGroups") or []:
            gname = group.get("name")
            gid = group.get("id")
            if not gname or not gid:
                continue
            trims = group.get("models") or []
            trim_entries = [by_model[t["id"]] for t in trims if t["id"] in by_model]
            if len(trim_entries) < 2:
                continue

            checked_groups += 1
            all_gens: list[dict] = []
            for entry in trim_entries:
                all_gens.extend(entry.get("generations") or [])

            merged = merge_generations(all_gens)
            naive = naive_generations(all_gens)

            # detect years where naive merge loses categories
            years: set[int] = set()
            for gen in all_gens:
                yf, yt = gen.get("yearFrom"), gen.get("yearTo")
                if yf and yt and yf <= yt:
                    years.update(range(yf, yt + 1))

            for year in sorted(years):
                full = categories_for_year(merged, year)
                if not full:
                    continue
                partial: set[str] = set()
                for gen in all_gens:
                    gid2 = gen.get("id")
                    if not gid2:
                        continue
                    yf, yt = gen.get("yearFrom"), gen.get("yearTo")
                    if yf is None or yt is None or not (yf <= year <= yt):
                        continue
                    naive_cats = naive.get(gid2, {}).get("categories", {})
                    partial.update(naive_cats.values())

                missing = full - partial
                if missing:
                    risky_groups += 1
                    issues.append({
                        "make": make["name"],
                        "makeId": make["id"],
                        "group": gname,
                        "groupId": gid,
                        "year": year,
                        "expected": sorted(full),
                        "naiveWouldMiss": sorted(missing),
                    })
                    break  # one year per group is enough

    return {
        "checkedGroups": checked_groups,
        "riskyGroups": risky_groups,
        "issues": issues,
    }


def fetch_source_picker(make_id: str) -> list[str]:
    url = SOURCE_PICKER.format(make_id=make_id)
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; CarsAzAudit/1.0)",
            "Accept": "application/json",
            "Referer": "https://turbo.az/autos/new",
        },
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = json.loads(resp.read())
    return [(r.get("text") or "").strip() for r in data.get("results") or [] if r.get("text")]


def audit_picker_live(catalog: dict, limit: int | None = None) -> dict:
    mismatches: list[dict] = []
    checked = 0
    makes = catalog["makes"]
    if limit:
        makes = makes[:limit]

    for make in makes:
        make_id = str(make["id"])
        try:
            source_names = fetch_source_picker(make_id)
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as ex:
            mismatches.append({"make": make["name"], "makeId": make_id, "error": str(ex)})
            continue

        # build expected from catalog groups + ungrouped
        grouped_names: set[str] = set()
        built: list[str] = []
        for group in make.get("modelGroups") or []:
            if group.get("name"):
                grouped_names.add(group["name"])
                built.append(group["name"])
        for group in make.get("modelGroups") or []:
            if not group.get("name"):
                for m in group.get("models") or []:
                    built.append(m["name"])

        source_set = set(source_names)
        built_set = set(built)
        missing = sorted(source_set - built_set)
        extra = sorted(built_set - source_set)
        if missing or extra:
            mismatches.append({
                "make": make["name"],
                "makeId": make_id,
                "missingInCatalog": missing[:15],
                "extraInCatalog": extra[:15],
                "missingCount": len(missing),
                "extraCount": len(extra),
            })
        checked += 1
        time.sleep(0.12)

    return {"checkedMakes": checked, "mismatches": mismatches}


def expected_categories(
    catalog: dict,
    gen_dir: Path,
    make_id: str,
    year: int,
    *,
    group_name: str | None = None,
    model_id: str | None = None,
) -> set[str]:
    shard = load_json(gen_dir / f"{make_id}.json")
    by_model = {m["modelId"]: m for m in shard.get("models") or []}

    if model_id:
        entry = by_model.get(model_id)
        if not entry:
            return set()
        merged = merge_generations(entry.get("generations") or [])
        return categories_for_year(merged, year)

    make = next(m for m in catalog["makes"] if str(m["id"]) == str(make_id))
    group = next(
        (g for g in make.get("modelGroups") or [] if g.get("name") == group_name),
        None,
    )
    if not group:
        return set()

    all_gens: list[dict] = []
    for trim in group.get("models") or []:
        entry = by_model.get(trim["id"])
        if entry:
            all_gens.extend(entry.get("generations") or [])
    merged = merge_generations(all_gens)
    return categories_for_year(merged, year)


def fetch_api_categories(
    api_base: str,
    make_id: str,
    year: int,
    *,
    group_id: str | None = None,
    model_id: str | None = None,
    model_name: str = "",
) -> set[str]:
    if group_id:
        path_id = f"group-{group_id}"
    elif model_id:
        path_id = model_id
    else:
        raise ValueError("group_id or model_id required")

    qs = urllib.parse.urlencode({"modelName": model_name, "year": year})
    url = f"{api_base}/makes/{make_id}/models/{urllib.parse.quote(path_id)}/profile?{qs}"
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read())
    return {c.get("name") for c in data.get("categories") or [] if c.get("name")}


def audit_regression(catalog: dict, gen_dir: Path, api_base: str | None) -> dict:
    if not REGRESSION.exists():
        return {"cases": 0, "failures": [], "note": "no regression file"}
    cases = load_json(REGRESSION).get("cases") or []
    failures: list[dict] = []

    for case in cases:
        make_id = str(case["makeId"])
        year = int(case["year"])
        model_name = case.get("modelName", "")
        group_id = case.get("groupId")
        model_id = case.get("modelId")
        required = set(case.get("requiredCategories") or [])

        expected = expected_categories(
            catalog,
            gen_dir,
            make_id,
            year,
            group_name=model_name if group_id else None,
            model_id=model_id,
        )
        missing_expected = required - expected
        if missing_expected:
            failures.append({
                "case": case.get("label", model_name),
                "stage": "shard",
                "missing": sorted(missing_expected),
                "got": sorted(expected),
            })
            continue

        if api_base:
            try:
                api_cats = fetch_api_categories(
                    api_base,
                    make_id,
                    year,
                    group_id=str(group_id) if group_id else None,
                    model_id=str(model_id) if model_id else None,
                    model_name=model_name,
                )
            except (urllib.error.URLError, json.JSONDecodeError, KeyError) as ex:
                failures.append({"case": case.get("label"), "stage": "api", "error": str(ex)})
                continue
            missing_api = required - api_cats
            if missing_api:
                failures.append({
                    "case": case.get("label", model_name),
                    "stage": "api",
                    "missing": sorted(missing_api),
                    "got": sorted(api_cats),
                })

    return {"cases": len(cases), "failures": failures}


def audit_api_profiles(catalog: dict, gen_dir: Path, api_base: str, sample_groups: int = 80) -> dict:
    """Spot-check API profile categories vs shard-merged expectation."""
    failures: list[dict] = []
    checked = 0

    for make in catalog["makes"]:
        for group in make.get("modelGroups") or []:
            if not group.get("name") or not group.get("id"):
                continue
            if checked >= sample_groups:
                break

            shard_path = gen_dir / f"{make['id']}.json"
            if not shard_path.exists():
                continue

            # pick a year from any generation in group trims
            shard = load_json(shard_path)
            by_model = {m["modelId"]: m for m in shard.get("models") or []}
            year = None
            for trim in group.get("models") or []:
                entry = by_model.get(trim["id"])
                if not entry:
                    continue
                for gen in entry.get("generations") or []:
                    yf, yt = gen.get("yearFrom"), gen.get("yearTo")
                    if yf and yt:
                        year = (yf + yt) // 2
                        break
                if year:
                    break
            if not year:
                continue

            expected = expected_categories(
                catalog,
                gen_dir,
                str(make["id"]),
                year,
                group_name=group["name"],
            )
            if not expected:
                continue

            try:
                api_cats = fetch_api_categories(
                    api_base,
                    str(make["id"]),
                    year,
                    group_id=str(group["id"]),
                    model_name=group["name"],
                )
            except urllib.error.URLError:
                return {
                    "checked": checked,
                    "failures": failures,
                    "error": f"API unreachable at {api_base}",
                }

            missing = expected - api_cats
            extra = api_cats - expected
            if missing or extra:
                failures.append({
                    "make": make["name"],
                    "group": group["name"],
                    "year": year,
                    "missing": sorted(missing),
                    "extra": sorted(extra),
                })
            checked += 1

    return {"checked": checked, "failures": failures}


def main() -> int:
    parser = argparse.ArgumentParser(description="Catalog parity audit")
    parser.add_argument("--api", default=None, help=f"Backend API base (default: try {DEFAULT_API})")
    parser.add_argument("--live", action="store_true", help="Compare picker lists with external source (slow)")
    parser.add_argument("--live-limit", type=int, default=None, help="Limit makes for live picker check")
    parser.add_argument("--report", default=None, help="Write JSON report to path")
    args = parser.parse_args()

    catalog = load_json(DATA / "vehicle-catalog.json")
    gen_dir = DATA / "vehicle-generations"

    report: dict = {"ok": True, "sections": {}}

    print("Catalog Parity Audit")
    print("=" * 50)

    merge = audit_group_merge(catalog, gen_dir)
    report["sections"]["groupMergeRisk"] = merge
    print(f"\n1. Group merge risk (naive would lose categories)")
    print(f"   Groups checked: {merge['checkedGroups']}")
    print(f"   Groups at risk: {merge['riskyGroups']}")
    if merge["issues"][:10]:
        for item in merge["issues"][:10]:
            print(f"   - {item['make']} {item['group']} {item['year']}: would miss {item['naiveWouldMiss']}")
        if len(merge["issues"]) > 10:
            print(f"   ... +{len(merge['issues']) - 10} more")

    regression_api = args.api
    if regression_api is None:
        try:
            urllib.request.urlopen(f"{DEFAULT_API}/meta", timeout=3)
            regression_api = DEFAULT_API
        except Exception:
            regression_api = None

    reg = audit_regression(catalog, gen_dir, regression_api)
    report["sections"]["regression"] = reg
    print(f"\n2. Regression cases")
    print(f"   Cases: {reg['cases']}, failures: {len(reg['failures'])}")
    for fail in reg["failures"]:
        print(f"   FAIL [{fail.get('stage')}] {fail.get('case')}: {fail}")

    if regression_api:
        api_audit = audit_api_profiles(catalog, gen_dir, regression_api)
        report["sections"]["apiSpotCheck"] = api_audit
        print(f"\n3. API spot-check (backend running)")
        print(f"   Groups checked: {api_audit['checked']}, failures: {len(api_audit['failures'])}")
        for fail in api_audit["failures"][:15]:
            print(f"   FAIL {fail['make']} {fail['group']} {fail['year']}: missing={fail.get('missing')}")
        if len(api_audit["failures"]) > 15:
            print(f"   ... +{len(api_audit['failures']) - 15} more")
    else:
        print("\n3. API spot-check — SKIPPED (backend not running, use --api URL)")

    if args.live:
        live = audit_picker_live(catalog, args.live_limit)
        report["sections"]["pickerLive"] = live
        print(f"\n4. Picker vs external source live")
        print(f"   Makes checked: {live['checkedMakes']}, mismatches: {len(live['mismatches'])}")
        for mm in live["mismatches"][:10]:
            if mm.get("error"):
                print(f"   ERROR {mm['make']}: {mm['error']}")
            else:
                print(f"   - {mm['make']}: missing={mm.get('missingCount')}, extra={mm.get('extraCount')}")
    else:
        print("\n4. Picker vs external source — SKIPPED (pass --live to enable)")

    failures_total = (
        len(reg["failures"])
        + (len(report["sections"].get("apiSpotCheck", {}).get("failures", [])))
        + (len(report["sections"].get("pickerLive", {}).get("mismatches", [])))
    )
    report["ok"] = failures_total == 0
    report["failureCount"] = failures_total

    print("\n" + "=" * 50)
    if failures_total == 0:
        print("RESULT: PASS")
    else:
        print(f"RESULT: FAIL ({failures_total} issues)")

    if args.report:
        Path(args.report).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Report written: {args.report}")

    return 0 if failures_total == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
