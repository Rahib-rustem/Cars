#!/usr/bin/env python3
"""
Safe wrapper around fetch-external-autocatalog.py --force-refetch.

Discovery (the seed-based model enumeration fetch-external-autocatalog.py runs) is
best-effort, not guaranteed exhaustive — a force-refetch can genuinely find NEW models
a previous run missed, but can just as easily FAIL to resurface a model a previous run
DID find (if that model's seed path isn't reachable this time). Since --force-refetch
replaces the shard wholesale, that's silent regression: coverage looking better overall
while specific previously-known models quietly disappear.

This wrapper fetches one make at a time, then merges the fresh shard with the
git-committed (HEAD) version of the same shard: any model HEAD had that the fresh
fetch didn't find gets restored. Net effect: this can only ever gain coverage, never
lose it — the committed version is the floor, this run's discovery is the ceiling.

Self-healing stall detection: the underlying fetch occasionally tarpits against
the source's Cloudflare edge — one ESTABLISHED-but-idle connection, 0% CPU, no error,
progress counter frozen. Confirmed across several makes regardless of catalog size
(Isuzu/54 targets, Chrysler/94, MG/56 all hit it), not just huge catalogs. Rather
than relying on a human noticing (which has a real gap — a long interactive session
elsewhere can delay checking in by hours), each make's fetch is watched for new
output; no new line for STALL_TIMEOUT_SECONDS kills it and retries the same make,
up to MAX_ATTEMPTS times, before moving on and logging it as failed.

Usage:
  python3 scripts/catalog-safe-refetch.py 578 858 869 ...
"""
from __future__ import annotations

import json
import subprocess
import sys
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GEN_DIR = ROOT / "backend/src/main/resources/data/vehicle-generations"
FETCH_SCRIPT = ROOT / "scripts/fetch-external-autocatalog.py"

# Normal progress cadence observed in practice is a new line every ~2-3 minutes
# (one discovery target at a time, ~57 requests each at the configured delay) —
# 10 minutes of total silence is comfortably past that, so this never fires on
# merely-slow-but-working progress.
STALL_TIMEOUT_SECONDS = 600
MAX_ATTEMPTS = 3


def git_show_head(rel_path: Path) -> dict | None:
    result = subprocess.run(
        ["git", "show", f"HEAD:{rel_path}"],
        cwd=ROOT, capture_output=True, text=True,
    )
    if result.returncode != 0:
        return None
    try:
        return json.loads(result.stdout)
    except json.JSONDecodeError:
        return None


def _run_watched(cmd: list[str]) -> tuple[int, bool]:
    """Runs cmd, streaming its output live (so an outer `> logfile` redirect
    still captures everything), and kills it if no new output line appears
    for STALL_TIMEOUT_SECONDS. Returns (returncode, stalled)."""
    proc = subprocess.Popen(
        cmd, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, bufsize=1,
    )
    last_output = time.monotonic()
    lock = threading.Lock()

    def reader() -> None:
        nonlocal last_output
        assert proc.stdout is not None
        for line in proc.stdout:
            print(line, end="", flush=True)
            with lock:
                last_output = time.monotonic()

    reader_thread = threading.Thread(target=reader, daemon=True)
    reader_thread.start()

    while True:
        if proc.poll() is not None:
            reader_thread.join(timeout=5)
            return proc.returncode, False
        with lock:
            idle_for = time.monotonic() - last_output
        if idle_for > STALL_TIMEOUT_SECONDS:
            proc.kill()
            proc.wait()
            reader_thread.join(timeout=5)
            return proc.returncode, True
        time.sleep(5)


def fetch_one(make_id: str, max_seeds: int | None = None) -> int:
    cmd = [
        sys.executable, str(FETCH_SCRIPT),
        "--make-id", make_id, "--force-refetch",
        "--delay", "0.5", "--discover-delay", "0.12", "--discover-workers", "1",
    ]
    if max_seeds is not None:
        # --make-id alone already forces multi-seed discovery on (see
        # fetch-external-autocatalog.py's use_multi_seed) — capping the seed
        # count is how a huge-catalog make (Mercedes: 288 discovery targets
        # under the default 80-seed cap, which hung for 2.5+ hours) gets a
        # genuinely lighter, single-seed-sized run instead.
        cmd += ["--max-seeds", str(max_seeds)]

    for attempt in range(1, MAX_ATTEMPTS + 1):
        code, stalled = _run_watched(cmd)
        if not stalled:
            return code
        print(
            f"  [{make_id}] no output for {STALL_TIMEOUT_SECONDS}s (attempt "
            f"{attempt}/{MAX_ATTEMPTS}) — killed as a known tarpit hang, retrying",
            flush=True,
        )
    print(f"  [{make_id}] stalled {MAX_ATTEMPTS} times in a row — giving up on this make for now", flush=True)
    return 1


def merge_back(make_id: str) -> None:
    path = GEN_DIR / f"{make_id}.json"
    rel = path.relative_to(ROOT)
    old = git_show_head(rel)
    if old is None:
        print(f"  [{make_id}] no committed HEAD version to compare against — nothing to merge")
        return
    if not path.exists():
        print(f"  [{make_id}] WARNING: fetch produced no shard file at all")
        return

    new = json.loads(path.read_text(encoding="utf-8"))
    old_models = {m["modelId"]: m for m in (old.get("models") or [])}
    new_models = {m["modelId"]: m for m in (new.get("models") or [])}

    restored = []
    for mid, m in old_models.items():
        if mid not in new_models:
            new_models[mid] = m
            restored.append(m.get("modelName", mid))

    if restored:
        new["models"] = list(new_models.values())
        new["modelCount"] = len(new_models)
        path.write_text(json.dumps(new, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        sample = ", ".join(restored[:10])
        more = f" (+{len(restored) - 10})" if len(restored) > 10 else ""
        print(f"  [{make_id}] restored {len(restored)} model(s) this run's discovery missed: {sample}{more}")
    else:
        print(f"  [{make_id}] no regression — every previously-committed model still present")


def main() -> int:
    args = sys.argv[1:]
    max_seeds: int | None = None
    if args and args[0] == "--max-seeds":
        if len(args) < 2:
            print("Usage: catalog-safe-refetch.py [--max-seeds N] <makeId> [<makeId> ...]", file=sys.stderr)
            return 1
        max_seeds = int(args[1])
        args = args[2:]
    make_ids = args
    if not make_ids:
        print("Usage: catalog-safe-refetch.py [--max-seeds N] <makeId> [<makeId> ...]", file=sys.stderr)
        return 1

    for i, make_id in enumerate(make_ids, 1):
        print(f"=== [{i}/{len(make_ids)}] make {make_id} ===", flush=True)
        code = fetch_one(make_id, max_seeds=max_seeds)
        if code != 0:
            print(f"  [{make_id}] fetch exited {code} — skipping merge, shard left as-is", file=sys.stderr)
            continue
        merge_back(make_id)

    print("\nDone.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
