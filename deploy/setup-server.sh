#!/usr/bin/env bash
# One-time setup of a fresh Ubuntu 24.04 VPS for Avtoline. Run as root:
#   bash deploy/setup-server.sh
# Installs Docker (official apt repo), firewall, swap, automatic security updates, fail2ban,
# rclone, and the daily DB backup cron. Safe to re-run.
set -euo pipefail

if [[ $EUID -ne 0 ]]; then echo "run as root"; exit 1; fi
REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"

echo "== packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get upgrade -y
apt-get install -y ca-certificates curl gnupg ufw fail2ban unattended-upgrades git

# rclone from upstream: Ubuntu's package (1.60) gets "501 NotImplemented" on R2 uploads.
if ! rclone version 2>/dev/null | head -1 | grep -qE 'v1\.(6[5-9]|[7-9][0-9])'; then
  curl -fsSL -o /tmp/rclone.deb https://downloads.rclone.org/rclone-current-linux-amd64.deb
  dpkg -i /tmp/rclone.deb && rm -f /tmp/rclone.deb
fi

echo "== docker (official repository)"
if ! command -v docker >/dev/null; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker

# keep container logs from filling the disk
mkdir -p /etc/docker
if [[ ! -f /etc/docker/daemon.json ]]; then
  cat > /etc/docker/daemon.json <<'JSON'
{ "log-driver": "json-file", "log-opts": { "max-size": "20m", "max-file": "5" } }
JSON
  systemctl restart docker
fi

echo "== swap (safety net for video processing / builds)"
if ! swapon --show | grep -q .; then
  fallocate -l 4G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  sysctl -w vm.swappiness=10
  echo 'vm.swappiness=10' > /etc/sysctl.d/99-swappiness.conf
fi

echo "== firewall: SSH + HTTP/HTTPS only"
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "== automatic security updates + fail2ban (SSH brute force)"
dpkg-reconfigure -f noninteractive unattended-upgrades
systemctl enable --now fail2ban

echo "== cron: daily DB backup (03:30 UTC) + autoheal (every minute)"
chmod +x "$REPO_DIR/deploy/backup.sh" "$REPO_DIR/deploy/autoheal.sh"
BACKUP_LINE="30 3 * * * $REPO_DIR/deploy/backup.sh >> /var/log/avtoline-backup.log 2>&1"
HEAL_LINE="* * * * * $REPO_DIR/deploy/autoheal.sh >> /var/log/avtoline-autoheal.log 2>&1"
# "|| true": on a fresh server there is no crontab yet, and grep on empty input exits 1
( { crontab -l 2>/dev/null | grep -v -e 'deploy/backup.sh' -e 'deploy/autoheal.sh' ; } || true ; echo "$BACKUP_LINE" ; echo "$HEAL_LINE" ) | crontab -

# keep the cron logs small
cat > /etc/logrotate.d/avtoline <<'ROT'
/var/log/avtoline-*.log {
  weekly
  rotate 4
  compress
  missingok
  notifempty
}
ROT

echo
echo "Done. Next: fill $REPO_DIR/deploy/.env, put the Cloudflare origin cert in $REPO_DIR/deploy/certs/,"
echo "then: docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build"
echo "When the site answers: bash deploy/auto-deploy.sh --install   (every push to main then goes live)"
echo "Note: Docker publishes 80/443 itself; ufw does not filter published container ports."
