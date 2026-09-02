#!/usr/bin/env bash
# Free dev ports before npm run dev (stale processes from prior runs)
PORTS=(8080 3000 3001 3002)
for port in "${PORTS[@]}"; do
  pids=$(lsof -ti :"$port" 2>/dev/null || true)
  if [ -n "$pids" ]; then
    echo "Killing process(es) on port $port: $pids"
    kill -9 $pids 2>/dev/null || true
  fi
done

# Prior npm run dev / flutter run dev session — mobile restarts with the web stack.
if pgrep -f "flutter run.*main_dev.dart" >/dev/null 2>&1; then
  echo "Stopping prior Flutter dev run (main_dev.dart)…"
  pkill -f "flutter run.*main_dev.dart" 2>/dev/null || true
fi

echo "Dev ports ready: backend=8080, public=3000, admin=3001"
