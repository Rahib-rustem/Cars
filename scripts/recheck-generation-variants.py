#!/usr/bin/env python3
"""One source generation id, two generations — split them exactly as the source's posting form shows.

Why (2026-11-06): the source reuses a generation id for two different generations of one model and
tells them apart only by the label it shows for the chosen year — Kia Sportage id 17 is
"2010 - 2014, III (SL)" in 2010–2014 and "2018 - 2021, III (China Market)" in 2018–2021. Our shard
merged both into one generation, so a 2011 Sportage offered "III (China Market) 2018 – 2021" and
the engines of both. The closed-range year answers (recheck-year-steps.py, year-steps/) show which
years carry which label; this asks the source, for exactly those years and bodies, the rest of the
seller's chain (fuel → drive → gearbox → modification), so every modification lands under the
generation the source lists it with. Nothing is typed by hand.

Per (year, body) of the generation: 1 request per step, all through the shared throttle
(fetch-external-posting-catalog.py) — runs next to the live checker. Answers are saved under
scripts/catalog-verify/gen-variants/ once a generation is complete; a refusal, an empty answer or no
network waits and asks the same generation again (never half-saved).

  python3 scripts/recheck-generation-variants.py --gen 8:121:17 --gen 8:5813:32   # ask + report
  python3 scripts/recheck-generation-variants.py --gen 8:121:17 --offline --apply # split in the shard

--apply writes the shard: the variant whose name matches our generation keeps it (and its photo);
every other variant becomes a second generation with the same source id (the catalog gives it its
own public id, VehicleCatalogService). Each variant gets the source's years (offeredYears) and only
the modifications the source lists under it, each with the years it is offered in. A modification
the source shows under two variants is reported and left where it is.
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import sys
import time
import urllib.error
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
SHARDS = ROOT / "backend/src/main/resources/data/vehicle-generations"
YEAR_STEPS = ROOT / "scripts/catalog-verify/year-steps"
ANSWERS = ROOT / "scripts/catalog-verify/gen-variants"
ANSWER_VERSION = 1
RETRY_WAIT_S = 15 * 60

_spec = importlib.util.spec_from_file_location("posting", Path(__file__).with_name("fetch-external-posting-catalog.py"))
posting = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(posting)


def variants_from_year_steps(make_id: str, model_id: str, gen_id: str) -> dict[str, dict[str, Any]]:
    """{label: {"years": [...], "bodies": {catId: name}, "asks": [(year, catId, bodyName)]}} for one source id."""
    answer = json.loads((YEAR_STEPS / f"{make_id}-{model_id}.json").read_text(encoding="utf-8"))
    out: dict[str, dict[str, Any]] = {}
    for year, bodies in sorted(answer["tree"].items()):
        for cat_id, body in bodies.items():
            label = body["gens"].get(gen_id)
            if label is None:
                continue
            v = out.setdefault(label, {"years": set(), "bodies": {}, "asks": []})
            v["years"].add(int(year))
            v["bodies"][cat_id] = body["name"]
            v["asks"].append((int(year), cat_id, body["name"]))
    for v in out.values():
        v["years"] = sorted(v["years"])
    return out


def step(q: dict[str, Any], key: str, where: str) -> list[Any]:
    resp = posting.fetch_form_data(q).get(key) or []
    if resp:
        return resp
    time.sleep(posting.EMPTY_STEP_RETRY_WAIT_S)
    resp = posting.fetch_form_data(q).get(key) or []
    if not resp:
        raise posting.EmptyStepError(f"{where} → {key}: empty twice")
    return resp


def ask_generation(make_id: str, model_id: str, gen_id: str, variants: dict[str, dict[str, Any]]) -> dict[str, Any]:
    """{label: {year: {catId: {fuelId: {"name", "gears": {gearId: {"name", "trans": {transId: {"name", "mods": {modId: name}}}}}}}}}}"""
    base = {"make_id_eq": make_id, "model_id_eq": model_id}
    tree: dict[str, Any] = {}
    for label, v in variants.items():
        for year, cat_id, body in v["asks"]:
            gen_q = {**base, "generation_years": posting.year_range(year), "category_id_eq": cat_id,
                     "generation_id_eq": gen_id}
            where = f"{year} › {body} › {label}"
            fuels: dict[str, Any] = {}
            for fuel in step(gen_q, "fuel_type_id", where):
                fid = str(fuel.get("id"))
                fq = {**gen_q, "fuel_type_id_eq": fid}
                gears: dict[str, Any] = {}
                for gear in step(fq, "gear_id", f"{where} › {fuel.get('name')}"):
                    gid = str(gear.get("id"))
                    gq = {**fq, "gear_id_eq": gid}
                    trans: dict[str, Any] = {}
                    for t in step(gq, "transmission_id", f"{where} › {fuel.get('name')} › {gear.get('name')}"):
                        tid = str(t.get("id"))
                        tq = {**gq, "transmission_id_eq": tid}
                        mods = {str(m.get("catalog_item_id")): m.get("name") or ""
                                for m in step(tq, "modification", f"{where} › {fuel.get('name')} › {gear.get('name')} › {t.get('name')}")}
                        trans[tid] = {"name": t.get("name") or "", "mods": mods}
                    gears[gid] = {"name": gear.get("name") or "", "trans": trans}
                fuels[fid] = {"name": fuel.get("name") or "", "gears": gears}
            tree.setdefault(label, {}).setdefault(str(year), {})[cat_id] = fuels
            print(f"    {where}: {sum(len(t['mods']) for f in fuels.values() for g in f['gears'].values() for t in g['trans'].values())} modifikasiya", flush=True)
    return {"v": ANSWER_VERSION, "askedAt": datetime.now(timezone.utc).isoformat(), "tree": tree}


def ask_until_answered(make_id: str, model_id: str, gen_id: str, variants: dict[str, dict[str, Any]]) -> dict[str, Any]:
    while True:
        try:
            return ask_generation(make_id, model_id, gen_id, variants)
        except posting.EmptyStepError as exc:
            print(f"  ⏸ boş cavab ({exc}) — {RETRY_WAIT_S // 60} dəq gözləyirəm, sonra yenidən", flush=True)
        except urllib.error.HTTPError as exc:
            print(f"  ⏸ mənbə imtina etdi ({exc}) — {RETRY_WAIT_S // 60} dəq gözləyirəm, sonra yenidən", flush=True)
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as exc:
            print(f"  ⏸ bağlantı yoxdur ({exc}) — {RETRY_WAIT_S // 60} dəq gözləyirəm, sonra yenidən", flush=True)
        time.sleep(RETRY_WAIT_S)


def mods_by_variant(answer: dict[str, Any]) -> dict[str, dict[str, dict[str, Any]]]:
    """{label: {modId: {"years": set, "catId", "fuelId", "gearId", "transId", "name"}}}"""
    out: dict[str, dict[str, dict[str, Any]]] = {}
    for label, years in answer["tree"].items():
        for year, cats in years.items():
            for cat_id, fuels in cats.items():
                for fid, f in fuels.items():
                    for gid, g in f["gears"].items():
                        for tid, t in g["trans"].items():
                            for mid, name in t["mods"].items():
                                e = out.setdefault(label, {}).setdefault(mid, {
                                    "years": set(), "catId": cat_id, "fuelId": fid, "gearId": gid, "transId": tid, "name": name})
                                e["years"].add(int(year))
    return out


def split(model: dict[str, Any], gen_id: str, variants: dict[str, dict[str, Any]], answer: dict[str, Any],
          apply: bool) -> list[str]:
    """Report lines; with apply, rewrites the model's generations in place."""
    lines: list[str] = []
    gens = model.get("generations") or []
    ours = [g for g in gens if str(g.get("id")) == gen_id]
    if len(ours) != 1:
        return [f"  ⚠️ bizdə bu id ilə {len(ours)} nəsil var — toxunulmadı"]
    ours = ours[0]
    by_variant = mods_by_variant(answer)
    seen_in: dict[str, list[str]] = {}
    for label, mods in by_variant.items():
        for mid in mods:
            seen_in.setdefault(mid, []).append(label)
    shared = {mid for mid, ls in seen_in.items() if len(ls) > 1}
    our_mods = {str(m.get("id")): (c, m) for c in ours.get("categories") or [] for m in c.get("modifications") or []}
    keep_label = next((l for l in variants if posting.parse_generation_label(l)[0] == ours.get("name")), None)
    # A modification the source lists under two variants (2026-11-21, Ford Granada «I» / «I (US)»): its
    # row stays under one of them (the kept generation when it is among them) and every other variant
    # lists it in sharedModifications with its own years — the catalog shows it under each (V121).
    # Before, it stayed under one variant only and the other lost those engines (Granada «I» 1972 sedan).
    owner_of = {mid: (keep_label if keep_label in seen_in[mid] else seen_in[mid][0]) for mid in shared}
    for mid in sorted(shared):
        lines.append(f"  ↔ mod {mid} mənbədə iki nəsildə: {seen_in[mid]} — sətir «{owner_of[mid]}»-də, digərində ortaq siyahıda")
    def shared_list(label: str) -> list[dict[str, Any]]:
        return [{"id": mid, "offeredYears": sorted(by_variant[label][mid]["years"])}
                for mid in sorted(shared) if label in seen_in[mid] and owner_of[mid] != label and mid in our_mods]
    new_gens: list[dict[str, Any]] = []
    for label, v in variants.items():
        name, years_label = posting.parse_generation_label(label)
        mods = by_variant.get(label, {})
        missing = sorted(m for m in mods if m not in our_mods and m not in shared)
        if missing:
            lines.append(f"  ⚠️ {name} ({years_label}): mənbədəki {len(missing)} mod bizdə yoxdur — {missing[:8]} (bu skript əlavə etmir)")
        mine = sorted(m for m in mods if m in our_mods and (m not in shared or owner_of[m] == label))
        lines.append(f"  - {name} ({years_label}): illər {v['years']} · ban {sorted(v['bodies'].values())} · {len(mine)} mod")
        if label == keep_label:
            continue
        gen = {k: val for k, val in ours.items() if k not in ("categories", "nameByCategory", "yearsLabelByCategory")}
        y_from, y_to = (years_label.replace("–", "-").split("-") + [""])[:2]
        gen.update({"name": name, "yearsLabel": years_label.replace(" - ", " – "),
                    "yearFrom": int(y_from.strip()) if y_from.strip().isdigit() else None,
                    "yearTo": int(y_to.strip()) if y_to.strip().isdigit() else None,
                    "offeredYears": v["years"], "photoUrl": None, "thumbnailUrl": None})
        gen.pop("sharedModifications", None)
        if shared_list(label):
            gen["sharedModifications"] = shared_list(label)
        cats: dict[str, dict[str, Any]] = {}
        for mid in mine:
            c, m = our_mods[mid]
            cat = cats.setdefault(str(c.get("id")), {k: val for k, val in c.items() if k != "modifications"} | {"modifications": []})
            cat["modifications"].append(m | {"generationName": name, "offeredYears": sorted(mods[mid]["years"])})
        gen["categories"] = list(cats.values())
        new_gens.append(gen)
    if keep_label is None:
        lines.append(f"  ⚠️ bizdəki ad «{ours.get('name')}» mənbənin heç bir variantına uyğun deyil — toxunulmadı")
        return lines
    moved = {str(m.get("id")) for g in new_gens for c in g["categories"] for m in c["modifications"]}
    keep_mods = by_variant.get(keep_label, {})
    unseen = sorted(m for m in our_mods if m not in moved and m not in keep_mods and m not in shared)
    if unseen:
        lines.append(f"  ⏸ {len(unseen)} mod mənbədə bu nəslin heç bir ilində yoxdur — yerində qalır (silinmir): {unseen[:8]}")
    if not apply:
        return lines
    ours["offeredYears"] = variants[keep_label]["years"]
    if shared_list(keep_label):
        ours["sharedModifications"] = shared_list(keep_label)
    else:
        ours.pop("sharedModifications", None)
    # A per-body label that was really another variant now lives on that variant's own generation —
    # left here, BMW 315 1975 sedan still read "I (1934 – 1937)" after the split (2026-11-11).
    for key, field in (("nameByCategory", "name"), ("yearsLabelByCategory", "yearsLabel")):
        moved_values = {g[field] for g in new_gens}
        by_body = {c: val for c, val in (ours.get(key) or {}).items() if val not in moved_values}
        if by_body:
            ours[key] = by_body
        else:
            ours.pop(key, None)
    for c in ours.get("categories") or []:
        kept = []
        for m in c.get("modifications") or []:
            mid = str(m.get("id"))
            if mid in moved:
                continue
            if mid in keep_mods:
                m["offeredYears"] = sorted(keep_mods[mid]["years"])
            kept.append(m)
        c["modifications"] = kept
    ours["categories"] = [c for c in ours.get("categories") or [] if c.get("modifications")]
    at = gens.index(ours)
    model["generations"] = gens[:at] + new_gens + gens[at:]
    return lines


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--gen", action="append", dest="gens", required=True, help="make:model:generation")
    ap.add_argument("--offline", action="store_true", help="only the saved answers, no request to the source")
    ap.add_argument("--apply", action="store_true", help="split the generations in the shards")
    args = ap.parse_args()
    ANSWERS.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y-%m-%d-%H%M")
    report = [f"# Bir mənbə id-si, iki nəsil — {stamp}", "",
              "_" + ("Kataloqa yazıldı" if args.apply else "Quru yoxlama, kataloqa heç nə yazılmayıb")
              + " — `scripts/recheck-generation-variants.py`._", ""]
    shards: dict[str, tuple[Path, dict[str, Any], str]] = {}
    for spec in args.gens:
        make_id, model_id, gen_id = spec.split(":")
        variants = variants_from_year_steps(make_id, model_id, gen_id)
        saved = ANSWERS / f"{make_id}-{model_id}-{gen_id}.json"
        answer = json.loads(saved.read_text(encoding="utf-8")) if saved.exists() else None
        if answer is None or answer.get("v") != ANSWER_VERSION:
            if args.offline:
                report.append(f"## {spec}: cavab saxlanmayıb — əvvəl --offline olmadan soruşun")
                continue
            print(f"  {spec}: {len(variants)} variant, {sum(len(v['asks']) for v in variants.values())} (il, ban)", flush=True)
            answer = ask_until_answered(make_id, model_id, gen_id, variants)
            saved.write_text(json.dumps(answer, ensure_ascii=False), encoding="utf-8")
        if make_id not in shards:
            path = SHARDS / f"{make_id}.json"
            raw = path.read_text(encoding="utf-8")
            shards[make_id] = (path, json.loads(raw), raw)
        shard = shards[make_id][1]
        model = next(m for m in shard["models"] if str(m.get("modelId")) == model_id)
        report.append(f"## {model.get('modelName')} — mənbə id {gen_id} ({spec})")
        report.extend(split(model, gen_id, variants, answer, args.apply))
        report.append("")
    if args.apply:
        for path, data, raw in shards.values():
            indent = 2 if raw.startswith("{\n  ") else None
            sep = (",", ": ") if indent else (",", ":")
            path.write_text(json.dumps(data, ensure_ascii=False, indent=indent, separators=sep)
                            + ("\n" if raw.endswith("\n") else ""), encoding="utf-8")
    out = ROOT / f"docs/catalog-parity/GEN-VARIANTS-{stamp}.md"
    out.write_text("\n".join(report) + "\n", encoding="utf-8")
    print("\n".join(report))
    print(f"→ {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
