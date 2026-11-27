#!/usr/bin/env bash
# One command for a ready e2e suite on a small machine — docs/TESTING.md § Hazır dəstlər.
#
#   scripts/e2e/run.sh create-listing      every create-listing case (site + admin API)
#   scripts/e2e/run.sh admin-listing       admin "Yeni elan" + admin API rules (ADM-*, REAL-CRT-004)
#   scripts/e2e/run.sh real                the real-data create/moderation suite (REAL-*)
#   scripts/e2e/run.sh dealer              the seeded test dealer (dealer project)
#   scripts/e2e/run.sh dealers-real        six real salons + the dealer flow audit (local data set)
#   scripts/e2e/run.sh <suite> -g "CRT-001"   extra Playwright arguments pass through
#
# Brings the stand up in light mode (E2E_LIGHT: production build, memory caps, dev site/admin
# frozen), runs the suite, brings the stand down again (dev site/admin thawed). A memory guard stops
# the run if free memory stays under 10 %. The dev backend (:8080) and the catalog check are never
# touched. E2E_KEEP_STAND=1 leaves the stand up afterwards (several suites in a row).
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SUITE="${1:-}"; shift || true

case "$SUITE" in
  create-listing) ARGS=(--project=public tests/public/create-listing) ;;
  admin-listing)  ARGS=(--project=admin tests/admin/create-listing.spec.ts tests/admin/real-create.spec.ts
                        --project=public tests/public/create-listing/admin-api.spec.ts) ;;
  real)           ARGS=(--project=public tests/public/create-listing/real --project=admin tests/admin/real-create.spec.ts) ;;
  dealer)         ARGS=(--project=dealer) ;;
  dealers-real)   ARGS=(--project=public tests/public/dealer-flow-audit.spec.ts tests/public/real-dealers-onboarding.spec.ts) ;;
  *) sed -n '2,15p' "$0"; exit 1 ;;
esac

STATE="$ROOT/.e2e-stack"; mkdir -p "$STATE/logs"
GUARD_STOP="$STATE/mem-guard.stop"; rm -f "$GUARD_STOP" "$GUARD_STOP.tripped"
(
  low=0
  while [ ! -f "$GUARD_STOP" ]; do
    free=$(memory_pressure 2>/dev/null | awk -F': ' '/free percentage/ {gsub("%","",$2); print $2}')
    if [ -n "$free" ] && [ "$free" -lt 10 ]; then low=$((low + 1)); else low=0; fi
    if [ "$low" -ge 2 ]; then
      echo "⚠ free memory ${free}% — stopping the e2e run" >&2
      pkill -f "playwright test"; pkill -f chrome-headless-shell
      touch "$GUARD_STOP.tripped"; exit 0
    fi
    sleep 5
  done
) &
GUARD=$!

if ! "$ROOT/scripts/e2e/stack.sh" status | grep -q "● public"; then
  E2E_LIGHT=1 "$ROOT/scripts/e2e/stack.sh" up </dev/null >"$STATE/logs/run-up.log" 2>&1 \
    || { echo "✗ stand did not come up — $STATE/logs/run-up.log" >&2; touch "$GUARD_STOP"; exit 1; }
  git -C "$ROOT" checkout -- apps/public/next-env.d.ts 2>/dev/null || true
fi

start=$(date +%s)
( cd "$ROOT/apps/e2e" && E2E_PUBLIC_URL=http://localhost:13000 E2E_ADMIN_URL=http://localhost:13001 \
    nice -n 10 npx playwright test "${ARGS[@]}" --workers=1 --reporter=line "$@" )
code=$?
echo "— $SUITE: exit $code in $(( $(date +%s) - start )) s"

touch "$GUARD_STOP"; wait "$GUARD" 2>/dev/null
[ -f "$GUARD_STOP.tripped" ] && { echo "⚠ stopped by the memory guard"; code=2; }
[ "${E2E_KEEP_STAND:-}" == "1" ] || "$ROOT/scripts/e2e/stack.sh" down </dev/null
exit $code
