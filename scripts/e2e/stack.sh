#!/usr/bin/env bash
# Isolated e2e stand — docs/E2E_STRATEGY.md.
#
#   scripts/e2e/stack.sh up       fresh DB + backend :18080 + public :13000 + admin :13001
#   scripts/e2e/stack.sh down     stop everything, drop the DB
#   scripts/e2e/stack.sh restart-backend   (same DB, rebuilt backend)
#   scripts/e2e/stack.sh status
#   scripts/e2e/stack.sh logs [backend|public|admin]
#
# Never touches the real dev stand (5433 / 8080 / 3000 / 3001): own Postgres container on
# tmpfs, own backend build dir (target-e2e), own Next dist dir (.next-e2e), own vite cache.
# Does NOT read .env.local — no AWS, AI, WhatsApp, Telegram, SMS or email credentials can reach
# the test stand; media is stored locally under .e2e-stack/uploads.
#
# One explicit exception, for the real-AI moderation suite only (REAL-AI-*, paid calls):
#   E2E_AI_MODERATION=1 GEMINI_API_KEY=… OPENAI_API_KEY=… scripts/e2e/stack.sh restart-backend
# turns AI moderation on and passes just those two keys from the caller's environment (never a
# file). Without E2E_AI_MODERATION=1 the keys are ignored and AI stays off.
#
# Faster, lighter public site: E2E_NEXT_PROD=1 scripts/e2e/stack.sh up builds it once
# (next build) and serves it with next start instead of next dev. A code change in apps/public
# then needs a new `down` + `up`.
#
# On a small machine (8 GB) next to the dev stack: E2E_LIGHT=1 = E2E_NEXT_PROD plus memory caps
# (backend JVM 768 MB, next build 1.5 GB, next start 512 MB) and low CPU priority (nice), so the
# laptop stays usable (2026-11-27: two stacks in dev mode pushed it to 26 GB of swap and froze it).
set -euo pipefail

LIGHT=${E2E_LIGHT:-}
[[ "$LIGHT" == "1" ]] && E2E_NEXT_PROD=1
NICE=(); [[ "$LIGHT" == "1" ]] && NICE=(nice -n 15)

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
# Shared by backend and public so a delete / status change really purges the cached public pages
# on the stand too (before 2026-11-14 it was unset: the backend skipped every revalidate call and a
# deleted listing kept rendering from the Next cache). A fixed test value — never a real secret.
E2E_REVALIDATE_SECRET="${E2E_REVALIDATE_SECRET:-e2e-stand-revalidate}"
STATE="$ROOT/.e2e-stack"
LOGS="$STATE/logs"
# Overridable so a second stand (another worktree, e.g. a demo with seeded data) can run next to
# the default one: E2E_PG_CONTAINER / E2E_PG_PORT / E2E_BACKEND_PORT / E2E_PUBLIC_PORT / E2E_ADMIN_PORT.
PG_CONTAINER=${E2E_PG_CONTAINER:-cars-e2e-postgres}
PG_PORT=${E2E_PG_PORT:-15433}
BACKEND_PORT=${E2E_BACKEND_PORT:-18080}
PUBLIC_PORT=${E2E_PUBLIC_PORT:-13000}
ADMIN_PORT=${E2E_ADMIN_PORT:-13001}

for p in 5433 8080 3000 3001; do
  if [[ "$p" == "$PG_PORT" || "$p" == "$BACKEND_PORT" || "$p" == "$PUBLIC_PORT" || "$p" == "$ADMIN_PORT" ]]; then
    echo "refusing: e2e port collides with the dev stand ($p)" >&2; exit 1
  fi
done

listening() { lsof -tiTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }

wait_http() { # url label timeout_s
  local url=$1 label=$2 t=${3:-300} i=0
  until [[ "$(curl -s -o /dev/null -w '%{http_code}' "$url" 2>/dev/null)" =~ ^(200|204)$ ]]; do
    i=$((i + 2))
    if (( i > t )); then echo "✗ $label not ready after ${t}s — see $LOGS" >&2; return 1; fi
    sleep 2
  done
  echo "✓ $label ($url)"
}

