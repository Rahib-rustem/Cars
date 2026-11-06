#!/usr/bin/env python3
"""
FULL catalog verification through the source's ad-posting form — every model, every level:
year → body → generation → fuel → drivetrain → transmission → modification (+ seats).

Why (2026-10-23): the catalog-page checks only ever compared generations / years / body types.
Modifications were discovered per fuel × transmission with one sample each, so drivetrain
(Ön/Tam/Arxa) and engine variants sharing those were silently missing — Palisade I Restyle 2:
ours 2 mods (front only), source 4 (front + AWD, 7/8 seats); I Restyle: ours 2, source 9.
The posting form walks exactly the chain a seller picks, so it lists every variant.

Per model:
  - crawl the whole tree for EVERY year (fetch-external-posting-catalog.crawl_model_every_year,
    shared throttle/breaker) — each year's own option lists at every step (yearTrees)
  - snapshot → scripts/catalog-verify/snapshots/<make>/<model>.json (partial=additions only:
    form numbers are parsed from labels, so our exact values are never overwritten)
  - compare with our shard: modifications/generations/bodies the source has and we lack →
    state entry "mismatch" (apply-verified-snapshots.py adds them); ours-only → listed for a
    second confirmation, never deleted
  - full-state.json records that the model was FULLY verified, and when

Order: popular makes, then the others — each group by the make's total estimated requests (quickest
make first); inside a make, its quickest models first.
Stops on a block (403/429/503), on a soft block (5 models in a row whose form returns no years
while we have data) and on 3 network failures in a row. A network failure (the Mac's internet
dropped, not the source) waits for the connection to come back and retries the SAME model — its
answers so far are replayed from the cache, so the source is asked only what is still missing.
Before, the model was skipped: on 2026-10-26/27 Range Rover (6709 steps, ~7 h) was dropped twice,
one year before its end, by a short DNS outage.

Usage:
  python3 scripts/verify-catalog-formdata-full.py --limit 20
  python3 scripts/verify-catalog-formdata-full.py --model 1:3605        # one model
  python3 scripts/verify-catalog-formdata-full.py --status
"""

from __future__ import annotations

import argparse
import fcntl
import importlib.util
import json
import subprocess
import urllib.error
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "backend/src/main/resources/data"
SHARDS = DATA / "vehicle-generations"
STATE = ROOT / "scripts/catalog-verify/state.json"
FULL_STATE = ROOT / "scripts/catalog-verify/full-state.json"
SNAPSHOTS = ROOT / "scripts/catalog-verify/snapshots"
LOCK = ROOT / "scripts/catalog-verify/.run.lock"
SOURCE_CACHE = ROOT / "scripts/catalog-verify/source-cache"
SOURCE_CACHE_MAX_AGE_H = 24
SOFT_BLOCK_STREAK = 5
EMPTY_STEP_STREAK = 2  # models in a row whose crawl hit an empty step → treated as a block, run stops
NETWORK_WAIT_MAX_S = 30 * 60  # how long a network failure waits for the connection before giving up
NETWORK_POLL_S = 30


def wait_for_network(url: str) -> bool:
    """True once the source's host resolves again (DNS only — no request to the source)."""
    import socket
    import time

    host = urllib.parse.urlsplit(url).hostname or ""
    deadline = time.monotonic() + NETWORK_WAIT_MAX_S
    while True:
        try:
            socket.getaddrinfo(host, 443)
            return True
        except OSError:
            if time.monotonic() >= deadline:
                return False
            time.sleep(NETWORK_POLL_S)


_OPTION_KEYS = ("generation_years", "category_id", "generation_id", "fuel_type_id", "gear_id",
                "transmission_id", "modification", "seats_count")


class SourceReplayCache:
    """The source's answers for ONE model, kept until that model is recorded (2026-10-25).

    A big model is 1000+ requests (2–3 h at the allowed pace); a run stopped by a network drop,
    a block or a sleeping Mac used to start that model over and ask the source everything again.
    Now every non-empty answer is appended here as it arrives; the next run replays them without
    asking the source (no request, no wait) and continues where it stopped. The file is deleted
    once the model is recorded, so a later re-check always asks the source afresh; answers older
    than SOURCE_CACHE_MAX_AGE_H are never replayed. Empty answers are not kept — the crawl asks an
    empty step again on purpose (EMPTY_STEP_RETRY_WAIT_S) and must reach the source for that.
    """

    def __init__(self, path: Path, max_age_h: float = SOURCE_CACHE_MAX_AGE_H):
        self.path = path
        self.answers: dict[str, Any] = {}
        if path.exists():
            cutoff = datetime.now(timezone.utc).timestamp() - max_age_h * 3600
            for line in path.read_text(encoding="utf-8").splitlines():
                try:
                    row = json.loads(line)
                    if datetime.fromisoformat(row["at"]).timestamp() >= cutoff:
                        self.answers[row["key"]] = row["body"]
                except (ValueError, KeyError, TypeError):
                    continue  # a line cut by a crash mid-write is simply not replayed

    @staticmethod
    def key(q: dict[str, Any], kw: dict[str, Any]) -> str:
        return json.dumps({"q": q, "kw": kw}, sort_keys=True, default=str)

    def get(self, q: dict[str, Any], kw: dict[str, Any]) -> Any:
        return self.answers.get(self.key(q, kw))

    def put(self, q: dict[str, Any], kw: dict[str, Any], body: Any) -> None:
        if not isinstance(body, dict) or not any(body.get(k) for k in _OPTION_KEYS):
            return
        k = self.key(q, kw)
        self.answers[k] = body
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self.path.open("a", encoding="utf-8") as f:
            f.write(json.dumps({"key": k, "at": datetime.now(timezone.utc).isoformat(), "body": body},
                               ensure_ascii=False) + "\n")

    def discard(self) -> None:
        self.answers.clear()
        self.path.unlink(missing_ok=True)


