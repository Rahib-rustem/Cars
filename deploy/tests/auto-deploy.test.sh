#!/usr/bin/env bash
# Cases of deploy/auto-deploy.sh: real git and flock, fake docker / curl / backup. Needs Linux (flock).
# Runs in CI; on a Mac:
#   docker run --rm -e DEPLOY_TEST_CRON=1 -v "$PWD/deploy:/d:ro" ubuntu:24.04 sh -c \
#     'apt-get -qq update && apt-get -qq install -y git cron >/dev/null 2>&1; bash /d/tests/auto-deploy.test.sh'
set -uo pipefail

SCRIPT="$(cd "$(dirname "$0")/.." && pwd)/auto-deploy.sh"
ROOT="$(mktemp -d)"
export GIT_CONFIG_GLOBAL="$ROOT/gitconfig" PATH="$ROOT/bin:$PATH" FAKE=""
git config --global user.email test@example.com
git config --global user.name test
git config --global init.defaultBranch main

mkdir -p "$ROOT/bin"
# A file in $FAKE named bad-… makes that step fail. "ups" counts starts: 1 = new version, 2 = rollback.
cat > "$ROOT/bin/docker" <<'FAKE_DOCKER'
#!/usr/bin/env bash
echo "docker $*" >> "$FAKE/calls"
case "$*" in
  *" config -q"*) [[ ! -e $FAKE/bad-config ]] ;;
  *" ps -q "*) [[ -e $FAKE/bad-running ]] || echo "cid-${*: -1}" ;;
  "inspect "*) echo "sha256:running" ;;
  *" build "*) [[ ! -e $FAKE/bad-build ]] ;;
  *" up "*)
    echo up >> "$FAKE/ups"
    if [[ $(wc -l < "$FAKE/ups") -eq 1 ]]; then [[ ! -e $FAKE/bad-up ]]; else [[ ! -e $FAKE/bad-rollback ]]; fi ;;
esac
FAKE_DOCKER
cat > "$ROOT/bin/curl" <<'FAKE_CURL'
#!/usr/bin/env bash
echo "curl $*" >> "$FAKE/calls"
[[ "$*" == */api/cities && -e $FAKE/bad-smoke && $(wc -l < "$FAKE/ups") -eq 1 ]] && exit 22
exit 0
FAKE_CURL
chmod +x "$ROOT/bin/docker" "$ROOT/bin/curl"

fails=0
n=0
name=""
check() { # $1 what, $2 condition
  if eval "$2"; then echo "ok   $name: $1"; else echo "FAIL $name: $1"; fails=$((fails + 1)); fi
}
called() { grep -qF -- "$1" "$FAKE/calls"; }
count() { grep -cF -- "$1" "$FAKE/calls"; }
steps() { grep -oE '^backup| tag sha256:running avtoline-backend:previous| build | up ' "$FAKE/calls" | awk '{print $1}' | tr '\n' ' '; }
forget_calls() { : > "$FAKE/calls"; }
heal() { mv "$FAKE/$1" "$FAKE/was-$1"; }
push() {
  mkdir -p "$(dirname "$T/dev/$1")"
  echo "$RANDOM" >> "$T/dev/$1"
  git -C "$T/dev" add -A
  git -C "$T/dev" commit -qm "change $1"
  git -C "$T/dev" push -q origin main
}
tip() { git -C "$T/dev" rev-parse HEAD; }
server() { git -C "$T/srv" rev-parse HEAD; }
st() { cat "$T/state/$1" 2>/dev/null; }
run() {
  DEPLOY_REPO_DIR="$T/srv" DEPLOY_STATE_DIR="$T/state" DEPLOY_LOCK_DIR="$T" DEPLOY_MIN_FREE_KB="${FREE:-1}" \
    DEPLOY_SMOKE_TRIES=2 DEPLOY_SMOKE_PAUSE_S=0 bash "$SCRIPT" "$@" > "$T/out" 2>&1
}
# A fresh origin, a developer clone and a server clone per case. $2 = first: nothing deployed yet.
setup() {
  name="$1"
  n=$((n + 1))
  T="$ROOT/case$n"
  FAKE="$T/fake"
  mkdir -p "$FAKE" "$T/state"
  forget_calls
  git init -q --bare "$T/origin"
  git clone -q "$T/origin" "$T/dev" 2>/dev/null
  mkdir -p "$T/dev/deploy"
  printf '#!/bin/sh\necho backup >> "$FAKE/calls"\n[ ! -e "$FAKE/bad-backup" ]\n' > "$T/dev/deploy/backup.sh"
  chmod +x "$T/dev/deploy/backup.sh"
  echo 'deploy/.env' > "$T/dev/.gitignore"
  push backend/app
  git clone -q "$T/origin" "$T/srv"
  printf 'SITE_DOMAIN=example.test\nAUTOHEAL_TELEGRAM_BOT_TOKEN=tok\nAUTOHEAL_TELEGRAM_CHAT_ID=1\n' > "$T/srv/deploy/.env"
  [[ "${2:-}" == first ]] || tip > "$T/state/deployed"
}

setup "no new commit"
run
check "does nothing" '[[ ! -s $FAKE/calls ]]'

setup "first run, nothing recorded" first
run
check "deploys although the code is already on main" 'called " build " && [[ $(st deployed) == $(tip) ]]'

