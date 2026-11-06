#!/usr/bin/env python3
"""Year → body → generation, asked again from the source's posting form with the year as a closed range.

Why (2026-11-03): every crawl until then sent q[generation_years][] once, which the source reads as
"from that year on" — each year also carried every later year's bodies and generations. Those years
were written into offeredYears for Kia, Land Rover, Changan, LADA and Hyundai (Kia Optima 2005 Sedan
offered 8 generations, the posting page shows 3). offeredYears was removed from those makes; this
asks only the year-dependent steps again — never the sub-tree under a generation, which does not
depend on the year — so the exact years come back in hours, not days
(docs/catalog-parity/ROOT-CAUSES-PLAN.md §11).

Per model: 1 request for the year list, 1 per year for its bodies, 1 per (year, body) for its
generations — all through the shared throttle (fetch-external-autocatalog.py). Each model's answers
are saved under scripts/catalog-verify/year-steps/ only once complete. No network (sleep, outage),
an empty answer or a refusal never moves on: it waits and asks the same model again
(ask_until_answered); Ctrl-C resumes from the next unsaved model.

Writes nothing to the catalog without --apply. The report lists, per model, every generation whose
years on the source differ from its own years label, generations only one side has, and bodies a
year offers on one side only.

  python3 scripts/recheck-year-steps.py --make-id 8 --make-id 20      # ask the source + report
  python3 scripts/recheck-year-steps.py --make-id 8 --offline --apply  # report from saved answers, write offeredYears
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import sys
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
SHARDS = ROOT / "backend/src/main/resources/data/vehicle-generations"
ANSWERS = ROOT / "scripts/catalog-verify/year-steps"
REPORTS = ROOT / "docs/catalog-parity"
ANSWER_VERSION = 1

_spec = importlib.util.spec_from_file_location("posting", Path(__file__).with_name("fetch-external-posting-catalog.py"))
posting = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(posting)


def ask_model(make_id: str, model_id: str) -> dict[str, Any]:
    """{"years": [...], "tree": {year: {bodyId: {"name", "gens": {genId: label}}}}} as the page offers it."""
    base = {"make_id_eq": make_id, "model_id_eq": model_id}

    def step(q: dict[str, Any], key: str, where: str) -> list[Any]:
        resp = posting.fetch_form_data(q).get(key) or []
        if resp:
            return resp
        # Reached through an option the source itself offered — empty is suspicious (soft block).
        import time
        time.sleep(posting.EMPTY_STEP_RETRY_WAIT_S)
        resp = posting.fetch_form_data(q).get(key) or []
        if not resp:
            raise posting.EmptyStepError(f"{where} → {key}: empty twice")
        return resp

    years = posting.fetch_form_data(base).get("generation_years") or []
    print(f"    illər: {', '.join(str(y) for y in years)}", flush=True)
    tree: dict[str, Any] = {}
    for year in years:
        year_q = {**base, "generation_years": posting.year_range(year)}
        ytree = tree.setdefault(str(year), {})
        cats = step(year_q, "category_id", f"{year}")
        print(f"    {year} → ban: {', '.join(c.get('name') or '' for c in cats)}", flush=True)
        for cat in cats:
            cat_id = str(cat.get("id"))
            gens = step({**year_q, "category_id_eq": cat_id}, "generation_id", f"{year} › {cat.get('name')}")
            print(f"    {year} › {cat.get('name')} → nəsil: {' | '.join(g.get('name') or '' for g in gens)}", flush=True)
            ytree[cat_id] = {"name": cat.get("name") or "",
                             "gens": {str(g.get("id")): g.get("name") or "" for g in gens}}
    return {"v": ANSWER_VERSION, "askedAt": datetime.now(timezone.utc).isoformat(), "years": years, "tree": tree}


EMPTY_ANSWER_WAIT_S = 15 * 60
NETWORK_POLL_S = 30


def wait_for_network() -> None:
    """Until the source's host resolves again — DNS only, no request to the source."""
    import socket
    import time
    import urllib.parse
    host = urllib.parse.urlsplit(posting.BASE_URL).hostname or ""
    while True:
        try:
            socket.getaddrinfo(host, 443)
            return
        except OSError:
            time.sleep(NETWORK_POLL_S)


