#!/usr/bin/env python3
"""
Slow-paced generations fetch pipeline:
  1. Mercedes (multi-seed)
  2. Other popular makes (Mercedes skipped if done)
  3. All remaining makes
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FETCH = ROOT / "scripts/fetch-external-autocatalog.py"

SLOW = [
    "--discover-workers", "1",
    "--discover-delay", "0.12",
    "--delay", "0.6",
]


def run(label: str, extra: list[str]) -> int:
    cmd = [sys.executable, str(FETCH), *SLOW, *extra]
    print(f"\n=== {label} ===", flush=True)
    print(" ".join(cmd), flush=True)
    return subprocess.call(cmd, cwd=ROOT)


def main() -> int:
    import json

    checkpoint_path = ROOT / "backend/src/main/resources/data/vehicle-generations/.checkpoint.json"
    completed: set[str] = set()
    if checkpoint_path.exists():
        try:
            completed = set(str(x) for x in json.loads(checkpoint_path.read_text()).get("completedMakeIds") or [])
        except (json.JSONDecodeError, OSError):
            pass

    steps: list[tuple[str, list[str]]] = []
    if "4" not in completed:
        steps.append((
            "Phase 1/3: Mercedes",
            ["--make-id", "4", "--force-refetch", "--multi-seed", "--max-seeds", "120"],
        ))
    else:
        print("Mercedes already in checkpoint — skipping Phase 1", flush=True)

    steps.extend([
        (
            "Phase 2/3: Popular makes (12)",
            ["--popular-only", "--multi-seed", "--max-seeds", "60", "--resume"],
        ),
        (
            "Phase 3/3: Remaining makes",
            ["--resume"],
        ),
    ])

    for label, args in steps:
        code = run(label, args)
        if code != 0:
            print(f"{label} failed (exit {code})", file=sys.stderr)
            return code

    print("\nPipeline complete.", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
