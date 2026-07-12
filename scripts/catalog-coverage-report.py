#!/usr/bin/env python3
"""Print vehicle catalog coverage summary for docs and ops."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "backend/src/main/resources/data"


def main() -> None:
    cat = json.loads((DATA / "vehicle-catalog.json").read_text(encoding="utf-8"))
    cp_path = DATA / "vehicle-generations/.checkpoint.json"
    checkpoint = json.loads(cp_path.read_text(encoding="utf-8")) if cp_path.exists() else {"completedMakeIds": []}
    specs = json.loads((DATA / "vehicle-model-specs.json").read_text(encoding="utf-8"))

    shards = [p for p in (DATA / "vehicle-generations").glob("*.json") if p.name != ".checkpoint.json"]
    all_make_ids = {m["id"] for m in cat["makes"]}
    done_ids = set(checkpoint.get("completedMakeIds", []))
    missing_makes = sorted(all_make_ids - done_ids, key=int)

    models_total = 0
    models_with_gens = 0
    total_gens = 0
    total_mods = 0
    empty_gen_makes: list[str] = []

    by_id = {m["id"]: m["name"] for m in cat["makes"]}
    for make in cat["makes"]:
        shard = DATA / f"vehicle-generations/{make['id']}.json"
        has_any = False
        if shard.exists():
            data = json.loads(shard.read_text(encoding="utf-8"))
            for model in data.get("models", []):
                gs = model.get("generations") or []
                if gs:
                    has_any = True
        if str(make["id"]) in done_ids and not has_any and shard.exists():
            empty_gen_makes.append(make["name"])

    for shard in shards:
        data = json.loads(shard.read_text(encoding="utf-8"))
        for model in data.get("models", []):
            models_total += 1
            gs = model.get("generations") or []
            if gs:
                models_with_gens += 1
                total_gens += len(gs)
                for g in gs:
                    for c in g.get("categories", []):
                        total_mods += len(c.get("modifications", []))

    catalog_models = sum(len(m.get("models", [])) for m in cat["makes"])

    print("Vehicle Catalog Coverage Report")
    print("=" * 40)
    print(f"Catalog fetched at:     {cat.get('fetchedAt', 'n/a')}")
    print(f"Makes (total):          {len(cat['makes'])}")
    print(f"Popular makes:          {len(cat.get('popularMakeIds', []))}")
    print(f"Models (catalog):       {catalog_models}")
    print(f"Gears / markets / extras: {len(cat.get('gears', []))} / {len(cat.get('markets', []))} / {len(cat.get('extras', []))}")
    print()
    print(f"Generation shards:      {len(shards)}")
    print(f"Checkpoint completed:   {len(done_ids)}")
    print(f"Makes not checkpointed: {len(missing_makes)}")
    if missing_makes:
        print("  IDs:", ", ".join(missing_makes))
    print(f"Makes with empty tree:  {len(empty_gen_makes)}")
    if empty_gen_makes:
        print("  ", ", ".join(empty_gen_makes))
    print(f"Models w/ generations:  {models_with_gens}")
    print(f"Models w/o generations: {catalog_models - models_with_gens}")
    print(f"Total generations:      {total_gens}")
    print(f"Total modifications:    {total_mods}")
    print()
    print(f"Legacy specs (fallback): {specs.get('specCount', 0)}")
    print(f"Specs fetched at:        {specs.get('fetchedAt', 'n/a')}")


if __name__ == "__main__":
    main()