def block_seconds_left() -> float:
    import time
    throttle = posting._shared_throttle()
    try:
        state = json.loads(Path(throttle.THROTTLE_FILE).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return 0.0
    return max(0.0, float(state.get("cooldownUntil") or 0) - time.time())


def ask_until_answered(make_id: str, model_id: str, name: str) -> dict[str, Any]:
    """The model is asked again from its start until it gets a complete answer — never skipped. No
    network (Mac asleep, connection down), an empty answer (the source's quiet block) or a refusal
    each wait here and then retry the same model; a half-asked model is never saved."""
    import time
    import urllib.error
    throttle = posting._shared_throttle()
    while True:
        try:
            print(f"  {make_id}:{model_id} {name} …", flush=True)
            return ask_model(make_id, model_id)
        except throttle.SourceBlockedError as exc:
            wait = block_seconds_left() + 30 or EMPTY_ANSWER_WAIT_S
            print(f"  ⏸ mənbə imtina etdi ({exc}) — {int(wait // 60)} dəq gözləyirəm, sonra {name} yenidən", flush=True)
            time.sleep(wait)
        except posting.EmptyStepError as exc:
            print(f"  ⏸ boş cavab ({exc}) — {EMPTY_ANSWER_WAIT_S // 60} dəq gözləyirəm, sonra {name} yenidən", flush=True)
            time.sleep(EMPTY_ANSWER_WAIT_S)
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as exc:
            print(f"  ⏸ bağlantı yoxdur ({exc}) — internet qayıdana qədər gözləyirəm, sonra {name} yenidən", flush=True)
            wait_for_network()
            time.sleep(NETWORK_POLL_S)


def label_years(g: dict[str, Any]) -> list[int]:
    yf, yt = g.get("yearFrom"), g.get("yearTo") or date.today().year
    return list(range(yf, yt + 1)) if yf else []


def compare(model: dict[str, Any], answer: dict[str, Any]) -> dict[str, Any]:
    tree = answer["tree"]
    src_years: dict[str, set[int]] = {}
    src_label: dict[str, str] = {}
    src_bodies: dict[int, set[str]] = {}
    for y, bodies in tree.items():
        for cat_id, body in bodies.items():
            src_bodies.setdefault(int(y), set()).add(body["name"])
            for gid, label in body["gens"].items():
                src_years.setdefault(gid, set()).add(int(y))
                src_label[gid] = label
    ours = {str(g.get("id")): g for g in model.get("generations") or []}
    out: dict[str, Any] = {"offered": {}, "onlySource": [], "onlyOurs": [], "bodies": []}
    for gid, g in ours.items():
        if gid not in src_years:
            out["onlyOurs"].append(f"{g.get('name')} ({g.get('yearsLabel')})")
            continue
        years = sorted(src_years[gid])
        if years != label_years(g):
            out["offered"][gid] = years
    for gid in src_years.keys() - ours.keys():
        out["onlySource"].append(src_label[gid])
    # (generation, body) → the years the source lists that body under that generation. Written onto
    # the body's modifications (the cascade offers a body in a year only through its modifications).
    src_gen_body: dict[tuple[str, str], set[int]] = {}
    for y, bodies in tree.items():
        for body in bodies.values():
            for gid in body["gens"]:
                src_gen_body.setdefault((gid, body["name"]), set()).add(int(y))
    out["bodyYears"] = {}
    out["bodyOnlyOurs"] = []
    for gid, g in ours.items():
        if gid not in src_years:
            continue
        gen_years = out["offered"].get(gid) or label_years(g)
        for c in g.get("categories") or []:
            years = sorted(src_gen_body.get((gid, c.get("name")), set()))
            if not years:
                out["bodyOnlyOurs"].append(f"{g.get('name')} › {c.get('name')}")
            elif years != gen_years:
                out["bodyYears"][(gid, c.get("name"))] = years
    our_bodies: dict[int, set[str]] = {}
    for gid, g in ours.items():
        gen_years = out["offered"].get(gid) or label_years(g)
        for c in g.get("categories") or []:
            years = out["bodyYears"].get((gid, c.get("name")))
            if years is None and (gid, c.get("name")) not in src_gen_body and gid in src_years:
                years = []  # only ours — stays in the data (never deleted here) but the source never offers it
            for y in (gen_years if years is None else years):
                our_bodies.setdefault(y, set()).add(c.get("name"))
    for y in sorted(set(src_bodies) | set(our_bodies)):
        a, b = src_bodies.get(y, set()), our_bodies.get(y, set())
        if a != b:
            out["bodies"].append(f"{y}: mənbə {sorted(a)} · bizdə {sorted(b)}")
    return out


def write_shard(path: Path, data: dict[str, Any], raw: str) -> None:
    indent = 2 if raw.startswith("{\n  ") else None
    sep = (",", ": ") if indent else (",", ":")
    path.write_text(json.dumps(data, ensure_ascii=False, indent=indent, separators=sep)
                    + ("\n" if raw.endswith("\n") else ""), encoding="utf-8")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--make-id", action="append", dest="make_ids", required=True)
    ap.add_argument("--model", action="append", dest="models", default=[],
                    help="make:model — only these models of their make (others of that make are left out)")
    ap.add_argument("--offline", action="store_true", help="only the saved answers, no request to the source")
    ap.add_argument("--apply", action="store_true", help="write offeredYears into the shards")
    args = ap.parse_args()
    ANSWERS.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y-%m-%d-%H%M")
    lines = [f"# İl → ban → nəsil, mənbədən yenidən (qapalı il aralığı) — {stamp}", "",
             "_" + ("Kataloqa yazıldı (offeredYears)" if args.apply else "Quru yoxlama, kataloqa heç nə yazılmayıb")
             + " — `scripts/recheck-year-steps.py`._", ""]
    for make_id in args.make_ids:
        path = SHARDS / f"{make_id}.json"
        raw = path.read_text(encoding="utf-8")
        shard = json.loads(raw)
        totals = {"models": 0, "asked": 0, "missing": 0, "offered": 0, "onlySource": 0, "onlyOurs": 0, "bodies": 0}
        section: list[str] = []
        for model in shard.get("models") or []:
            model_id = str(model.get("modelId"))
            name = model.get("modelName") or model.get("name") or model_id
            only = [m.split(":", 1)[1] for m in args.models if m.split(":", 1)[0] == make_id]
            if only and model_id not in only:
                continue
            saved = ANSWERS / f"{make_id}-{model_id}.json"
            answer = json.loads(saved.read_text(encoding="utf-8")) if saved.exists() else None
            if answer is None or answer.get("v") != ANSWER_VERSION:
                if args.offline:
                    totals["missing"] += 1
                    continue
                answer = ask_until_answered(make_id, model_id, name)
                saved.write_text(json.dumps(answer, ensure_ascii=False), encoding="utf-8")
                totals["asked"] += 1
            totals["models"] += 1
            diff = compare(model, answer)
            gens = {str(g.get("id")): g for g in model.get("generations") or []}
            for gid, g in gens.items():
                if args.apply:
                    if gid in diff["offered"]:
                        g["offeredYears"] = diff["offered"][gid]
                    else:
                        g.pop("offeredYears", None)
                    for c in g.get("categories") or []:
                        body_years = diff["bodyYears"].get((gid, c.get("name")))
                        for mod in c.get("modifications") or []:
                            if body_years:
                                mod["offeredYears"] = body_years
                            else:
                                mod.pop("offeredYears", None)
            rows = [f"  - {gens[gid].get('name')} ({gens[gid].get('yearsLabel')}): mənbə illəri "
                    f"{years[0]}–{years[-1]} ({len(years)} il)" + ("" if years == list(range(years[0], years[-1] + 1))
                                                                   else f" — {years}")
                    for gid, years in diff["offered"].items()]
            rows += [f"  - ➕ yalnız mənbədə: {x}" for x in diff["onlySource"]]
            rows += [f"  - ⏸ yalnız bizdə (mənbə bu nəsli heç bir ildə göstərmir): {x}" for x in diff["onlyOurs"]]
            rows += [f"  - {gens[gid].get('name')} › {body}: mənbə bu banı bu nəsildə yalnız {years} illərində göstərir"
                     for (gid, body), years in diff["bodyYears"].items()]
            rows += [f"  - ⏸ yalnız bizdə (ban, heç bir ildə): {x}" for x in diff["bodyOnlyOurs"]]
            rows += [f"  - ban: {x}" for x in diff["bodies"]]
            for k in ("offered", "onlySource", "onlyOurs", "bodies"):
                totals[k] += len(diff[k])
            if rows:
                section.append(f"- **{name}**")
                section.extend(rows)
        make_name = shard.get("makeName") or make_id
        lines.append(f"## {make_name} (id {make_id})")
        lines.append("")
        lines.append(f"Model: {totals['models']} yoxlandı ({totals['asked']} indi soruşuldu), {totals['missing']} qalıb · "
                     f"illəri öz aralığından fərqli nəsil: {totals['offered']} · yalnız mənbədə: {totals['onlySource']} · "
                     f"yalnız bizdə: {totals['onlyOurs']} · ban fərqi (il): {totals['bodies']}")
        lines.append("")
        lines.extend(section or ["Fərq yoxdur."])
        lines.append("")
        if args.apply:
            write_shard(path, shard, raw)
    REPORTS.mkdir(parents=True, exist_ok=True)
    report = REPORTS / f"YEAR-STEPS-{stamp}.md"
    report.write_text("\n".join(lines), encoding="utf-8")
    print(f"→ {report}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
