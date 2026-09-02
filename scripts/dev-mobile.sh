#!/usr/bin/env bash
# Start (or restart) the Flutter dev app alongside npm run dev.
# Skips gracefully when Flutter is missing or no device is available.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/apps/mobile"

if [[ "${DEV_MOBILE:-1}" == "0" ]]; then
  echo "[mobile] DEV_MOBILE=0 — skipping Flutter app"
  exit 0
fi

if ! command -v flutter >/dev/null 2>&1; then
  echo "[mobile] Flutter not installed — skipping (set DEV_MOBILE=0 to hide this)"
  exit 0
fi

pick_device() {
  python3 - <<'PY'
import json, os, subprocess, sys

preferred = os.environ.get("FLUTTER_DEVICE", "").strip()
if preferred:
    print(preferred)
    raise SystemExit(0)

raw = subprocess.check_output(
    ["flutter", "devices", "--machine", "--device-timeout=5"],
    text=True,
    timeout=15,
)
devices = json.loads(raw or "[]")

# Daily dev: simulators only — never auto-pick a physical device (needs code signing).
# Set FLUTTER_DEVICE=<id> explicitly to run on a plugged-in phone.
for d in devices:
    if d.get("emulator") and d.get("targetPlatform") == "ios":
        print(d["id"])
        raise SystemExit(0)
for d in devices:
    if d.get("emulator") and d.get("targetPlatform") == "android":
        print(d["id"])
        raise SystemExit(0)

raise SystemExit(1)
PY
}

DEVICE=""
if DEVICE="$(pick_device 2>/dev/null)"; then
  :
elif [[ "$(uname -s)" == "Darwin" ]] && [[ "${DEV_MOBILE_BOOT_SIM:-1}" != "0" ]]; then
  echo "[mobile] No booted device — opening iOS Simulator…"
  open -a Simulator >/dev/null 2>&1 || true
  for _ in $(seq 1 30); do
    sleep 2
    if DEVICE="$(pick_device 2>/dev/null)"; then
      break
    fi
  done
fi

if [[ -z "$DEVICE" ]]; then
  echo "[mobile] No Flutter device found — skipping"
  echo "[mobile]   Boot a simulator, plug in a device, or set FLUTTER_DEVICE=<id>"
  echo "[mobile]   (flutter devices — to list IDs; DEV_MOBILE=0 to disable)"
  exit 0
fi

# Restart: stop a prior dev flutter run from an earlier npm run dev.
pkill -f "flutter run.*main_dev.dart" 2>/dev/null || true
sleep 1

EXTRA_ARGS=()
if [[ -n "${API_HOST:-}" ]]; then
  EXTRA_ARGS+=(--dart-define="API_HOST=${API_HOST}")
fi

echo "[mobile] flutter run --flavor dev -d $DEVICE${API_HOST:+ API_HOST=$API_HOST}"
RUN_ARGS=(run --flavor dev -t lib/main_dev.dart -d "$DEVICE")
if ((${#EXTRA_ARGS[@]})); then
  RUN_ARGS+=("${EXTRA_ARGS[@]}")
fi

flutter "${RUN_ARGS[@]}"
code=$?
if (( code != 0 )); then
  echo "[mobile] Flutter run failed (exit $code) — keeping backend/public/admin up"
  echo "[mobile]   Simulator: npm run dev (opens iOS Simulator when none booted)"
  echo "[mobile]   Web only: DEV_MOBILE=0 npm run dev  or  npm run dev:web"
  echo "[mobile]   Physical device: FLUTTER_DEVICE=<id> + Xcode Development Team"
  exit 0
fi