setup "new commit"
push backend/app
run; rc=$?
check "deployed and recorded" '[[ $rc == 0 && $(st deployed) == $(tip) && $(server) == $(tip) ]]'
check "backup, keep images, build, start: in this order" '[[ $(steps) == "backup tag build up " ]]'
check "page and API are tested through the local Caddy" 'called "--resolve example.test:443:127.0.0.1 https://example.test/" && called "https://example.test/api/cities"'
check "start and result are reported" '[[ $(count api.telegram.org) == 2 ]]'
forget_calls
run
check "the next check does nothing" '[[ ! -s $FAKE/calls ]]'

setup "docs, ML and README only"
push docs/x.md; push ml/a.py; push README.md
run
check "no restart, code updated" '! called docker && [[ $(server) == $(tip) && $(st deployed) == $(tip) ]]'

setup "docs and site code"
push apps/public/page.tsx; push docs/x.md
run
check "deploys" 'called " up "'

# More names than a pipe holds (64 KB): a check that stops reading early fails here every time.
setup "release with thousands of site files"
mkdir -p "$T/dev/backend/catalog"
for i in $(seq 3000); do echo "$i" > "$T/dev/backend/catalog/a-long-file-name-for-the-vehicle-catalog-$i.json"; done
push backend/app
run
check "deploys" 'called " up " && [[ $(st deployed) == $(tip) ]]'

setup "site file moved into docs"
mkdir -p "$T/dev/docs"
git -C "$T/dev" mv backend/app docs/app
push docs/y
run
check "deploys" 'called " up "'

setup "code pulled by hand without a build"
push backend/app
git -C "$T/srv" pull -q
push docs/x.md
run
check "still deploys" 'called " up "'

for how in bad-build bad-config; do
  setup "$how"
  push backend/app
  old="$(server)"
  touch "$FAKE/$how"
  run; rc=$?
  check "the site is not touched, the code goes back" '[[ $rc == 1 && $(server) == "$old" && $(st failed) == $(tip) ]] && ! called " up "'
  check ":latest is the running image again" 'called "tag avtoline-backend:previous avtoline-backend:latest"'
  forget_calls
  run
  check "not retried and not reported again" '[[ ! -s $FAKE/calls ]]'
  heal "$how"
  run --retry
  check "--retry deploys it" '[[ $(st deployed) == $(tip) && -z $(st failed) ]]'
done

for how in bad-up bad-smoke; do
  setup "new version does not work: $how"
  old="$(server)"
  push backend/app
  touch "$FAKE/$how"
  run; rc=$?
  check "the previous version is started again" '[[ $rc == 1 && $(wc -l < "$FAKE/ups") -eq 2 && $(server) == "$old" && $(st deployed) == "$old" ]] && called "tag avtoline-public:previous avtoline-public:latest"'
  check "the report says so" 'grep -q "previous version was restored" "$T/out"'
  heal "$how"
  push backend/fix
  run
  check "the next commit deploys" '[[ $(st deployed) == $(tip) && -z $(st failed) ]]'
done

setup "rollback fails too"
push backend/app
touch "$FAKE/bad-up" "$FAKE/bad-rollback"
run
check "reports that the site may be down" 'grep -q "SITE MAY BE DOWN" "$T/out"'

for how in bad-backup bad-running; do
  setup "stops before any change: $how"
  push backend/app
  old="$(server)"
  touch "$FAKE/$how"
  run; rc=$?
  check "no build, no start" '[[ $rc == 1 && $(server) == "$old" ]] && ! called " build " && ! called " up "'
done

setup "disk is full"
push backend/app
FREE=999999999999 run
check "no build" '! called " build " && grep -q "disk is free" "$T/out"'
check "the build cache was cleared first, nothing else" 'called "docker builder prune -af" && ! called "image prune" && ! called "volume"'

setup "enough disk"
push backend/app
run
check "the whole build cache is not cleared" '! called "builder prune -af"'

setup "file edited by hand on the server"
push backend/app
echo edited >> "$T/srv/backend/app"
run
check "stops and keeps the edit" '! called " build " && grep -q "by hand" "$T/out" && grep -q edited "$T/srv/backend/app"'

setup "server is on another branch"
push backend/app
git -C "$T/srv" checkout -qb other
run
check "stops" '! called " build " && grep -q "not on main" "$T/out"'

setup "main was rewritten"
git -C "$T/dev" commit -q --amend -m rewritten
git -C "$T/dev" push -qf origin main
run
check "stops" '! called " build " && grep -q "not in origin/main" "$T/out"'

setup "GitHub is unreachable"
push backend/app
mv "$T/origin" "$T/gone"
run
check "nothing is marked failed" '[[ -z $(st failed) ]] && ! called docker'
mv "$T/gone" "$T/origin"
run
check "deploys once it is back" '[[ $(st deployed) == $(tip) ]]'

setup "paused"
push backend/app
run --pause
run
check "does nothing" '! called docker'
run --resume
run
check "deploys after --resume" '[[ $(st deployed) == $(tip) ]]'

setup "another deploy is running"
push backend/app
exec 7> "$T/avtoline-deploy.lock"
flock 7
run; rc=$?
check "leaves it alone" '[[ $rc == 0 ]] && ! called docker'
exec 7>&-

# Writes the crontab of the current user: only in a throwaway container.
if [[ -n "${DEPLOY_TEST_CRON:-}" ]]; then
  setup "--install"
  echo '1 1 * * * other-job' | crontab -
  run --install
  run --install
  check "one line, other jobs kept" '[[ $(crontab -l | grep -c "deploy/auto-deploy.sh") == 1 && $(crontab -l | grep -c other-job) == 1 ]]'
fi

echo
if (( fails )); then echo "$fails failed"; exit 1; fi
echo "all passed"
