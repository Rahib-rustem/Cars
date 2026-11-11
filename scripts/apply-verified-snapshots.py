#!/usr/bin/env python3
"""
Copy source-verified catalog fixes from the checker's snapshots into our JSON shards.

The checker (verify-catalog-vs-external.py) saves exactly what the source returned for every
model it checks: scripts/catalog-verify/snapshots/<makeId>/<modelId>.json. This script compares
each snapshot with our shard and, for models the checker marked "mismatch", takes the source's
values verbatim — nothing is typed by hand or guessed by an agent.

What it changes (source wins):
  - a generation the source has and we don't → added (with its body types and sample modifications)
  - a generation whose name changed (same id, one on each side) → renamed
  - generation years label / yearFrom / yearTo → set to the source's
  - a body type the source lists for a generation and we don't → added
  - a modification the source has and we don't → added
  - a modification field that differs (doors, seats, cc, hp, fuel, transmission, drive, body) → source value

What it never does (listed in the plan for a second, later confirmation):
  - delete a generation, body type or modification that only we have
  - touch group members marked "unverified" (the source has no own page for them)
  - fix duplicate generation ids (K2) — that is a DB/code change, not data

New photo/icon URLs point at the source CDN; run scripts/migrate-catalog-media.py --resume
afterwards so the data only carries our own catalog/... keys.

Usage:
  python3 scripts/apply-verified-snapshots.py              # dry run → docs/catalog-parity/APPLY-PLAN.md
  python3 scripts/apply-verified-snapshots.py --apply      # write shards (backup first)
  python3 scripts/apply-verified-snapshots.py --make-id 23 # one make
"""

from __future__ import annotations

import argparse
import copy
import json
import tarfile
from datetime import datetime
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
SHARDS = ROOT / "backend/src/main/resources/data/vehicle-generations"
STATE = ROOT / "scripts/catalog-verify/state.json"
SNAPSHOTS = ROOT / "scripts/catalog-verify/snapshots"
PLAN = ROOT / "docs/catalog-parity/APPLY-PLAN.md"
BACKUPS = Path.home() / "avtoline-backups"

MOD_FIELDS = [
    ("categoryName", "ban"), ("fuelTypeName", "yanacaq"), ("engineVolumeCc", "həcm cc"),
    ("powerHp", "at gücü"), ("transmissionName", "qutu"), ("gearName", "ötürücü"),
    ("doors", "qapı"), ("seats", "yer"),
]
GEN_FIELDS = ("yearsLabel", "yearFrom", "yearTo")


