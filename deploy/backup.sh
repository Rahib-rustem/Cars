#!/usr/bin/env bash
# Daily Postgres backup: pg_dump (custom format) → /var/backups/avtoline, keep N days,
# then copy off the server to R2 with rclone when BACKUP_RCLONE_TARGET is set.
# Cron (root):  30 3 * * *  /opt/avtoline/deploy/backup.sh >> /var/log/avtoline-backup.log 2>&1
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$REPO_DIR/deploy/.env"
# shellcheck disable=SC1090
set -a; source "$ENV_FILE"; set +a

BACKUP_DIR="/var/backups/avtoline"
KEEP_DAYS="${BACKUP_KEEP_DAYS:-7}"
STAMP="$(date -u +%Y%m%d-%H%M%S)"
FILE="$BACKUP_DIR/db-$STAMP.dump"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

echo "[$(date -u +%FT%TZ)] dumping $DB_NAME → $FILE"
docker compose -f "$REPO_DIR/deploy/docker-compose.yml" --env-file "$ENV_FILE" \
  exec -T postgres pg_dump -U "$DB_USERNAME" -d "$DB_NAME" -Fc > "$FILE.partial"
mv "$FILE.partial" "$FILE"
chmod 600 "$FILE"

# sanity check: the archive must list its contents
docker compose -f "$REPO_DIR/deploy/docker-compose.yml" --env-file "$ENV_FILE" \
  exec -T postgres pg_restore --list < "$FILE" > /dev/null

find "$BACKUP_DIR" -name 'db-*.dump' -mtime +"$KEEP_DAYS" -delete

if [[ -n "${BACKUP_RCLONE_TARGET:-}" ]]; then
  rclone copy "$FILE" "$BACKUP_RCLONE_TARGET/db/" --s3-no-check-bucket
  rclone delete "$BACKUP_RCLONE_TARGET/db/" --min-age "${KEEP_DAYS}d" --s3-no-check-bucket || true
  echo "[$(date -u +%FT%TZ)] uploaded to $BACKUP_RCLONE_TARGET/db/"
else
  echo "[$(date -u +%FT%TZ)] WARNING: BACKUP_RCLONE_TARGET empty — backup stays on this server only"
fi
echo "[$(date -u +%FT%TZ)] done ($(du -h "$FILE" | cut -f1))"
