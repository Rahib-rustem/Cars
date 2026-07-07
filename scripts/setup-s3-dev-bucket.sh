#!/usr/bin/env bash
# One-time setup for cars-media-dev — CORS, public read on uploads/*, .env.local S3 flags.
# Requires: AWS CLI + credentials (aws configure or env vars in .env.local)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUCKET="${AWS_S3_BUCKET:-cars-media-dev}"
REGION="${AWS_REGION:-eu-central-1}"

cd "$ROOT"

if ! command -v aws >/dev/null 2>&1; then
  echo "Install AWS CLI: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html"
  exit 1
fi

# Load keys from .env.local if present (not committed)
if [[ -f .env.local ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env.local
  set +a
fi

echo "Checking AWS credentials..."
if ! aws sts get-caller-identity --region "$REGION" >/dev/null 2>&1; then
  echo "No AWS credentials. Do one of:"
  echo "  1. aws configure"
  echo "  2. Add AWS_ACCESS_KEY_ID + AWS_SECRET_ACCESS_KEY to .env.local"
  exit 1
fi

echo "Using bucket: $BUCKET ($REGION)"

if aws s3api head-bucket --bucket "$BUCKET" --region "$REGION" 2>/dev/null; then
  echo "Bucket already exists."
else
  echo "Creating bucket..."
  if [[ "$REGION" == "us-east-1" ]]; then
    aws s3api create-bucket --bucket "$BUCKET" --region "$REGION"
  else
    aws s3api create-bucket \
      --bucket "$BUCKET" \
      --region "$REGION" \
      --create-bucket-configuration "LocationConstraint=$REGION"
  fi
fi

echo "Applying CORS (localhost PUT uploads)..."
aws s3api put-bucket-cors \
  --bucket "$BUCKET" \
  --region "$REGION" \
  --cors-configuration "file://${ROOT}/infra/aws/s3-cors-dev.json"

echo "Disabling block public access (required for dev read policy)..."
aws s3api put-public-access-block \
  --bucket "$BUCKET" \
  --region "$REGION" \
  --public-access-block-configuration \
  "BlockPublicAcls=false,IgnorePublicAcls=false,BlockPublicPolicy=false,RestrictPublicBuckets=false"

echo "Allowing public read on uploads/* (dev only)..."
POLICY="$(sed "s/BUCKET_NAME/${BUCKET}/g" "${ROOT}/infra/aws/s3-bucket-policy-dev-read.json")"
aws s3api put-bucket-policy --bucket "$BUCKET" --region "$REGION" --policy "$POLICY"

echo "Updating .env.local for S3 mode..."
ENV_FILE="${ROOT}/.env.local"
touch "$ENV_FILE"

upsert_env() {
  local key="$1"
  local val="$2"
  if grep -q "^${key}=" "$ENV_FILE" 2>/dev/null; then
    sed -i '' "s|^${key}=.*|${key}=${val}|" "$ENV_FILE"
  else
    echo "${key}=${val}" >> "$ENV_FILE"
  fi
}

upsert_env AWS_ENABLED true
upsert_env AWS_REGION "$REGION"
upsert_env AWS_S3_BUCKET "$BUCKET"

echo ""
echo "Done. Bucket ready: s3://${BUCKET}/uploads/"
echo ""
echo "Next:"
echo "  1. Ensure AWS_ACCESS_KEY_ID + AWS_SECRET_ACCESS_KEY are in .env.local (or aws configure)"
echo "  2. npm run dev"
echo "  3. Create elan at http://localhost:3000/cars/create with photos"
echo ""
echo "Verify presign returns S3 URL:"
echo "  curl -s -X POST http://localhost:8080/api/media/presign -H 'Authorization: Bearer TOKEN' -H 'Content-Type: application/json' -d '{\"filename\":\"test.jpg\",\"contentType\":\"image/jpeg\",\"mediaType\":\"IMAGE\",\"fileSize\":1000}'"