def replaying(real_fetch, cache: SourceReplayCache, counts: dict[str, int]):
    """fetch_form_data that answers from the cache first; a real answer is kept for the next run."""
    def fetch(q, **kw):
        hit = cache.get(q, kw)
        if hit is not None:
            counts["replayed"] += 1
            return hit
        resp = real_fetch(q, **kw)
        counts["sent"] += 1
        cache.put(q, kw, resp)
        return resp
    return fetch


def load_module(name: str, file: str):
    spec = importlib.util.spec_from_file_location(name, ROOT / "scripts" / file)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def listing_model_keys(catalog: dict[str, Any]) -> list[str]:
    """make:model keys of models that have listings in the local DB (best effort; [] without DB)."""
    try:
        out = subprocess.run(["docker", "exec", "cars-postgres", "psql", "-U", "postgres", "-d", "carsdb", "-At",
                              "-c", "select make, model, count(*) from cars group by 1,2 order by 3 desc"],
                             capture_output=True, text=True, timeout=30).stdout
    except Exception:  # noqa: BLE001 — ordering hint only
        return []
    by_name: dict[tuple[str, str], str] = {}
    for mk in catalog["makes"]:
        for m in (mk.get("models") or []) + [x for g in mk.get("modelGroups") or [] for x in g.get("models") or []]:
            by_name.setdefault((mk["name"].lower(), m["name"].lower()), f"{mk['id']}:{m['id']}")
    keys = []
    for line in out.splitlines():
        parts = line.split("|")
        if len(parts) == 3 and (parts[0].lower(), parts[1].lower()) in by_name:
            keys.append(by_name[(parts[0].lower(), parts[1].lower())])
    return keys


def model_cost(model: dict[str, Any] | None) -> tuple[int, int]:
    """(years, estimated source requests) of one model, from our shard — the every-year crawl walks
    each generation's sub-tree once per year it is offered. Unknown models cost (0, 1)."""
    years: set[int] = set()
    requests = 1
    for g in (model or {}).get("generations") or []:
        yf, yt = g.get("yearFrom"), g.get("yearTo")
        span = set(range(yf, (yt or yf) + 1)) if yf and (yt or yf) >= yf else set()
        years |= span
        for c in g.get("categories") or []:
            ms = c.get("modifications") or []
            sub = (2 + len({m.get("fuelTypeId") for m in ms}) + len({(m.get("fuelTypeId"), m.get("gearId")) for m in ms})
                   + len({(m.get("fuelTypeId"), m.get("gearId"), m.get("transmissionId")) for m in ms}) + len(ms))
            requests += max(1, len(span)) * sub
    return len(years), requests + len(years)


def priority(catalog: dict[str, Any]) -> list[tuple[str, str, str, str]]:
    """2026-10-24 (user): makes that can be finished soonest go first — first the popular makes, then
    the others, each group ordered by the make's estimated total requests (all its models); inside a
    make, its quickest models first. So whole makes get completed early, one after another."""
    names: dict[str, tuple[str, str, str, str]] = {}
    for mk in catalog["makes"]:
        for m in (mk.get("models") or []) + [x for g in mk.get("modelGroups") or [] for x in g.get("models") or []]:
            names.setdefault(f"{mk['id']}:{m['id']}", (mk["id"], m["id"], mk["name"], m["name"]))
    costs: dict[str, tuple[int, int]] = {}
    for make_id in {v[0] for v in names.values()}:
        shard = SHARDS / f"{make_id}.json"
        models = json.loads(shard.read_text(encoding="utf-8")).get("models") or [] if shard.exists() else []
        for m in models:
            costs[f"{make_id}:{m.get('modelId')}"] = model_cost(m)
    cost = {k: costs.get(k, (0, 1)) for k in names}
    make_total: dict[str, int] = {}
    for k, v in names.items():
        make_total[v[0]] = make_total.get(v[0], 0) + cost[k][1]
    popular = {str(x) for x in catalog.get("popularMakeIds") or []}
    return sorted(names.values(), key=lambda v: (v[0] not in popular, make_total[v[0]], v[2],
                                                 cost[f"{v[0]}:{v[1]}"][1], v[3]))


def mod_index(model: dict[str, Any] | None) -> dict[str, dict[str, Any]]:
    out = {}
    for g in (model or {}).get("generations") or []:
        for c in g.get("categories") or []:
            for m in c.get("modifications") or []:
                if m.get("id"):
                    out[str(m["id"])] = {**m, "_gen": g.get("name"), "_years": g.get("yearsLabel"), "_body": c.get("name")}
    return out


def label(m: dict[str, Any]) -> str:
    cc = m.get("engineVolumeCc") or (round(float(m["engineCapacityLiters"]) * 1000) if m.get("engineCapacityLiters") else None)
    return (f"{m.get('_gen')} ({m.get('_years')}) / {m.get('_body')} / {m.get('fuelTypeName')} / {m.get('gearName')} / "
            f"{m.get('transmissionName')} / {cc}cc / {m.get('powerHp')}hp" + (f" / {m.get('seats')} yer" if m.get("seats") else ""))


