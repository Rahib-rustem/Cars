#!/usr/bin/env bash
# Automatic production deploy. The server polls origin/main; a new commit is built and started, and
# if it does not come up healthy the previous images are started again. Nothing connects to the
# server from outside, so GitHub holds no server key.
#
#   deploy/auto-deploy.sh --install   once, as root: cron every 2 minutes (then deploys main)
#   deploy/auto-deploy.sh             one check (what cron runs)
#   deploy/auto-deploy.sh --retry     try a commit again after its failure was fixed outside git
#   deploy/auto-deploy.sh --status    deployed / failed commit, paused or not
#   deploy/auto-deploy.sh --pause | --resume
#
# Order: fetch → DB backup → build (the site keeps running) → start → health + smoke test.
# A failed commit is reported once and not retried until main moves or --retry.
# Rollback restores code and images, NOT the database: the backup taken before the deploy is in
# /var/backups/avtoline. Log: /var/log/avtoline-deploy.log. Docs: docs/DEPLOY_OVH.md.
set -uo pipefail

REPO_DIR="${DEPLOY_REPO_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
STATE_DIR="${DEPLOY_STATE_DIR:-/var/lib/avtoline-deploy}"
LOCK_DIR="${DEPLOY_LOCK_DIR:-/var/lock}"
ENV_FILE="$REPO_DIR/deploy/.env"
BRANCH=main
SERVICES=(backend public caddy)
MIN_FREE_KB="${DEPLOY_MIN_FREE_KB:-8000000}"
WAIT_S="${DEPLOY_WAIT_S:-600}"
SMOKE_TRIES="${DEPLOY_SMOKE_TRIES:-12}"
SMOKE_PAUSE_S="${DEPLOY_SMOKE_PAUSE_S:-5}"
# Paths no image contains (.dockerignore): a push touching only these must not restart the site.
NOT_DEPLOYED='^(docs/|ml/|contracts/|scripts/|apps/mobile/|\.github/|\.husky/|\.claude/|\.vscode/|[^/]+\.md$)'

env_value() { grep -E "^$1=" "$ENV_FILE" 2>/dev/null | tail -1 | cut -d= -f2- | tr -d "\"'\r"; }
log() { echo "[$(date -u +%FT%TZ)] $1"; }
notify() {
  log "$1"
  local token chat
  token="$(env_value AUTOHEAL_TELEGRAM_BOT_TOKEN)"
  chat="$(env_value AUTOHEAL_TELEGRAM_CHAT_ID)"
  if [[ -n "$token" && -n "$chat" ]]; then
    curl -fsS -m 10 "https://api.telegram.org/bot${token}/sendMessage" \
      --data-urlencode "chat_id=${chat}" --data-urlencode "text=Avtoline ($(hostname)): $1" >/dev/null || true
  fi
}
state() { cat "$STATE_DIR/$1" 2>/dev/null || true; }
free_kb() { df -Pk "$REPO_DIR" | awk 'NR==2 {print $4}'; }
git_() { git -C "$REPO_DIR" "$@"; }
compose() { docker compose -f "$REPO_DIR/deploy/docker-compose.yml" --env-file "$ENV_FILE" "$@"; }
start() { compose up -d --no-build --wait --wait-timeout "$WAIT_S"; }

# Through Caddy on this machine (not Cloudflare): the page, and the API with the database behind it.
smoke() {
  local domain path i ok
  domain="$(env_value SITE_DOMAIN)"
  for path in / /api/cities; do
    ok=""
    for ((i = 0; i < SMOKE_TRIES; i++)); do
      if curl -fsSk -m 20 -o /dev/null --resolve "$domain:443:127.0.0.1" "https://$domain$path"; then
        ok=1
        break
      fi
      sleep "$SMOKE_PAUSE_S"
    done
    [[ -n "$ok" ]] || { log "smoke test: https://$domain$path does not answer"; return 1; }
  done
}

# Keep the images the site runs on now, whatever :latest points at.
keep_previous_images() {
  local s id image
  for s in "${SERVICES[@]}"; do
    id="$(compose ps -q "$s")"
    [[ -n "$id" ]] || { log "$s is not running"; return 1; }
    image="$(docker inspect -f '{{.Image}}' "$id")" || return 1
    docker tag "$image" "avtoline-$s:previous" || return 1
  done
}

# $1: the commit the server was on
restore_previous() {
  local s
  git_ reset -q --keep "$1" || return 1
  for s in "${SERVICES[@]}"; do
    docker tag "avtoline-$s:previous" "avtoline-$s:latest" || return 1
  done
}

# $1: commit, $2: reason
fail() {
  echo "$1" > "$STATE_DIR/failed"
  notify "deploy ${1:0:8} FAILED: $2. Log: /var/log/avtoline-deploy.log"
  exit 1
}