def load(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def gen_key(g: dict[str, Any]) -> str:
    return f"{g.get('id')}·{(g.get('name') or '').strip()}"


def mods_of(gen: dict[str, Any]) -> dict[str, tuple[dict[str, Any], dict[str, Any]]]:
    return {m["id"]: (c, m) for c in gen.get("categories") or [] for m in c.get("modifications") or [] if m.get("id")}


def merge_model(ours: dict[str, Any], src: dict[str, Any], *, additions_only: bool = False) -> tuple[list[str], list[str]]:
    """Mutates `ours` toward `src`. Returns (changes, left_for_confirmation).

    additions_only: the snapshot covers only part of the model (the posting-form crawl of the
    years we lack) and its numbers are parsed from labels ("2.0 L" → 2000 cc), so nothing that
    is already ours is renamed, re-dated, re-valued or listed as "only ours" — only what is
    missing is added."""
    changes: list[str] = []
    later: list[str] = []
    ours.setdefault("generations", [])
    o_by = {gen_key(g): g for g in ours["generations"]}
    s_by = {gen_key(g): g for g in src.get("generations") or []}

    # Renames: same id, exactly one unmatched generation on each side.
    only_o = [k for k in o_by if k not in s_by]
    only_s = [k for k in s_by if k not in o_by]
    for sk in ([] if additions_only else list(only_s)):
        sid = s_by[sk].get("id")
        o_same = [k for k in only_o if o_by[k].get("id") == sid]
        s_same = [k for k in only_s if s_by[k].get("id") == sid]
        if len(o_same) == 1 and len(s_same) == 1:
            g = o_by.pop(o_same[0])
            changes.append(f"nəsil adı: '{g.get('name')}' → '{s_by[sk].get('name')}' (id {sid})")
            g["name"] = s_by[sk].get("name")
            o_by[sk] = g
            only_o.remove(o_same[0])
            only_s.remove(sk)

    for sk in only_s:
        g = copy.deepcopy(s_by[sk])
        ours["generations"].append(g)
        o_by[sk] = g
        n = sum(len(c.get("modifications") or []) for c in g.get("categories") or [])
        changes.append(f"nəsil əlavə: {g.get('name')} ({g.get('yearsLabel')}), {len(g.get('categories') or [])} ban, {n} modifikasiya")
    for ok in ([] if additions_only else only_o):
        later.append(f"nəsil yalnız bizdə: {o_by[ok].get('name')} ({o_by[ok].get('yearsLabel')}) — silmək üçün 2-ci təsdiq")

    for sk, sg in s_by.items():
        og = o_by[sk]
        if og is sg:
            continue  # just added
        for f in ([] if additions_only else GEN_FIELDS):
            if sg.get(f) is not None and og.get(f) != sg.get(f):
                changes.append(f"{og.get('name')}: {f} '{og.get(f)}' → '{sg.get(f)}'")
                og[f] = sg.get(f)
        o_cats = {c.get("name"): c for c in og.setdefault("categories", [])}
        for sc in sg.get("categories") or []:
            if sc.get("name") not in o_cats:
                c = copy.deepcopy(sc)
                og["categories"].append(c)
                o_cats[c.get("name")] = c
                changes.append(f"{og.get('name')}: ban əlavə — {c.get('name')} ({len(c.get('modifications') or [])} modifikasiya)")
        s_cat_names = {c.get("name") for c in sg.get("categories") or []}
        for name in ([] if additions_only else o_cats):
            if name not in s_cat_names:
                later.append(f"{og.get('name')}: ban yalnız bizdə — {name} — silmək üçün 2-ci təsdiq")
        o_mods = mods_of(og)
        for mid, (sc, sm) in mods_of(sg).items():
            if mid not in o_mods:
                target = o_cats.get(sc.get("name"))
                target.setdefault("modifications", []).append(copy.deepcopy(sm))
                changes.append(f"{og.get('name')}: modifikasiya əlavə — {sm.get('categoryName')}/{sm.get('fuelTypeName')}/"
                               f"{sm.get('engineVolumeCc')}cc/{sm.get('powerHp')}hp/{sm.get('transmissionName')} (id {mid})")
                continue
            om = o_mods[mid][1]
            for f, label in ([] if additions_only else MOD_FIELDS):
                if sm.get(f) is not None and om.get(f) != sm.get(f):
                    changes.append(f"{og.get('name')}: modifikasiya {mid} {label} '{om.get(f)}' → '{sm.get(f)}'")
                    om[f] = sm.get(f)
    ours["generations"].sort(key=lambda g: (g.get("yearFrom") or 0, g.get("name") or ""))
    return changes, later


# ── form parity (2026-10-24): snapshots of verify-catalog-formdata-full.py v3 carry the source's
# posting form walked for EVERY year (model.yearTrees). The seller must get exactly what the
# source's form offers, so these values are taken over — not only additions.
def offered_years(year_trees: dict[str, Any], gen_id: str, name: str | None,
                  name_by_body: dict[str, str] | None) -> list[int]:
    """Every year the source's form lists this generation under any body — by the generation's own
    name or by the name it carries under that body (nameByCategory). Keyed by name alone (before
    2026-11-11), a body shown under another name lost its years: BMW 118 gen 45 is "II (F52)
    2016 – 2019" under the sedan and "II (F20/F21) 2011 – 2015" under the hatchbacks, so the
    hatchbacks' 2011–2015 were dropped and 2014 vanished from the model."""
    out: set[int] = set()
    for y, cats in (year_trees or {}).items():
        for cat_id, c in cats.items():
            g = (c.get("gens") or {}).get(gen_id)
            if g and g.get("name") in (name, (name_by_body or {}).get(str(cat_id))):
                out.add(int(y))
    return sorted(out)


FORM_MOD_FIELDS = [
    ("optionName", "ad"), ("fuelTypeId", "yanacaq id"), ("fuelTypeName", "yanacaq"), ("gearId", "ötürücü id"),
    ("gearName", "ötürücü"), ("transmissionId", "qutu id"), ("transmissionName", "qutu"), ("powerHp", "at gücü"),
    ("seatsOptions", "yer variantları"), ("seats", "yer"), ("doors", "qapı"), ("batteryCapacity", "batareya"),
    ("offeredYears", "formada göstərildiyi illər"),
]


def labels_by_body(trees: dict[str, Any], gen_id: str, default: str | None,
                   field: str = "yearsLabel") -> dict[str, str] | None:
    """{categoryId: value} for the bodies under which the source's form shows this generation's
    `field` differently from its own — years (LADA 4x4 I Restaylinq: 3-door "1995 – 2019", 5-door
    "1991 – 2019") or name (Kia K3 gen 45: sedan "II (China Market)", 5-door "II (BD)")."""
    out: dict[str, str] = {}
    for bodies in trees.values():
        for cat_id, body in bodies.items():
            label = ((body.get("gens") or {}).get(gen_id) or {}).get(field)
            if label and label != default:
                out[str(cat_id)] = label
    return out or None


def year_values_trusted(src: dict[str, Any]) -> bool:
    """Which years a generation/modification is offered in is only known from a crawl that asked each
    year as a closed range. Older snapshots asked "from that year on" and carried every later year
    too (ROOT-CAUSES-PLAN.md §11) — their generations, modifications and option values are still
    the source's own, only the per-year offer is not."""
    return src.get("yearQuery") == "closed-range"


def merge_form_parity(ours: dict[str, Any], snap: dict[str, Any]) -> tuple[list[str], list[str]]:
    src = snap["model"]
    changes, later = merge_model(ours, src, additions_only=True)  # what is missing → added
    if not year_values_trusted(src):
        # merge_model copies an added generation/modification whole — its offeredYears came from the
        # open-range crawl too. The model's generations' offeredYears are left alone: those come only
        # from a closed-range crawl (recheck-year-steps.py).
        for g in ours.get("generations") or []:
            for _c, m in mods_of(g).values():
                m.pop("offeredYears", None)
    o_by = {gen_key(g): g for g in ours.get("generations") or []}
    for sg in src.get("generations") or []:
        og = o_by.get(gen_key(sg))
        if og is None:
            continue
        for f in ("yearsLabel", "yearFrom", "yearTo"):
            if sg.get(f) is not None and og.get(f) != sg.get(f):
                changes.append(f"{og.get('name')}: {f} '{og.get(f)}' → '{sg.get(f)}'")
                og[f] = sg.get(f)
        for field, key, label in (("yearsLabel", "yearsLabelByCategory", "bana görə illər"),
                                  ("name", "nameByCategory", "bana görə ad")):
            by_body = labels_by_body(src.get("yearTrees") or {}, str(sg.get("id")), sg.get(field), field)
            if (og.get(key) or None) != by_body:
                changes.append(f"{og.get('name')}: {label} '{og.get(key)}' → '{by_body}'")
                if by_body:
                    og[key] = by_body
                else:
                    og.pop(key, None)
        years = offered_years(src.get("yearTrees") or {}, str(sg.get("id")), sg.get("name"),
                              og.get("nameByCategory")) if year_values_trusted(src) else None
        if years and og.get("offeredYears") != years:
            changes.append(f"{og.get('name')}: formada göstərildiyi illər → {years[0]}–{years[-1]} ({len(years)} il)")
            og["offeredYears"] = years
        o_mods = mods_of(og)
        for mid, (_sc, sm) in mods_of(sg).items():
            if mid not in o_mods:
                continue
            om = o_mods[mid][1]
            for f, label in FORM_MOD_FIELDS:
                if f == "offeredYears" and not year_values_trusted(src):
                    continue
                if sm.get(f) is not None and om.get(f) != sm.get(f):
                    changes.append(f"{og.get('name')}: modifikasiya {mid} {label} '{om.get(f)}' → '{sm.get(f)}'")
                    om[f] = sm.get(f)
            # volume: the form shows litres with one decimal — keep our exact cc unless it reads differently
            s_cc, o_cc = sm.get("engineVolumeCc"), om.get("engineVolumeCc")
            if s_cc and (not o_cc or round(o_cc / 100) != round(s_cc / 100)):
                changes.append(f"{og.get('name')}: modifikasiya {mid} həcm '{o_cc}' → '{s_cc}'")
                om["engineVolumeCc"] = s_cc
                om["engineCapacityLiters"] = sm.get("engineCapacityLiters")
        s_ids = set(mods_of(sg))
        for mid in o_mods:
            if mid not in s_ids:
                later.append(f"{og.get('name')}: modifikasiya yalnız bizdə — id {mid} — silmək üçün 2-ci təsdiq")
    for g in ours.get("generations") or []:  # crawl-only detail, not catalog data
        for m in mods_of(g).values():
            m[1].pop("seatsByYear", None)
    s_keys = {gen_key(g) for g in src.get("generations") or []}
    for k, g in o_by.items():
        if k not in s_keys:
            later.append(f"nəsil yalnız bizdə: {g.get('name')} ({g.get('yearsLabel')}) — silmək üçün 2-ci təsdiq")
    return changes, later


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--apply", action="store_true", help="Write the shards (default: plan only)")
    ap.add_argument("--make-id", action="append", dest="make_ids")
    ap.add_argument("--model", action="append", dest="models", help="make:model (repeatable)")
    args = ap.parse_args()

    entries = load(STATE)["entries"]
    shards: dict[str, dict[str, Any]] = {}
    plan: dict[str, list[str]] = {}
    totals = {"models": 0, "changes": 0, "later": 0, "no_snapshot": 0}

    for key, entry in sorted(entries.items(), key=lambda kv: (kv[1].get("makeName") or "", kv[1].get("modelName") or "")):
        make_id, model_id = key.split(":")
        if entry.get("status") != "mismatch" or (args.make_ids and make_id not in args.make_ids):
            continue
        if args.models and key not in args.models:
            continue
        snap_path = SNAPSHOTS / make_id / f"{model_id}.json"
        if not snap_path.exists():
            totals["no_snapshot"] += 1
            continue
        snap = load(snap_path)
        # Only a snapshot taken at or after the check that raised the mismatch is trusted.
        if (snap.get("fetchedAt") or "") < (entry.get("checkedAt") or ""):
            totals["no_snapshot"] += 1
            continue
        if make_id not in shards:
            shards[make_id] = load(SHARDS / f"{make_id}.json")
        models = shards[make_id].setdefault("models", [])
        ours = next((m for m in models if str(m.get("modelId")) == model_id), None)
        if ours is None:
            ours = {"modelId": model_id, "modelName": entry.get("modelName"), "generations": []}
            models.append(ours)
        if snap["model"].get("yearTrees"):
            changes, later = merge_form_parity(ours, snap)
        else:
            changes, later = merge_model(ours, snap["model"], additions_only=bool(snap.get("partial")))
        if changes or later:
            totals["models"] += 1
            totals["changes"] += len(changes)
            totals["later"] += len(later)
            lines = [f"### {entry.get('makeName')} {entry.get('modelName')} (`{key}`, mənbə {snap['fetchedAt'][:16]})"]
            lines += [f"- ✏️ {c}" for c in changes] + [f"- ⏸ {l}" for l in later]
            plan.setdefault(entry.get("makeName") or make_id, []).extend(lines + [""])

    head = [
        "# Kataloq düzəliş planı — mənbənin öz cavabından",
        "",
        f"_{'TƏTBİQ OLUNDU' if args.apply else 'Quru yoxlama (heç nə yazılmayıb)'} — {datetime.now():%Y-%m-%d %H:%M}, "
        f"`scripts/apply-verified-snapshots.py`._",
        "",
        f"**{totals['models']} model · {totals['changes']} dəyişiklik (✏️) · {totals['later']} 2-ci təsdiq gözləyir (⏸)** · "
        f"snapshot-u olmayan mismatch: {totals['no_snapshot']}",
        "",
        "✏️ = mənbənin dəyəri götürülür. ⏸ = yalnız bizdə var, silinmir — başqa gün ikinci yoxlamadan sonra.",
        "",
    ]
    body = []
    for make in sorted(plan):
        body += [f"## {make}", ""] + plan[make]
    # An applied plan is kept as its own dated record; a later dry run must not overwrite it.
    out = PLAN.with_name(f"APPLIED-{datetime.now():%Y-%m-%d-%H%M}.md") if args.apply else PLAN
    out.write_text("\n".join(head + body) + "\n", encoding="utf-8")
    print(f"{totals} → {out}")

    if args.apply and shards:
        BACKUPS.mkdir(exist_ok=True)
        backup = BACKUPS / f"catalog-shards-before-apply-{datetime.now():%Y%m%d-%H%M%S}.tar.gz"
        with tarfile.open(backup, "w:gz") as tar:
            for make_id in shards:
                tar.add(SHARDS / f"{make_id}.json", arcname=f"{make_id}.json")
        for make_id, shard in shards.items():
            shard["modelCount"] = len(shard.get("models") or [])
            (SHARDS / f"{make_id}.json").write_text(json.dumps(shard, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"wrote {len(shards)} shards; backup {backup}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
