#!/usr/bin/env bash
# Asks for each secret one by one and writes it into deploy/.env (values are not echoed).
# Empty answer = keep the current value. Run on the server as root:
#   bash /opt/avtoline/deploy/set-secrets.sh
set -euo pipefail

# Another file (e.g. the local dev env): ENV_FILE=.env.local bash deploy/set-secrets.sh S3_ENDPOINT ...
ENV_FILE="${ENV_FILE:-$(cd "$(dirname "$0")" && pwd)/.env}"
[[ -f "$ENV_FILE" ]] || { echo "deploy/.env yoxdur"; exit 1; }

ask() { # $1 = variable, $2 = question
  local key="$1" val current
  current="$(grep -E "^${key}=" "$ENV_FILE" | cut -d= -f2- || true)"
  if [[ -n "$current" && "$current" != *"<"* ]]; then status="(indi: DOLU)"; else status="(indi: BOŞ)"; fi
  echo
  echo "── $2 $status"
  read -rsp "   Yapışdırın və Enter basın (keçmək üçün sadəcə Enter): " val; echo
  val="$(printf '%s' "$val" | tr -d '\r' | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
  if [[ -z "$val" ]]; then echo "   keçildi"; return; fi
  local pattern=""
  case "$key" in
    S3_ENDPOINT)          pattern='^https://[0-9a-f]{32}\.(eu\.)?r2\.cloudflarestorage\.com/?$' ;;
    S3_ACCESS_KEY_ID)     pattern='^[0-9a-f]{32}$' ;;
    S3_SECRET_ACCESS_KEY) pattern='^[0-9a-f]{64}$' ;;
  esac
  if [[ -n "$pattern" ]] && ! [[ "$val" =~ $pattern ]]; then
    echo "   ✗ Bu, R2 dəyərinə oxşamır (${#val} simvol). Yazılmadı — yenidən cəhd edin."
    ask "$key" "$2"; return
  fi
  K="$key" V="$val" awk 'BEGIN{k=ENVIRON["K"]; v=ENVIRON["V"]; done=0}
    index($0, k"=")==1 {print k"="v; done=1; next} {print}
    END{if(!done) print k"="v}' "$ENV_FILE" > "$ENV_FILE.tmp"
  chmod 600 "$ENV_FILE.tmp"; mv "$ENV_FILE.tmp" "$ENV_FILE"
  echo "   ✓ yazıldı (${#val} simvol)"
}

echo "Avtoline — sirlərin daxil edilməsi. Yazdığınız ekranda görünməyəcək."
echo "Yapışdırandan sonra \"✓ yazıldı\" özü çıxırsa, əlavə Enter basmayın."

# Only one variable: bash set-secrets.sh S3_SECRET_ACCESS_KEY
if [[ $# -gt 0 ]]; then
  for k in "$@"; do ask "$k" "$k"; done
  exit 0
fi
ask S3_ENDPOINT           "1/8  R2: S3 endpoint (https://....r2.cloudflarestorage.com)"
ask S3_ACCESS_KEY_ID      "2/8  R2: Access Key ID"
ask S3_SECRET_ACCESS_KEY  "3/8  R2: Secret Access Key"
ask AWS_ACCESS_KEY_ID     "4/8  AWS (SMS): AWS_ACCESS_KEY_ID"
ask AWS_SECRET_ACCESS_KEY "5/8  AWS (SMS): AWS_SECRET_ACCESS_KEY"
ask SMTP_USERNAME         "6/8  Zoho mail: SMTP_USERNAME"
ask SMTP_PASSWORD         "7/8  Zoho mail: SMTP_PASSWORD"
ask GEMINI_API_KEY        "8/8  Gemini: GEMINI_API_KEY"
echo
echo "Hazırdır. Claude-a \"env hazırdır\" yazın."