start_bg() { # name dir cmd...
  local name=$1 dir=$2; shift 2
  ( cd "$dir" && nohup ${NICE[@]+"${NICE[@]}"} "$@" >"$LOGS/$name.log" 2>&1 & echo $! >"$STATE/$name.pid" )
}

kill_tree() { # pid
  local pid=$1
  pkill -TERM -P "$pid" 2>/dev/null || true
  kill -TERM "$pid" 2>/dev/null || true
}

start_backend() {
  local jvm=(); [[ "$LIGHT" == "1" ]] && jvm=("-Dspring-boot.run.jvmArguments=-Xmx768m -XX:+UseSerialGC")
  local ai=(AI_MODERATION_ENABLED=false)
  if [[ "${E2E_AI_MODERATION:-}" == "1" ]]; then
    [[ -n "${GEMINI_API_KEY:-}" || -n "${OPENAI_API_KEY:-}" ]] || { echo "E2E_AI_MODERATION=1 needs GEMINI_API_KEY and/or OPENAI_API_KEY in the environment" >&2; exit 1; }
    ai=(AI_MODERATION_ENABLED=true GEMINI_API_KEY="${GEMINI_API_KEY:-}" OPENAI_API_KEY="${OPENAI_API_KEY:-}")
    echo "⚠ AI moderation ON for this stand (paid calls)"
  fi
  start_bg backend "$ROOT/backend" env -i PATH="$PATH" HOME="$HOME" JAVA_HOME="${JAVA_HOME:-}" \
    SPRING_PROFILES_ACTIVE=dev \
    DB_HOST=localhost DB_PORT=$PG_PORT DB_NAME=carsdb DB_USERNAME=postgres DB_PASSWORD=postgres \
    AWS_ENABLED=false EMAIL_ENABLED=false SMS_ENABLED=false REDIS_ENABLED=false \
    "${ai[@]}" OTP_EXPOSE_CODE=true OTP_IP_MAX_SENDS=1000 \
    ORDER_LISTINGS_ENABLED=true FIREBASE_PUSH_ENABLED=false \
    MEDIA_LOCAL_PATH="$STATE/uploads" MEDIA_LOCAL_PUBLIC_URL="http://localhost:$BACKEND_PORT/media/files" \
    FRONTEND_URL="http://localhost:$PUBLIC_PORT" ADMIN_FRONTEND_URL="http://localhost:$ADMIN_PORT" \
    BACKEND_PUBLIC_URL="http://localhost:$BACKEND_PORT" REVALIDATE_SECRET="$E2E_REVALIDATE_SECRET" \
    CORS_ORIGINS="http://localhost:$PUBLIC_PORT,http://localhost:$ADMIN_PORT" \
    MAVEN_OPTS="$([[ "$LIGHT" == "1" ]] && echo "-Xmx512m")" \
    mvn -q -Dcars.build.dir=target-e2e spring-boot:run "-Dspring-boot.run.arguments=--server.port=$BACKEND_PORT" \
    ${jvm[@]+"${jvm[@]}"}
}

restart_backend() { # after a backend code change (e.g. a deliberate-break / red-proof run)
  if [[ -f "$STATE/backend.pid" ]]; then kill_tree "$(cat "$STATE/backend.pid")"; rm -f "$STATE/backend.pid"; fi
  sleep 2
  for pid in $(lsof -tiTCP:"$BACKEND_PORT" -sTCP:LISTEN 2>/dev/null); do kill -TERM "$pid" 2>/dev/null || true; done
  while listening "$BACKEND_PORT"; do sleep 1; done
  start_backend
  wait_http "http://localhost:$BACKEND_PORT/api/vehicle/makes/popular" "backend" 420
}