# ── site comparison: what OUR create-listing form offers, step by step ──────────────────────
# Every step a seller goes through is compared, both directions (source-only AND ours-only), by id
# AND by the text the seller reads:
#   A. makes · models of each make (one source request: /api/v2/properties?property=make)
#   B. per model: 1 years · 2 bodies of every year · 3 generations of every (year, body) incl.
#      years label and photo · 4 fuels · 5 drivetrains · 6 transmissions — for EVERY year, not
#      only the first one of a generation · 7 modifications (id, source label, exact cc, hp) ·
#      8 seat counts the source offers per modification vs ours (auto-filled + offered) ·
#      9 doors: the count in the body name vs each modification's doors field
import urllib.parse
import urllib.request

ProfileFn = Any  # (api, make_id, model_id, **params) -> profile dict


def norm(x: Any) -> str:
    return " ".join(str(x if x is not None else "").replace("–", "-").split()).lower()


class SiteModelMissing(Exception):
    pass


def site_profile(api: str, make_id: str, model_id: str, **params) -> dict[str, Any]:
    qs = urllib.parse.urlencode({k: v for k, v in params.items() if v not in (None, "")})
    url = f"{api}/api/vehicle/makes/{make_id}/models/{urllib.parse.quote(model_id)}/profile" + (f"?{qs}" if qs else "")
    try:
        with urllib.request.urlopen(url, timeout=20) as r:
            return json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        if exc.code == 404:
            raise SiteModelMissing(f"{make_id}:{model_id}") from exc
        raise


