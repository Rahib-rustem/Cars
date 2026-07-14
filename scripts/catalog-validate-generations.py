#!/usr/bin/env python3
"""Validate generation shards vs listing-derived specs — find missing fuel types."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "backend/src/main/resources/data"


def shard_fuel_types(model: dict) -> set[str]:
    fuels: set[str] = set()
    for gen in model.get("generations") or []:
        for cat in gen.get("categories") or []:
            for mod in cat.get("modifications") or []:
                name = mod.get("fuelTypeName")
                if name:
                    fuels.add(name)
    return fuels


def spec_fuel_types(spec: dict) -> set[str]:
    return {
        v.get("turboFuelTypeName")
        for v in spec.get("variants") or []
        if v.get("turboFuelTypeName")
    }


def main() -> None:
    catalog = json.loads((DATA / "vehicle-catalog.json").read_text(encoding="utf-8"))
    specs = json.loads((DATA / "vehicle-model-specs.json").read_text(encoding="utf-8")).get("specs") or {}

    make_names = {m["id"]: m["name"] for m in catalog["makes"]}
    issues: list[tuple[str, str, str, set[str], set[str]]] = []
    single_fuel_models = 0
    total_models = 0

    for make in catalog["makes"]:
        shard_path = DATA / f"vehicle-generations/{make['id']}.json"
        if not shard_path.exists():
            continue
        shard = json.loads(shard_path.read_text(encoding="utf-8"))
        for model in shard.get("models") or []:
            total_models += 1
            shard_fuels = shard_fuel_types(model)
            if len(shard_fuels) <= 1:
                single_fuel_models += 1

            key = f"{make['id']}:{model['modelId']}"
            spec = specs.get(key)
            if not spec:
                continue
            spec_fuels = spec_fuel_types(spec)
            missing = spec_fuels - shard_fuels
            if missing:
                issues.append((
                    make_names.get(make["id"], make["id"]),
                    model.get("modelName") or model["modelId"],
                    key,
                    shard_fuels,
                    missing,
                ))

    print("Generation Catalog Validation")
    print("=" * 40)
    print(f"Models in shards:              {total_models}")
    print(f"Models with only 1 fuel type:  {single_fuel_models}")
    print(f"Models missing spec fuels:     {len(issues)}")
    print()

    for make_name, model_name, key, shard_fuels, missing in sorted(issues, key=lambda x: (x[0], x[1]))[:40]:
        print(f"- {make_name} {model_name} ({key})")
        print(f"    shard fuels: {sorted(shard_fuels) or ['—']}")
        print(f"    missing:     {sorted(missing)}")
    if len(issues) > 40:
        print(f"... and {len(issues) - 40} more")


if __name__ == "__main__":
    main()
