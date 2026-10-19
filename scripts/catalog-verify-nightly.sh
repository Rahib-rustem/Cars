#!/bin/bash
# Nightly catalog parity check (launchd: ~/Library/LaunchAgents/az.avtoline.catalog-verify.plist).
# Read-only against the external source; writes docs/catalog-parity/** notes for the per-make
# owner agents and scripts/catalog-verify/state.json. Never edits catalog data.
set -uo pipefail
cd "$(dirname "$0")/.."
LOG_DIR=scripts/catalog-verify/logs
mkdir -p "$LOG_DIR"
exec >>"$LOG_DIR/$(date +%F).log" 2>&1
echo "=== $(date) nightly catalog verify ==="
/usr/bin/python3 scripts/verify-catalog-vs-external.py \
  --limit "${CATALOG_VERIFY_LIMIT:-1500}" \
  --workers "${CATALOG_VERIFY_WORKERS:-1}" \
  --recheck-after-days "${CATALOG_VERIFY_RECHECK_DAYS:-7}"
echo "=== $(date) done (exit $?) ==="
