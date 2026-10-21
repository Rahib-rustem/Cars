#!/bin/bash
# Continuous catalog parity check (launchd: ~/Library/LaunchAgents/az.avtoline.catalog-verify.plist,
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
# 1) Quick: 1 request per model (generations, years, body types). Whole catalog ≈ 13 h; each
#    model again after 3 days.
/usr/bin/python3 scripts/verify-catalog-vs-external.py --depth quick \
  --limit "${CATALOG_VERIFY_LIMIT:-6000}" \
  --workers 1 \
  --recheck-after-days "${CATALOG_VERIFY_RECHECK_DAYS:-3}"
echo "=== $(date) quick done (exit $?) ==="
# 1b) Models the catalog page shows nothing for: years via the source's ad-posting form.
/usr/bin/python3 scripts/verify-unpaged-models-formdata.py --recheck-after-days "${CATALOG_VERIFY_RECHECK_DAYS:-3}"
echo "=== $(date) posting-form years done (exit $?) ==="
# 2) Deep: engine/transmission level, ~100–150 requests per model — popular makes and models the
#    quick pass flagged, each again after 30 days. Runs whenever no quick check is due.
/usr/bin/python3 scripts/verify-catalog-vs-external.py --depth deep \
  --limit "${CATALOG_VERIFY_DEEP_LIMIT:-20}" \
  --workers 1 \
  --recheck-after-days "${CATALOG_VERIFY_DEEP_RECHECK_DAYS:-30}"
echo "=== $(date) deep done (exit $?) ==="