deploy() {
  local new old short free running files
  if ! git_ fetch -q origin "+refs/heads/$BRANCH:refs/remotes/origin/$BRANCH"; then
    log "git fetch failed, next check in 2 minutes"
    return 1
  fi
  new="$(git_ rev-parse "origin/$BRANCH")"
  short="${new:0:8}"
  running="$(state deployed)"
  [[ "$new" != "$running" && "$new" != "$(state failed)" ]] || return 0

  old="$(git_ rev-parse HEAD)"
  [[ "$(git_ symbolic-ref -q --short HEAD)" == "$BRANCH" ]] || fail "$new" "the server checkout is not on $BRANCH"
  [[ -z "$(git_ status --porcelain --untracked-files=no)" ]] || fail "$new" "files were edited by hand on the server (git status)"
  git_ merge-base --is-ancestor "$old" "$new" || fail "$new" "the server has commits that are not in origin/$BRANCH"

  # Compared with what is RUNNING, not with HEAD: HEAD may have been pulled without a build.
  # No `| grep -q` here: it quits at the first match, the writer dies of SIGPIPE, and pipefail turns
  # "found" into "not found". A release of 84 files was skipped that way (2026-12-20).
  if [[ -n "$running" ]] && git_ cat-file -e "$running^{commit}" 2>/dev/null \
    && files="$(git_ diff --no-renames --name-only "$running" "$new")" \
    && [[ -z "$(grep -vE "$NOT_DEPLOYED" <<< "$files")" ]]; then
    git_ merge -q --ff-only "$new" || fail "$new" "git merge"
    echo "$new" > "$STATE_DIR/deployed"
    log "$short: nothing the site runs changed, no restart"
    return 0
  fi

  free="$(free_kb)"
  if (( free < MIN_FREE_KB )); then
    # Only the build cache: it is made again by the next build. Images and volumes are not touched.
    log "only $((free / 1000000)) GB of disk is free, clearing the Docker build cache"
    docker builder prune -af >/dev/null || true
    free="$(free_kb)"
  fi
  (( free >= MIN_FREE_KB )) || fail "$new" "only $((free / 1000000)) GB of disk is free"

  notify "deploy $short started: $(git_ log -1 --format=%s "$new")"
  "$REPO_DIR/deploy/backup.sh" || fail "$new" "database backup, nothing was changed"
  keep_previous_images || fail "$new" "could not keep the running images, nothing was changed"
  git_ merge -q --ff-only "$new" || fail "$new" "git merge, nothing was changed"
  if ! compose config -q || ! compose build "${SERVICES[@]}"; then
    restore_previous "$old" || log "could not restore the code or image tags"
    fail "$new" "build. The site was not touched and runs the previous version"
  fi

  # autoheal must not restart a container that is still starting: hold its lock until we are done.
  exec 9>"$LOCK_DIR/avtoline-autoheal.lock"
  flock 9
  if start && smoke; then
    echo "$new" > "$STATE_DIR/deployed"
    rm -f "${STATE_DIR:?}/failed"
    notify "deploy $short is live"
    docker image prune -f >/dev/null || true
    docker builder prune -f --filter until=168h >/dev/null || true
    return 0
  fi
  compose ps || true
  compose logs --tail 80 "${SERVICES[@]}" || true
  if restore_previous "$old" && start && smoke; then
    fail "$new" "the new version did not start. The previous version was restored and answers"
  fi
  fail "$new" "the new version did not start AND the rollback failed. THE SITE MAY BE DOWN"
}

install_cron() {
  local line="*/2 * * * * $REPO_DIR/deploy/auto-deploy.sh >> /var/log/avtoline-deploy.log 2>&1"
  [[ $EUID -eq 0 ]] || { echo "run as root"; return 1; }
  [[ -n "$(env_value SITE_DOMAIN)" ]] || { echo "$ENV_FILE: SITE_DOMAIN is missing"; return 1; }
  [[ "$(git_ symbolic-ref -q --short HEAD)" == "$BRANCH" ]] || { echo "the checkout is not on $BRANCH: git checkout $BRANCH"; return 1; }
  # cron has no terminal: if this needs a password, the job could never fetch
  git_ fetch -q origin "$BRANCH" </dev/null || { echo "git fetch does not work without a password: add a read-only deploy key on GitHub"; return 1; }
  ( { crontab -l 2>/dev/null | grep -v 'deploy/auto-deploy.sh'; } || true; echo "$line" ) | crontab - || return 1
  echo "Installed. Every push to $BRANCH now goes live. Watch: tail -f /var/log/avtoline-deploy.log"
}

# Everything runs from main(): bash has read the whole file before git replaces it mid-deploy.
main() {
  export GIT_TERMINAL_PROMPT=0
  mkdir -p "$STATE_DIR" || return 1
  case "${1:-}" in
    --install) install_cron; return ;;
    --status)
      echo "deployed: $(state deployed)"
      echo "failed:   $(state failed)"
      if [[ -e "$STATE_DIR/paused" ]]; then echo "PAUSED"; else echo "active"; fi
      return 0 ;;
    --pause) touch "$STATE_DIR/paused"; echo "paused"; return 0 ;;
    --resume) rm -f "${STATE_DIR:?}/paused"; echo "active"; return 0 ;;
    --retry | "") ;;
    *) echo "unknown option: $1"; return 2 ;;
  esac
  exec 8>"$LOCK_DIR/avtoline-deploy.lock"
  flock -n 8 || return 0
  [[ ! -e "$STATE_DIR/paused" ]] || return 0
  [[ "${1:-}" != --retry ]] || rm -f "${STATE_DIR:?}/failed"
  deploy
}
main "$@"; exit