# E2E_LIGHT: freeze the dev site and admin (:3000/:3001) while the stand runs — SIGSTOP, not kill:
# they run under one `concurrently --kill-others-on-fail` with the dev backend, so ending them would
# also end :8080, which the catalog check needs. A frozen process holds no CPU and lets the OS page
# its memory out; `down` thaws them. The dev backend (:8080) is never touched.
DEV_PAUSED="$STATE/paused-dev.pids"
pause_dev_web() {
  [[ "$LIGHT" == "1" ]] || return 0
  local pids=() p pid parent
  for p in 3000 3001; do
    for pid in $(lsof -tiTCP:"$p" -sTCP:LISTEN 2>/dev/null); do
      pids+=("$pid")
      parent=$(ps -o ppid= -p "$pid" | tr -d ' ')
      ps -o command= -p "$parent" 2>/dev/null | grep -qE "next|vite" && pids+=("$parent")
      for c in $(pgrep -P "$pid" 2>/dev/null); do pids+=("$c"); done
    done
  done
  [[ ${#pids[@]} -gt 0 ]] || return 0
  mkdir -p "$STATE"
  printf '%s\n' "${pids[@]}" | sort -u >>"$DEV_PAUSED"
  kill -STOP "${pids[@]}" 2>/dev/null || true
  echo "dev site/admin frozen (${#pids[@]} processes) — thawed by '$0 down'"
}
resume_dev_web() {
  [[ -f "$DEV_PAUSED" ]] || return 0
  # shellcheck disable=SC2046
  kill -CONT $(sort -u "$DEV_PAUSED") 2>/dev/null || true
  rm -f "$DEV_PAUSED"
  echo "dev site/admin thawed"
}

up() {
  pause_dev_web
  for p in $PG_PORT $BACKEND_PORT $PUBLIC_PORT $ADMIN_PORT; do
    if listening "$p"; then echo "port $p already in use — run '$0 down' first" >&2; exit 1; fi
  done
  mkdir -p "$LOGS" "$STATE/uploads"
  # A worktree has no node_modules of its own: @cars/shared, ui, types and api-client resolved
  # up to the main checkout's node_modules and so to the MAIN checkout's packages — the stand ran
  # this worktree's apps against another branch's shared code (found 2026-11-14). Link them here.
  if [[ ! -d "$ROOT/node_modules/@cars" || -L "$ROOT/node_modules/@cars/shared" ]] && [[ -d "$ROOT/packages/shared" ]]; then
    mkdir -p "$ROOT/node_modules/@cars"
    for pkg in "$ROOT"/packages/*/; do
      name="$(basename "$pkg")"
      ln -sfn "../../packages/$name" "$ROOT/node_modules/@cars/$name"
    done
  fi
  # catalog photos/icons are read-only reference media — share them instead of copying 200 MB
  [[ -e "$STATE/uploads/catalog" || -L "$STATE/uploads/catalog" ]] || ln -s "$ROOT/backend/data/uploads/catalog" "$STATE/uploads/catalog"

  docker rm -f "$PG_CONTAINER" >/dev/null 2>&1 || true
  docker run -d --name "$PG_CONTAINER" -p "$PG_PORT:5432" --tmpfs /var/lib/postgresql/data \
    -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=carsdb postgres:16-alpine >/dev/null
  until docker exec "$PG_CONTAINER" pg_isready -U postgres -d carsdb >/dev/null 2>&1; do sleep 1; done
  echo "✓ postgres (fresh, tmpfs) :$PG_PORT"

  start_backend

  # The database is fresh but the stand's own fetch cache is not: ids restart at 1, so a cached
  # /cars/dealer/1 answer from the last run came back as this run's salon page (B2, 2026-11-15).
  # Only the stand's dist dir (.next-e2e) — never the live .next.
  rm -rf "$ROOT/apps/public/.next-e2e/cache/fetch-cache"

  local public_env=(NEXT_DIST_DIR=.next-e2e
    API_PROXY_TARGET="http://localhost:$BACKEND_PORT" NEXT_PUBLIC_API_URL="http://localhost:$BACKEND_PORT/api"
    NEXT_PUBLIC_SITE_URL="http://localhost:$PUBLIC_PORT" REVALIDATE_SECRET="$E2E_REVALIDATE_SECRET"
    NEXT_PUBLIC_DEV_WS_HOST="localhost:$BACKEND_PORT"
    # the production build (E2E_NEXT_PROD / E2E_LIGHT) reads NEXT_PUBLIC_WS_HOST instead (ticket auth,
    # as on prod). Without it the page dialled its own :13000, which serves no socket — no live
    # notification ever arrived and REAL-REJ-009 waited 45 s for one (2026-11-27)
    NEXT_PUBLIC_WS_HOST="localhost:$BACKEND_PORT"
    # production CSP (next build) only allows media from known hosts — the stand serves photos and
    # catalog icons from its own backend, so name it, or every <img> on :18080 is blocked
    MEDIA_CDN_BASE_URL="http://localhost:$BACKEND_PORT/media/files"
    CATALOG_MEDIA_PUBLIC_BASE_URL="http://localhost:$BACKEND_PORT/media/files")
  if [[ "${E2E_NEXT_PROD:-}" == "1" ]]; then
    # Production build, once, then `next start`: no per-page compile while tests run. In dev mode
    # an 8 GB machine running the dev stack too went deep into swap and a page took 10 s–7 min to
    # compile (2026-11-27). Builds into this checkout's .next-e2e only — never the live .next.
    echo "building public (next build → .next-e2e) …"
    (cd "$ROOT/apps/public" && env "${public_env[@]}" NODE_OPTIONS="--max-old-space-size=1536" \
      ${NICE[@]+"${NICE[@]}"} npx next build >"$LOGS/public-build.log" 2>&1) \
      || { echo "✗ public build failed — see $LOGS/public-build.log" >&2; exit 1; }
    start_bg public "$ROOT/apps/public" env "${public_env[@]}" NODE_OPTIONS="--max-old-space-size=512" \
      npx next start -p "$PUBLIC_PORT"
  else
    start_bg public "$ROOT/apps/public" env "${public_env[@]}" npx next dev -p "$PUBLIC_PORT"
  fi

  start_bg admin "$ROOT/apps/admin" env VITE_CACHE_DIR=node_modules/.vite-e2e \
    API_PROXY_TARGET="http://localhost:$BACKEND_PORT" \
    npx vite --port "$ADMIN_PORT" --strictPort

  wait_http "http://localhost:$BACKEND_PORT/api/vehicle/makes/popular" "backend" 420
  wait_http "http://localhost:$PUBLIC_PORT/" "public" 420
  # next dev rewrites next-env.d.ts to point at its distDir (.next-e2e) — put the tracked one back
  git -C "$ROOT" checkout -- apps/public/next-env.d.ts 2>/dev/null || true
  wait_http "http://localhost:$ADMIN_PORT/" "admin" 180
  echo "e2e stand up — E2E_PUBLIC_URL=http://localhost:$PUBLIC_PORT E2E_ADMIN_URL=http://localhost:$ADMIN_PORT"
}

down() {
  for name in public admin backend; do
    if [[ -f "$STATE/$name.pid" ]]; then kill_tree "$(cat "$STATE/$name.pid")"; rm -f "$STATE/$name.pid"; fi
  done
  # mvn forks the app JVM; next/vite spawn workers — make sure nothing keeps the e2e ports
  sleep 2
  for p in $BACKEND_PORT $PUBLIC_PORT $ADMIN_PORT; do
    for pid in $(lsof -tiTCP:"$p" -sTCP:LISTEN 2>/dev/null); do kill -TERM "$pid" 2>/dev/null || true; done
  done
  docker rm -f "$PG_CONTAINER" >/dev/null 2>&1 || true
  rm -rf "$STATE/uploads/listings" "$STATE/uploads/drafts" 2>/dev/null || true
  resume_dev_web
  echo "e2e stand down"
}

status() {
  for pair in "postgres:$PG_PORT" "backend:$BACKEND_PORT" "public:$PUBLIC_PORT" "admin:$ADMIN_PORT"; do
    if listening "${pair#*:}"; then echo "● ${pair%%:*} :${pair#*:}"; else echo "○ ${pair%%:*} :${pair#*:}"; fi
  done
}

case "${1:-}" in
  up) up ;;
  restart-backend) restart_backend ;;
  down) down ;;
  status) status ;;
  logs) tail -n 80 "$LOGS/${2:-backend}.log" ;;
  *) sed -n '2,12p' "$0"; exit 1 ;;
esac
