#!/usr/bin/env python3
"""
Audit vehicle-generations shards against vehicle-catalog.json.

Finds gaps without mutating data. Use this before any fill/import so we only
add missing models — never overwrite existing external source trees.

Usage:
  python3 scripts/audit-vehicle-generation-gaps.py
  python3 scripts/audit-vehicle-generation-gaps.py --json reports/generation-gaps.json
  python3 scripts/audit-vehicle-generation-gaps.py --min-coverage 0.95 --popular-only
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DEFAULT_CATALOG = Path("backend/src/main/resources/data/vehicle-catalog.json")
DEFAULT_GEN_DIR = Path("backend/src/main/resources/data/vehicle-generations")

# external source popular order — fill these first when gaps exist.
POPULAR_MAKE_IDS = {"4", "1", "23", "8", "3", "5", "41", "2", "29", "163", "7", "20"}


@dataclass
class MakeGapReport:
    makeId: str
    makeName: str
    popular: bool
    severity: str  # critical | high | medium | low | ok
    catalogModelCount: int
    shardModelCount: int
    coverage: float
    generationCount: int
    modificationCount: int
    fetchStatus: str | None
    missingModelIds: list[str] = field(default_factory=list)
    missingModelNames: list[str] = field(default_factory=list)
    modelsWithoutGenerations: list[str] = field(default_factory=list)
    notes: list[str] = field(default_factory=list)


def load_json(path: Path) -> Any:
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def count_tree(models: list[dict[str, Any]]) -> tuple[int, int, list[str]]:
    gens = 0
    mods = 0
    no_gen: list[str] = []
    for model in models:
        name = str(model.get("modelName") or model.get("modelId") or "?")
        generations = model.get("generations") or []
        if not generations:
            no_gen.append(name)
        for gen in generations:
            gens += 1
            for category in gen.get("categories") or []:
                mods += len(category.get("modifications") or [])
    return gens, mods, no_gen


def classify(
    *,
    missing_file: bool,
    empty: bool,
    coverage: float,
    gens: int,
    mods: int,
    catalog_n: int,
    popular: bool,
) -> str:
    if missing_file or empty:
        return "critical"
    if coverage < 0.5 and catalog_n >= 20:
        return "high"
    if coverage < 0.85 and (popular or catalog_n >= 40):
        return "high"
    if coverage < 0.9:
        return "medium"
    if gens == 0 or (gens > 0 and mods == 0):
        return "medium"
    if coverage < 0.98:
        return "low"
    return "ok"


def audit_make(make: dict[str, Any], gen_dir: Path, min_coverage: float) -> MakeGapReport:
    make_id = str(make["id"])
    make_name = str(make.get("name") or make_id)
    popular = make_id in POPULAR_MAKE_IDS or bool(make.get("popular"))
    catalog_models = make.get("models") or []
    catalog_by_id = {str(m["id"]): str(m.get("name") or m["id"]) for m in catalog_models}

    path = gen_dir / f"{make_id}.json"
    if not path.exists():
        return MakeGapReport(
            makeId=make_id,
            makeName=make_name,
            popular=popular,
            severity="critical",
            catalogModelCount=len(catalog_models),
            shardModelCount=0,
            coverage=0.0,
            generationCount=0,
            modificationCount=0,
            fetchStatus=None,
            missingModelIds=list(catalog_by_id),
            missingModelNames=list(catalog_by_id.values()),
            notes=["shard file missing"],
        )

    shard = load_json(path)
    models = shard.get("models") or []
    shard_ids = {str(m.get("modelId")) for m in models if m.get("modelId") is not None}
    gens, mods, no_gen = count_tree(models)
    missing_ids = sorted(set(catalog_by_id) - shard_ids)
    missing_names = [catalog_by_id[i] for i in missing_ids]
    coverage = (len(set(catalog_by_id) & shard_ids) / len(catalog_by_id)) if catalog_by_id else 1.0
    fetch_status = shard.get("fetchStatus")
    empty = bool(fetch_status) or len(models) == 0

    severity = classify(
        missing_file=False,
        empty=empty,
        coverage=coverage,
        gens=gens,
        mods=mods,
        catalog_n=len(catalog_models),
        popular=popular,
    )
    # Respect caller threshold: anything below min_coverage is at least "low".
    if severity == "ok" and coverage < min_coverage and missing_ids:
        severity = "low"

    notes: list[str] = []
    if fetch_status:
        notes.append(f"fetchStatus={fetch_status}")
    if empty:
        notes.append("empty shard — safe to replace entirely from trusted source")
    elif missing_ids:
        notes.append(
            f"{len(missing_ids)} catalog models missing in shard — add only these, do not rewrite existing"
        )
    if no_gen:
        notes.append(f"{len(no_gen)} shard models have zero generations")

    return MakeGapReport(
        makeId=make_id,
        makeName=make_name,
        popular=popular,
        severity=severity,
        catalogModelCount=len(catalog_models),
        shardModelCount=len(models),
        coverage=round(coverage, 4),
        generationCount=gens,
        modificationCount=mods,
        fetchStatus=fetch_status,
        missingModelIds=missing_ids,
        missingModelNames=missing_names,
        modelsWithoutGenerations=no_gen,
        notes=notes,
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit vehicle-generation gaps vs catalog")
    parser.add_argument("--catalog", type=Path, default=DEFAULT_CATALOG)
    parser.add_argument("--gen-dir", type=Path, default=DEFAULT_GEN_DIR)
    parser.add_argument("--json", type=Path, help="Write full report JSON to this path")
    parser.add_argument(
        "--min-coverage",
        type=float,
        default=0.98,
        help="Coverage below this is flagged even if otherwise ok (default 0.98)",
    )
    parser.add_argument("--popular-only", action="store_true")
    parser.add_argument("--severity", choices=["critical", "high", "medium", "low"], action="append")
    args = parser.parse_args()

    if not args.catalog.exists():
        print(f"Catalog not found: {args.catalog}", file=sys.stderr)
        return 1
    if not args.gen_dir.is_dir():
        print(f"Generations dir not found: {args.gen_dir}", file=sys.stderr)
        return 1

    catalog = load_json(args.catalog)
    makes = catalog.get("makes") or []
    reports = [audit_make(m, args.gen_dir, args.min_coverage) for m in makes]

    if args.popular_only:
        reports = [r for r in reports if r.popular]

    order = {"critical": 0, "high": 1, "medium": 2, "low": 3, "ok": 4}
    if args.severity:
        allowed = set(args.severity)
        reports = [r for r in reports if r.severity in allowed]

    reports.sort(key=lambda r: (order.get(r.severity, 9), -r.catalogModelCount, r.makeName.lower()))

    counts: dict[str, int] = {}
    for r in reports:
        counts[r.severity] = counts.get(r.severity, 0) + 1

    print("Vehicle generation gap audit")
    print(f"  catalog makes: {len(makes)}")
    print(f"  reported:      {len(reports)}")
    for key in ("critical", "high", "medium", "low", "ok"):
        if key in counts:
            print(f"  {key:10} {counts[key]}")
    print()

    actionable = [r for r in reports if r.severity != "ok"]
    print(f"Actionable gaps: {len(actionable)}")
    print("-" * 100)
    for r in actionable:
        miss = f" missing={len(r.missingModelIds)}" if r.missingModelIds else ""
        pop = " ★" if r.popular else ""
        print(
            f"[{r.severity:8}]{pop} {r.makeId:>4} {r.makeName:<24} "
            f"cov={r.coverage:.1%} cat={r.catalogModelCount} shard={r.shardModelCount} "
            f"gens={r.generationCount} mods={r.modificationCount}{miss}"
        )
        if r.missingModelNames[:8]:
            sample = ", ".join(r.missingModelNames[:8])
            more = len(r.missingModelNames) - 8
            suffix = f" (+{more})" if more > 0 else ""
            print(f"             missing models: {sample}{suffix}")

    payload = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "catalog": str(args.catalog),
        "genDir": str(args.gen_dir),
        "minCoverage": args.min_coverage,
        "counts": counts,
        "policy": {
            "keepExisting": True,
            "neverOverwriteModelTree": True,
            "emptyShardsMayReplace": True,
            "matchByNormalizedModelName": True,
            "requireYearOverlapForGenerations": True,
            "manualReviewPopularMakes": True,
        },
        "makes": [asdict(r) for r in reports],
    }

    if args.json:
        args.json.parent.mkdir(parents=True, exist_ok=True)
        args.json.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print()
        print(f"Wrote {args.json}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
