#!/bin/bash
# Continuous catalog parity check — runs around the clock, not only at night (launchd: ~/Library/LaunchAgents/az.avtoline.catalog-verify.plist,
# every 10 minutes). A run that finds another run in progress exits at once (run lock), so a new
# round starts as soon as the previous one ends — no waiting for a fixed hour. The request PACE is
# what keeps the source from blocking us (fetch-external-autocatalog.py: ~8 s between requests,
# one at a time, stop on the first 403), not idle time between runs.
# Read-only against the external source; writes docs/catalog-parity/** notes for the per-make
# owner agents and scripts/catalog-verify/state.json. Never edits catalog data.
set -uo pipefail
cd "$(dirname "$0")/.."
LOG_DIR=scripts/catalog-verify/logs
mkdir -p "$LOG_DIR"
exec >>"$LOG_DIR/$(date +%F).log" 2>&1
echo "=== $(date) catalog verify round ==="
# Keep the Mac awake (idle + system sleep on AC) only while this round runs; released when the
# script exits. Started from inside the script so launchd's process stays /bin/bash, which holds
# the Full Disk Access grant (launching via caffeinate made macOS refuse the script: exit 126).
/usr/bin/caffeinate -i -s -w $$ &
# A short block cool-down (≤ 2 h) is waited out here, awake, instead of exiting: on 2026-10-20
# the Mac slept through the end of a 1 h cool-down and nothing resumed until someone woke it.
WAIT_S=$(/usr/bin/python3 -c '
import json, os, time
try:
    d = json.load(open(os.path.expanduser("~/.cache/avtoline/source-throttle.json")))
    left = d.get("cooldownUntil", 0) - time.time()
    print(int(left) + 30 if 0 < left <= 7200 else 0)
except Exception:
    print(0)')
if [ "${WAIT_S:-0}" -gt 0 ]; then
  echo "source cool-down: waiting ${WAIT_S}s (kept awake)"
  sleep "$WAIT_S"
fi
# 1) FULL (first — it gets the daily budget): every level via the source's posting form (year → body → generation → fuel →
#    drivetrain → transmission → modification). Replaced the catalog-page "deep" pass, which
#    discovered modifications per fuel × transmission only and so never saw drivetrain/engine
#    variants (2026-10-23: Palisade restyle — ours 2, source 9). No daily budget since
#    2026-10-24 (pace + hourly cap + breakers protect the source).
# 2026-10-24: the ONLY step, no per-round model limit — it walks every model and also compares
# each step with OUR form (site API). The former quick (catalog page) and unpaged-years steps
# are subsets of this one and only spent the daily budget, so they were removed.
# 2026-10-24 (user): every make — no restriction, only the order: the 12 popular makes, then the
# other makes; in each group the make that can be finished soonest first, its quickest models first. CATALOG_VERIFY_SCOPE=popular limits it if ever needed.
/usr/bin/python3 scripts/verify-catalog-formdata-full.py --scope "${CATALOG_VERIFY_SCOPE:-all}" --limit "${CATALOG_VERIFY_FULL_LIMIT:-100000}"
echo "=== $(date) full done (exit $?) ==="
/usr/bin/python3 scripts/verify-catalog-formdata-full.py --status --scope "${CATALOG_VERIFY_SCOPE:-all}"