def site_json(api: str, path: str) -> Any:
    with urllib.request.urlopen(f"{api}{path}", timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def options(items: list[dict[str, Any]] | None) -> dict[str, str]:
    return {str(o.get("id")): o.get("name") or "" for o in items or []}


def diff_options(path: str, what: str, src: dict[str, str], site: dict[str, str]) -> list[str]:
    """id set both directions + the displayed name of every common id."""
    out = []
    only_src = sorted(src[i] or i for i in src.keys() - site.keys())
    only_site = sorted(site[i] or i for i in site.keys() - src.keys())
    if only_src or only_site:
        out.append(f"{path} → {what}: mənbədə əlavə {only_src or '—'} · saytda əlavə {only_site or '—'} "
                   f"(mənbə {sorted(src.values())} · sayt {sorted(site.values())})")
    for i in sorted(src.keys() & site.keys()):
        if norm(src[i]) != norm(site[i]):
            out.append(f"{path} → {what} adı (id {i}): mənbə «{src[i]}» · sayt «{site[i]}»")
    return out


def compare_with_site(api: str, make_id: str, model_id: str, src: dict[str, Any],
                      profile: ProfileFn = None) -> list[str]:
    """src: crawl_model_every_year's result — yearTrees holds, for every year, exactly the options the
    source's form offered at each step. Each year is walked on OUR form with the same picks."""
    profile = profile or site_profile
    diffs: list[str] = []
    trees: dict[str, Any] = src.get("yearTrees") or {}
    mods_by_id = {str(m["id"]): m for g in src.get("generations") or [] for c in g.get("categories") or []
                  for m in c.get("modifications") or []}
    try:
        top = profile(api, make_id, model_id)
    except SiteModelMissing:
        return ["model saytda yoxdur (formada seçilə bilmir)"]
    src_years = sorted(int(y) for y in trees)
    site_years = sorted(int(y) for y in top.get("years") or [])
    if site_years != src_years:
        diffs.append(f"illər: mənbədə əlavə {sorted(set(src_years) - set(site_years)) or '—'} · "
                     f"saytda əlavə {sorted(set(site_years) - set(src_years)) or '—'}")
    for y in src_years:
        if y not in site_years:
            continue
        ytree = trees[str(y)]
        prof = profile(api, make_id, model_id, year=y)
        src_c = {cid: c["name"] for cid, c in ytree.items()}
        site_c = options(prof.get("categories"))
        diffs += diff_options(str(y), "ban", src_c, site_c)
        for cid in sorted(src_c.keys() & site_c.keys()):
            p = profile(api, make_id, model_id, year=y, categoryId=cid)
            path = f"{y} › {src_c[cid]}"
            src_gens = ytree[cid]["gens"]
            site_gens = p.get("generations") or []
            s_keys = {(norm(g["name"]), norm(g.get("yearsLabel"))): (gid, g) for gid, g in src_gens.items()}
            o_keys = {(norm(g["name"]), norm(g.get("yearsLabel"))): g for g in site_gens}
            only_s = sorted(f"{g['name']} ({g.get('yearsLabel')})" for k, (_i, g) in s_keys.items() if k not in o_keys)
            only_o = sorted(f"{g['name']} ({g.get('yearsLabel')})" for k, g in o_keys.items() if k not in s_keys)
            if only_s or only_o:
                diffs.append(f"{path} → nəsil (ad + illər): mənbədə əlavə {only_s or '—'} · saytda əlavə {only_o or '—'}")
            for sg, og in pair_generations(src_gens, site_gens):
                gpath = f"{path} › {sg['name']} ({sg.get('yearsLabel')})"
                if sg.get("photo") and not (og.get("photoUrl") or og.get("thumbnailUrl")):
                    diffs.append(f"{gpath} → nəsil şəkli: mənbədə var · saytda yox")
                diffs += compare_subtree(api, make_id, model_id, profile, gpath,
                                         dict(year=y, categoryId=cid, generationId=og["id"]), sg, mods_by_id, y,
                                         doors_from_body_name(src_c[cid]))
    return diffs


def pair_generations(src_gens: dict[str, Any], site_gens: list[dict[str, Any]]) -> list[tuple[dict[str, Any], dict[str, Any]]]:
    """Which source generation is which site generation, so the subtree (fuel → …) is still compared.

    Exact (name, yearsLabel) first — the seller-visible pair. Leftovers then match by generation id
    (shared catalog ids), then by a name that is unique on both leftover sides. A years-label drift
    such as «2025 – 2026» vs «2025 – i.z.» used to leave both as extras and skip fuel entirely.
    Unpaired extras stay extras: there is no site generationId to query, and inventing a pair would
    compare the wrong trees.
    """
    s_by_label = {(norm(g["name"]), norm(g.get("yearsLabel"))): (gid, g) for gid, g in src_gens.items()}
    o_by_label = {(norm(g["name"]), norm(g.get("yearsLabel"))): g for g in site_gens}
    paired_s: set[str] = set()
    paired_o: set[str] = set()
    pairs: list[tuple[dict[str, Any], dict[str, Any]]] = []

    def take(gid: str, sg: dict[str, Any], og: dict[str, Any]) -> None:
        oid = str(og["id"])
        if gid in paired_s or oid in paired_o:
            return
        paired_s.add(gid)
        paired_o.add(oid)
        pairs.append((sg, og))

    for k in sorted(s_by_label.keys() & o_by_label.keys()):
        gid, sg = s_by_label[k]
        take(gid, sg, o_by_label[k])

    o_left_by_id = {str(g["id"]): g for g in site_gens if str(g["id"]) not in paired_o}
    for gid, sg in src_gens.items():
        if gid in paired_s:
            continue
        og = o_left_by_id.get(str(gid))
        if og is not None:
            take(gid, sg, og)

    s_by_name: dict[str, list[tuple[str, dict[str, Any]]]] = defaultdict(list)
    o_by_name: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for gid, sg in src_gens.items():
        if gid not in paired_s:
            s_by_name[norm(sg["name"])].append((gid, sg))
    for og in site_gens:
        if str(og["id"]) not in paired_o:
            o_by_name[norm(og["name"])].append(og)
    for name in sorted(s_by_name.keys() & o_by_name.keys()):
        if len(s_by_name[name]) == 1 and len(o_by_name[name]) == 1:
            gid, sg = s_by_name[name][0]
            take(gid, sg, o_by_name[name][0])
    return pairs


def doors_from_body_name(name: str) -> int | None:
    import re
    m = re.search(r"(\d+)\s*qap[ıi]", name or "", re.IGNORECASE)
    return int(m.group(1)) if m else None


def compare_subtree(api, make_id, model_id, profile, path, base, gtree, mods_by_id, year, body_doors) -> list[str]:
    """One (year, body, generation): the source's own option lists at every step vs our form's."""
    diffs: list[str] = []
    p1 = profile(api, make_id, model_id, **base)
    src_f = {fid: f["name"] for fid, f in gtree["fuels"].items()}
    site_f = options(p1.get("fuelTypes"))
    diffs += diff_options(path, "yanacaq", src_f, site_f)
    for fid in sorted(src_f.keys() & site_f.keys()):
        ftree = gtree["fuels"][fid]
        fpath = f"{path} › {src_f[fid]}"
        p2 = profile(api, make_id, model_id, **base, fuelTypeId=fid)
        src_g = {gid: g["name"] for gid, g in ftree["gears"].items()}
        site_g = options(p2.get("gears"))
        diffs += diff_options(fpath, "ötürücü", src_g, site_g)
        for gid in sorted(src_g.keys() & site_g.keys()):
            geartree = ftree["gears"][gid]
            gpath = f"{fpath} › {src_g[gid]}"
            p3 = profile(api, make_id, model_id, **base, fuelTypeId=fid, gearId=gid)
            src_t = {tid: t["name"] for tid, t in geartree["trans"].items()}
            site_t = options(p3.get("transmissions"))
            diffs += diff_options(gpath, "qutu", src_t, site_t)
            for tid in sorted(src_t.keys() & site_t.keys()):
                tpath = f"{gpath} › {src_t[tid]}"
                tm = {mid: mods_by_id.get(mid) or {"id": mid} for mid in geartree["trans"][tid]["mods"]}
                p4 = profile(api, make_id, model_id, **base, fuelTypeId=fid, gearId=gid, transmissionId=tid)
                om = {str(m["id"]): m for m in p4.get("modifications") or []}
                diffs += diff_options(tpath, "modifikasiya", {i: m.get("optionName") or "" for i, m in tm.items()},
                                      {i: m.get("optionName") or m.get("label") or "" for i, m in om.items()})
                offered: set[int] = set()
                for i in sorted(tm.keys() & om.keys()):
                    sm, o = tm[i], om[i]
                    mpath = f"{tpath} › {sm.get('optionName')} (id {i})"
                    s_cc = sm.get("engineVolumeCc")
                    o_cc = o.get("engineVolumeCc") or (round(float(o["engineCapacityLiters"]) * 1000)
                                                        if o.get("engineCapacityLiters") else None)
                    # the source's form states volume in litres with one decimal ("3.5 l"); ours keeps the
                    # exact cc (3470) — compare at the precision the source shows
                    if (round(s_cc / 100) if s_cc else None) != (round(o_cc / 100) if o_cc else None):
                        diffs.append(f"{mpath} → mühərrik həcmi: mənbə {s_cc / 1000 if s_cc else '—'} l · "
                                     f"sayt {o_cc} sm³ ({round(o_cc / 100) / 10 if o_cc else '—'} l)")
                    if (sm.get("powerHp") or None) != (o.get("powerHp") or None):
                        diffs.append(f"{mpath} → at gücü: mənbə {sm.get('powerHp')} · sayt {o.get('powerHp')}")
                    s_seats = sorted((sm.get("seatsByYear") or {}).get(str(year))
                                     or sm.get("seatsOptions") or ([sm["seats"]] if sm.get("seats") else []))
                    o_seats = sorted(o.get("seatsOptions") or ([o["seats"]] if o.get("seats") else []))
                    offered |= set(s_seats)
                    if s_seats != o_seats:
                        diffs.append(f"{mpath} → yer sayı: mənbə {s_seats or '—'} · sayt {o_seats or '—'}")
                    elif s_seats and o.get("seats") != s_seats[0]:
                        # the stored default (what a listing gets when nothing is picked) must be one of them
                        diffs.append(f"{mpath} → yer sayı (əsas dəyər): mənbə {s_seats} · sayt seats={o.get('seats')}")
                    if body_doors is not None and o.get("doors") != body_doors:
                        diffs.append(f"{mpath} → qapı sayı: mənbə (ban adı) {body_doors} · sayt {o.get('doors') or '—'}")
                o_offer = sorted(int(x) for x in p4.get("seats") or [])
                if sorted(offered) != o_offer and tm.keys() == om.keys():
                    diffs.append(f"{tpath} → təklif olunan yer sayları: mənbə {sorted(offered) or '—'} · sayt {o_offer or '—'}")
    return diffs


def compare_lists(api: str, props: dict[str, Any]) -> tuple[list[str], dict[str, tuple[str, str, str, str]]]:
    """Makes and every make's models: the source's car makes/models (kind "cars") vs our form's
    make picker (/makes/grouped) and model picker incl. series groups (/makes/{id}/model-groups). Returns the diffs
    and the source car models we lack (to crawl them too, for the later fix)."""
    diffs: list[str] = []
    grouped = site_json(api, "/api/vehicle/makes/grouped")
    ours = {str(m["id"]): m["name"] for m in (grouped.get("popular") or []) + (grouped.get("other") or [])}
    src_all = {str(mk["id"]): mk for mk in props.get("makes") or []}

    def src_models(mk: dict[str, Any]) -> dict[str, dict[str, Any]]:
        return {str(m["id"]): m for g in mk.get("models") or [] for m in g.get("models") or []}

    src_car_makes = {i: mk for i, mk in src_all.items() if any(m.get("kind") == "cars" for m in src_models(mk).values())}
    missing_models: dict[str, tuple[str, str, str, str]] = {}
    for i in sorted(src_car_makes.keys() - ours.keys(), key=lambda k: src_car_makes[k]["name"]):
        diffs.append(f"marka: mənbədə var, saytda yox — {src_car_makes[i]['name']} (id {i})")
    for i in sorted(ours.keys() - src_car_makes.keys(), key=lambda k: ours[k]):
        kind = "mənbədə yoxdur" if i not in src_all else "mənbədə minik modeli yoxdur"
        diffs.append(f"marka: saytda var, {kind} — {ours[i]} (id {i})")
    for i in sorted(ours.keys() & src_all.keys(), key=lambda k: ours[k]):
        mk = src_all[i]
        if norm(mk["name"]) != norm(ours[i]):
            diffs.append(f"marka adı (id {i}): mənbə «{mk['name']}» · sayt «{ours[i]}»")
        sm = src_models(mk)
        s_cars = {mid: m for mid, m in sm.items() if m.get("kind") == "cars"}
        # the form's model step: top-level models plus every series group's models (A6 → A6, A6 allroad, …)
        o_groups = {}
        o_models = {}
        for g in site_json(api, f"/api/vehicle/makes/{i}/model-groups") or []:
            for m in g.get("models") or []:
                o_models[str(m["id"])] = m["name"]
                o_groups[str(m["id"])] = g.get("name") or ""
        s_groups = {str(m["id"]): (g.get("group") or {}).get("name") or ""
                    for g in mk.get("models") or [] for m in g.get("models") or []}
        for mid in sorted(s_cars.keys() - o_models.keys(), key=lambda k: s_cars[k]["name"]):
            diffs.append(f"{ours[i]} → model: mənbədə var, saytda yox — {s_cars[mid]['name']} (id {mid})")
            missing_models[f"{i}:{mid}"] = (i, mid, mk["name"], s_cars[mid]["name"])
        for mid in sorted(o_models.keys() - s_cars.keys(), key=lambda k: o_models[k]):
            why = f"mənbədə «{sm[mid].get('kind')}» növündədir, minik deyil" if mid in sm else "mənbədə yoxdur"
            diffs.append(f"{ours[i]} → model: saytda var, {why} — {o_models[mid]} (id {mid})")
        for mid in sorted(s_cars.keys() & o_models.keys()):
            if norm(s_cars[mid]["name"]) != norm(o_models[mid]):
                diffs.append(f"{ours[i]} → model adı (id {mid}): mənbə «{s_cars[mid]['name']}» · sayt «{o_models[mid]}»")
            if norm(s_groups.get(mid)) != norm(o_groups.get(mid)):
                diffs.append(f"{ours[i]} → {o_models[mid]} (id {mid}) qrupu: mənbə «{s_groups.get(mid) or '—'}» · "
                             f"sayt «{o_groups.get(mid) or '—'}»")
    return diffs, missing_models


def with_source_probe(src: dict[str, Any], site_diffs: list[str]) -> list[str]:
    """A modification id the source lists under two different paths is never merged silently."""
    return [f"mənbədə ziddiyyət: {d}" for d in src.get("sourceConflicts") or []] + site_diffs


LISTS_STATE = ROOT / "scripts/catalog-verify/lists-state.json"


def fetch_source_props(posting, throttle) -> dict[str, Any]:
    """The source's make list with every make's models (1 request, through the shared throttle)."""
    origin = "{0.scheme}://{0.netloc}".format(urllib.parse.urlsplit(posting.BASE_URL))
    req = urllib.request.Request(f"{origin}/api/v2/properties?property=make", headers=posting.REQUEST_HEADERS)
    throttle.wait_for_source_slot()
    try:
        with urllib.request.urlopen(req, timeout=throttle.REQUEST_IDLE_TIMEOUT_S) as resp:
            body = throttle.read_with_deadline(resp, throttle.REQUEST_TOTAL_DEADLINE_S)
    except urllib.error.HTTPError as exc:
        if exc.code in throttle.BLOCK_STATUSES:
            throttle.report_source_block(exc.code)
        raise
    throttle.report_source_ok()
    return json.loads(body.decode("utf-8"))


def model_verdict(e: dict[str, Any]) -> bool:
    return (e.get("status") == "ok" and e.get("v") == CHECK_VERSION)


# 2: every step incl. names, seats options, doors, lists. 3: the source is walked for EVERY year too
# (crawl_model_every_year) — nothing assumed about a generation's sub-tree being year-independent.
# Generation pairing (id / unique name after a years-label drift) is a compare-only change: already
# crawled models can be re-diffed with --site-only against saved snapshots, no source recrawl.
# 4 (2026-11-03): every crawl up to v3 sent the year as an open range (fetch-external-posting-catalog
# year_range) — each year also carried every later year's bodies/generations/options. v3 results are
# not evidence of anything; every model is walked again.
CHECK_VERSION = 4


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--limit", type=int, default=30, help="models per run")
    ap.add_argument("--model", action="append", dest="models", help="make:model (repeatable)")
    ap.add_argument("--recheck-after-days", type=int, default=30)
    ap.add_argument("--status", action="store_true")
    ap.add_argument("--scope", choices=("popular", "all"), default="all",
                    help="popular = the 12 popular makes + every model with live listings (2026-10-24: first stage)")
    ap.add_argument("--site-only", action="store_true",
                    help="no source requests: re-walk OUR form against the saved snapshots (after an apply)")
    ap.add_argument("--api-base", default="http://localhost:8080", help="our site's API (the form being compared)")
    args = ap.parse_args()

    catalog = json.loads((DATA / "vehicle-catalog.json").read_text(encoding="utf-8"))
    full = json.loads(FULL_STATE.read_text()) if FULL_STATE.exists() else {}
    lists = json.loads(LISTS_STATE.read_text()) if LISTS_STATE.exists() else {}
    order = priority(catalog)
    known = {f"{a}:{b}" for a, b, _, _ in order}
    order += [tuple(v) for k, v in sorted((lists.get("missingModels") or {}).items()) if k not in known]
    if args.scope == "popular":
        popular = {str(x) for x in catalog.get("popularMakeIds") or []}
        listed = set(listing_model_keys(catalog))
        order = [p for p in order if p[0] in popular or f"{p[0]}:{p[1]}" in listed]

    if args.status:
        # only a run of the current, complete check counts — older entries are re-checked, never counted
        done = [k for k in full if full[k].get("v") == CHECK_VERSION and full[k].get("status") in ("ok", "mismatch")]
        ok = [k for k in done if model_verdict(full[k]) and not full[k].get("noCatalog")]
        no_cat = [k for k in done if model_verdict(full[k]) and full[k].get("noCatalog")]
        print(f"Models identical to the source at every step: {len(ok)} / {len(order)}"
              f"  (+ {len(no_cat)} catalog-less on both sides — manual entry, not counted)")
        print(f"  checked {len(done)} · differ {len(done) - len(ok) - len(no_cat)} "
              f"({sum(full[k].get('siteDiffCount', 0) for k in done)} differing steps) · not yet checked {len(order) - len(done)}")
        if lists:
            print(f"Make & model lists ({lists.get('checkedAt')}): {len(lists.get('diffs') or [])} differences "
                  f"({len(lists.get('missingModels') or {})} source car models missing on the site)")
        else:
            print("Make & model lists: not yet checked")
        return 0

    if args.site_only:
        wanted = set(args.models or [])
        for key, e in sorted(full.items()):
            make_id, model_id = key.split(":", 1)
            snap_path = SNAPSHOTS / make_id / f"{model_id}.json"
            if (wanted and key not in wanted) or not snap_path.exists() or e.get("v") != CHECK_VERSION:
                continue
            snap = json.loads(snap_path.read_text(encoding="utf-8"))
            try:
                site_diffs = compare_with_site(args.api_base, make_id, model_id, snap["model"])
            except Exception as exc:  # noqa: BLE001
                site_diffs = [f"saytın API-si cavab vermədi: {exc!r}"]
            site_diffs = with_source_probe(snap["model"], site_diffs)
            e.update(status="mismatch" if site_diffs else "ok", siteCheckedAt=now(),
                     siteDiffCount=len(site_diffs), siteDiffs=site_diffs)
            print(f"- {key}: {e['status']} · differing steps {len(site_diffs)}", flush=True)
            for d in site_diffs[:20]:
                print(f"    ✗ {d}", flush=True)
        FULL_STATE.write_text(json.dumps(full, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        return 0

    lock = open(LOCK, "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        print("Another checker run holds the lock — exiting.")
        return 0

    posting = load_module("posting", "fetch-external-posting-catalog.py")
    throttle = posting._shared_throttle()
    if throttle.source_blocked_now():
        print("Source cool-down / daily budget — not sending anything.")
        return 0

    # A. make & model lists — once a day (1 request)
    if not lists or (datetime.now(timezone.utc) - datetime.fromisoformat(lists["checkedAt"])).days >= 1:
        print("- Make & model lists (source: all makes with their models)", flush=True)
        try:
            props = fetch_source_props(posting, throttle)
            list_diffs, missing_models = compare_lists(args.api_base, props)
            lists = {"checkedAt": now(), "v": CHECK_VERSION, "diffs": list_diffs,
                     "missingModels": {k: list(v) for k, v in missing_models.items()}}
            LISTS_STATE.write_text(json.dumps(lists, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            print(f"  {len(list_diffs)} differences · {len(missing_models)} source car models missing on the site", flush=True)
            for d in list_diffs[:40]:
                print(f"    ✗ {d}", flush=True)
            order += [v for k, v in sorted(missing_models.items()) if k not in known and v not in order
                      and (args.scope == "all" or v[0] in {str(x) for x in catalog.get("popularMakeIds") or []})]
        except throttle.SourceBlockedError as exc:
            print(f"STOP: {exc}", flush=True)
            return 0

    def due(key: str) -> bool:
        e = full.get(key)
        if not e or e.get("status") == "error" or e.get("v") != CHECK_VERSION:
            return True
        age = datetime.now(timezone.utc) - datetime.fromisoformat(e["checkedAt"])
        return age.days >= args.recheck_after_days

    wanted = set(args.models or [])
    if wanted:
        todo = [p for p in order if f"{p[0]}:{p[1]}" in wanted]
    else:
        todo = [p for p in order if due(f"{p[0]}:{p[1]}")]
    todo = todo[: args.limit]
    print(f"Full check of {len(todo)} models (posting form, every level)...", flush=True)

    state = json.loads(STATE.read_text(encoding="utf-8"))
    entries = state["entries"]
    shards: dict[str, dict[str, Any]] = {}
    empty_streak = network_failures = empty_step_streak = 0

    i = 0
    while i < len(todo):
        make_id, model_id, make_name, model_name = todo[i]
        i += 1
        key = f"{make_id}:{model_id}"
        print(f"- {make_name} {model_name} ({key})", flush=True)
        if make_id not in shards:
            p = SHARDS / f"{make_id}.json"
            shards[make_id] = json.loads(p.read_text(encoding="utf-8")) if p.exists() else {"models": []}
        ours = next((m for m in shards[make_id].get("models") or [] if str(m.get("modelId")) == model_id), None)
        real_fetch = posting.fetch_form_data
        names: dict[tuple[str, str], str] = {}
        sent = [0]
        cache = SourceReplayCache(SOURCE_CACHE / f"{make_id}-{model_id}.jsonl")
        counts = {"sent": 0, "replayed": 0}
        if cache.answers:
            print(f"  kəsilmiş yoxlama davam edir: {len(cache.answers)} cavab yaddaşdan (mənbəyə sorğu getmir)", flush=True)
        fetch = replaying(real_fetch, cache, counts)

        def recording(q, **kw):
            resp = fetch(q, **kw)
            sent[0] += 1
            # live trace: the path the seller has picked so far → what the source offers next
            for k in ("category_id", "generation_id", "fuel_type_id", "gear_id", "transmission_id"):
                for o in resp.get(k) or []:
                    names[(k, str(o.get("id")))] = o.get("name") or ""
            path = [str(q["generation_years"][0])] if q.get("generation_years") else []
            for k in ("category_id", "generation_id", "fuel_type_id", "gear_id", "transmission_id"):
                if q.get(f"{k}_eq"):
                    path.append(names.get((k, str(q[f"{k}_eq"]))) or str(q[f"{k}_eq"]))
            if kw.get("catalog_item_id"):
                what, opts = "yer sayı", [str(o.get("id")) for o in resp.get("seats_count") or []]
            else:
                picked = {x[:-3] for x in q if x.endswith("_eq")}
                what, opts = next(((label_, [str(o.get("name") if isinstance(o, dict) else o) for o in resp.get(k)])
                                   for k, label_ in (("generation_years", "illər"), ("category_id", "ban"),
                                                     ("generation_id", "nəsil"), ("fuel_type_id", "yanacaq"),
                                                     ("gear_id", "ötürücü"), ("transmission_id", "qutu"),
                                                     ("modification", "modifikasiya"))
                                   if k not in picked and resp.get(k)
                                   and not (k == "generation_years" and q.get("generation_years"))),
                                  ("—", []))
            shown = ", ".join(opts[:12]) + (f" … (+{len(opts) - 12})" if len(opts) > 12 else "")
            print(f"    [{sent[0]:>3}] {' › '.join(path) or 'model'} → {what}: {shown or 'boş'}", flush=True)
            return resp

        posting.fetch_form_data = recording
        try:
            src = posting.crawl_model_every_year(make_id, model_id, make_name, model_name, delay=0)
        except throttle.SourceBlockedError as exc:
            print(f"STOP: {exc}", flush=True)
            break
        except posting.EmptyStepError as exc:
            # incomplete tree: never recorded as ok/mismatch; re-checked on the next run (status error)
            full[key] = {"status": "error", "checkedAt": now(), "error": f"mənbədə boş addım: {exc}"}
            FULL_STATE.write_text(json.dumps(full, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            empty_step_streak += 1
            print(f"  ✗ mənbə addımı iki dəfə boş qaytardı ({exc}) — nəticə yazılmadı (#{empty_step_streak} ardıcıl)", flush=True)
            if empty_step_streak >= EMPTY_STEP_STREAK:
                try:
                    throttle.report_source_block(299)
                except throttle.SourceBlockedError as block:
                    print(f"STOP: ardıcıl {empty_step_streak} modeldə boş addım — gizli blok kimi dayandırıldı: {block}", flush=True)
                break
            continue
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as exc:
            if isinstance(exc, urllib.error.HTTPError):
                full[key] = {"status": "error", "checkedAt": now(), "error": f"HTTP {exc.code}"}
                continue
            network_failures += 1
            print(f"  network failure #{network_failures}: {exc!r} — not recorded", flush=True)
            if network_failures >= 3:
                print("STOP: 3 network failures in a row", flush=True)
                break
            if not wait_for_network(posting.BASE_URL):
                print(f"STOP: no connection for {NETWORK_WAIT_MAX_S // 60} min", flush=True)
                break
            print("  connection back — the same model again (answers so far come from the cache)", flush=True)
            i -= 1  # retry this model instead of skipping it
            continue
        finally:
            posting.fetch_form_data = real_fetch
        network_failures = 0
        empty_step_streak = 0
        if counts["replayed"]:
            print(f"  {counts['replayed']} cavab yaddaşdan, {counts['sent']} yeni sorğu", flush=True)

        gens = src.get("generations") or []
        if not gens:
            if ours and ours.get("generations"):
                empty_streak += 1
                print(f"  form lists nothing while we have data (#{empty_streak} in a row) — not recorded", flush=True)
                if empty_streak >= SOFT_BLOCK_STREAK:
                    try:
                        throttle.report_source_block(299)
                    except throttle.SourceBlockedError as exc:
                        print(f"STOP: soft block — {exc}", flush=True)
                    break
                continue
        else:
            empty_streak = 0

        for g in gens:
            yf, yt = throttle.parse_years_label(g.get("yearsLabel") or "")
            g["yearFrom"], g["yearTo"] = yf, yt
        fetched_at = now()  # one stamp for snapshot + result: the apply step trusts a snapshot not older than the result
        snap = SNAPSHOTS / make_id / f"{model_id}.json"
        snap.parent.mkdir(parents=True, exist_ok=True)
        snap.write_text(json.dumps({"makeId": make_id, "modelId": model_id, "makeName": make_name,
                                    "depth": "formdata-full", "partial": True, "fetchedAt": fetched_at, "model": src},
                                   ensure_ascii=False, indent=2), encoding="utf-8")

        s_mods, o_mods = mod_index(src), mod_index(ours)
        missing = [s_mods[i] for i in s_mods if i not in o_mods]
        # always walk OUR form too — "the source has nothing" only matches a site that offers nothing
        # (no years, no generations); it used to be recorded as identical without looking (BMW 02)
        try:
            site_diffs = compare_with_site(args.api_base, make_id, model_id, src)
        except Exception as exc:  # noqa: BLE001 — our own API failing is a finding, not a pass
            site_diffs = [f"saytın API-si cavab vermədi: {exc!r}"]
        no_catalog = not gens
        site_diffs = with_source_probe(src, site_diffs)
        status = "mismatch" if site_diffs else "ok"
        full[key] = {"status": status, "v": CHECK_VERSION, "checkedAt": fetched_at, "sourceRequests": sent[0],
                     "sourceRequestsSent": counts["sent"], "sourceAnswersReplayed": counts["replayed"],
                     "noCatalog": no_catalog,
                     "sourceMods": len(s_mods), "ourMods": len(o_mods), "missingCount": len(missing),
                     "siteDiffCount": len(site_diffs), "siteDiffs": site_diffs}
        verdict = ("✓ kataloqsuz — mənbədə də, saytda da seçim yoxdur (əl ilə doldurma)" if status == "ok" and no_catalog
                   else "✓ tam uyğun" if status == "ok" else "✗ fərq var")
        print(f"  {verdict} · {sent[0]} mənbə sorğusu · mənbədə {len(s_mods)} "
              f"modifikasiya · bizdə {len(o_mods)} · fərqli addım {len(site_diffs)}", flush=True)
        for d in site_diffs[:30]:
            print(f"    ✗ {d}", flush=True)
        if len(site_diffs) > 30:
            print(f"    … daha {len(site_diffs) - 30} (full-state.json)", flush=True)
        if site_diffs:
            prev = entries.get(key) or {}
            entries[key] = {**prev, "makeName": make_name, "modelName": model_name, "status": "mismatch",
                            "checkedAt": full[key]["checkedAt"], "depth": "formdata-full",
                            "issues": [f"sayt formu: {d}" for d in site_diffs],
                            "openSince": prev.get("openSince") or full[key]["checkedAt"]}
        FULL_STATE.write_text(json.dumps(full, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        STATE.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        cache.discard()  # recorded — the next check of this model asks the source afresh

    FULL_STATE.write_text(json.dumps(full, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
