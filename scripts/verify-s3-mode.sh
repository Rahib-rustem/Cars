#!/usr/bin/env bash
# Quick check: is backend configured for S3 and do credentials work?
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ -f .env.local ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env.local
  set +a
fi

echo "AWS_ENABLED=${AWS_ENABLED:-false}"
echo "AWS_S3_BUCKET=${AWS_S3_BUCKET:-<unset>}"
echo "AWS_REGION=${AWS_REGION:-<unset>}"

if [[ "${AWS_ENABLED:-false}" != "true" ]]; then
  echo "S3 mode OFF — using local disk (./data/uploads)"
  echo "Run: npm run s3:setup-dev  (after aws configure)"
  exit 0
fi

if aws sts get-caller-identity --region "${AWS_REGION:-eu-central-1}" 2>/dev/null; then
  echo "AWS credentials: OK"
  aws s3 ls "s3://${AWS_S3_BUCKET:-cars-media-dev}/" --region "${AWS_REGION:-eu-central-1}" 2>/dev/null && echo "Bucket access: OK" || echo "Bucket access: FAILED (check bucket name / IAM)"
else
  echo "AWS credentials: MISSING — run aws configure or add keys to .env.local"
  exit 1
fi
