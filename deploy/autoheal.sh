#!/usr/bin/env bash
# Restart Avtoline containers that Docker reports as "unhealthy" (hung but not exited —
# restart: unless-stopped only covers containers that exit). Cron, every minute (root):
#   * * * * *  /opt/avtoline/deploy/autoheal.sh >> /var/log/avtoline-autoheal.log 2>&1
# Optional Telegram alert: set AUTOHEAL_TELEGRAM_BOT_TOKEN + AUTOHEAL_TELEGRAM_CHAT_ID in deploy/.env.
set -uo pipefail

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$REPO_DIR/deploy/.env"
if [[ -f "$ENV_FILE" ]]; then
  TOKEN="$(grep -E '^AUTOHEAL_TELEGRAM_BOT_TOKEN=' "$ENV_FILE" | cut -d= -f2- || true)"
  CHAT="$(grep -E '^AUTOHEAL_TELEGRAM_CHAT_ID=' "$ENV_FILE" | cut -d= -f2- || true)"
fi

notify() {
  echo "[$(date -u +%FT%TZ)] $1"
  if [[ -n "${TOKEN:-}" && -n "${CHAT:-}" ]]; then
    curl -fsS -m 10 "https://api.telegram.org/bot${TOKEN}/sendMessage" \
      --data-urlencode "chat_id=${CHAT}" --data-urlencode "text=Avtoline ($(hostname)): $1" >/dev/null || true
  fi
}

# One lock so a slow restart is never doubled by the next minute's run.
exec 9>/var/lock/avtoline-autoheal.lock
flock -n 9 || exit 0

unhealthy="$(docker ps --filter label=com.docker.compose.project=avtoline \
  --filter health=unhealthy --format '{{.Names}}')"

for name in $unhealthy; do
  notify "$name unhealthy — restarting"
  if docker restart --time 30 "$name" >/dev/null; then
    notify "$name restarted"
  else
    notify "$name restart FAILED — check: docker logs $name"
  fi
done

# A container that keeps dying shows up as "restarting" — report it (once per 30 min per container).
for name in $(docker ps --filter label=com.docker.compose.project=avtoline \
  --filter status=restarting --format '{{.Names}}'); do
  stamp="/var/lock/avtoline-autoheal.$name.alerted"
  if [[ ! -f "$stamp" || -n "$(find "$stamp" -mmin +30)" ]]; then
    touch "$stamp"
    notify "$name is in a restart loop — check: docker logs $name"
  fi
done
