#!/usr/bin/env python3
"""Wait for external source rate-limit cooldown, then resume generations fetch."""

from __future__ import annotations

import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FETCH_SCRIPT = ROOT / "scripts/fetch-external-autocatalog.py"
PROBE_URL = "https://turbo.az/autocatalog?make=1&model=111"
USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
)


def turbo_available() -> bool:
    req = urllib.request.Request(
        PROBE_URL,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/html",
            "Referer": "https://turbo.az/autocatalog",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            body = resp.read().decode("utf-8", errors="replace")
            return resp.status == 200 and "catalogGenerations" in body
    except urllib.error.HTTPError as exc:
        if exc.code in {403, 429, 503}:
            return False
        raise
    except (urllib.error.URLError, TimeoutError):
        return False


def main() -> int:
    wait_sec = 300  # 5 min between probes — don't hammer while blocked
    max_attempts = 288  # up to 24h

    fetch_args = [
        sys.executable,
        str(ROOT / "scripts/fetch-external-autocatalog.py"),
        "--discover-workers", "1",
        "--discover-delay", "0.15",
        "--delay", "0.8",
    ]

    for attempt in range(1, max_attempts + 1):
        if turbo_available():
            print("external source reachable — starting Mercedes fetch first", flush=True)
            merc = subprocess.call(
                [*fetch_args, "--make-id", "4", "--force-refetch", "--multi-seed", "--max-seeds", "120"],
                cwd=ROOT,
            )
            if merc != 0:
                return merc
            print("Mercedes done — continuing popular makes", flush=True)
            return subprocess.call(
                [*fetch_args, "--popular-only", "--multi-seed", "--max-seeds", "60", "--resume"],
                cwd=ROOT,
            )

        print(f"[{attempt}/{max_attempts}] external source blocked — wait {wait_sec}s (do NOT fetch now)", flush=True)
        time.sleep(wait_sec)

    print("Timed out waiting for turbo.az", file=sys.stderr)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
