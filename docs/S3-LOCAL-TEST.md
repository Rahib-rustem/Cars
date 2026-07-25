# Test S3 from localhost

Use a **dev-only** S3 bucket (`cars-media-dev`). Same presign flow as production; only storage changes.

## Quick start (automated)

```bash
aws configure                    # one-time: Access key + Secret + region eu-central-1
npm run s3:setup-dev             # creates bucket, CORS, policy, sets AWS_ENABLED=true in .env.local
npm run s3:verify                # check credentials + bucket access
npm run dev
```

Then create an elan with photos at `http://localhost:3000/elanlar/yarat`.

---

## Manual setup (one time)

Create bucket `cars-media-dev` in `eu-central-1` (or your region).

**CORS** — browser uploads PUT directly to S3:

```bash
aws s3api put-bucket-cors \
  --bucket cars-media-dev \
  --cors-configuration file://infra/aws/s3-cors-dev.json
```

**Public read for dev** — so listing cards can show images (replace `BUCKET_NAME`):

```bash
# Edit infra/aws/s3-bucket-policy-dev-read.json — set BUCKET_NAME
aws s3api put-bucket-policy \
  --bucket cars-media-dev \
  --policy file://infra/aws/s3-bucket-policy-dev-read.json
```

Also disable “Block all public access” for the dev bucket only, or use a CloudFront origin later in prod.

**IAM user** (or local AWS profile) needs at minimum:

- `s3:PutObject`, `s3:DeleteObject`, `s3:GetObject` on `arn:aws:s3:::cars-media-dev/uploads/*`

## 2. Local env

```bash
cp .env.aws-dev.example .env.local
```

Edit `.env.local`:

```env
AWS_ENABLED=true
AWS_REGION=eu-central-1
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
AWS_S3_BUCKET=cars-media-dev
```

Keep Postgres vars as-is (`DB_*`).

## 3. Restart stack

```bash
npm run db:up
npm run dev
```

Backend log should **not** register `LocalMediaController` / local file handler when S3 is on. Presign responses will look like:

```json
{
  "uploadUrl": "https://cars-media-dev.s3.eu-central-1.amazonaws.com/uploads/...",
  "publicUrl": "https://cars-media-dev.s3.eu-central-1.amazonaws.com/uploads/..."
}
```

## 4. Test upload

1. Open `http://localhost:3000/elanlar/yarat`
2. Add photos on step 3 (log in first, or guest flow + OTP at publish)
3. Publish listing
4. Check S3 console: `uploads/{userId}/photos/{uuid}.jpg`
5. Homepage / car card should show the S3 URL

## 5. Switch back to local disk

```bash
cp .env.development.example .env.local
npm run dev
```

Or set `AWS_ENABLED=false` in `.env.local`.

## Troubleshooting

| Symptom | Fix |
|--------|-----|
| Upload fails (CORS in browser console) | Apply `s3-cors-dev.json`; include your frontend origin |
| Upload OK, image broken in UI | Apply bucket read policy on `uploads/*` |
| Still saves to `./data/uploads` | Restart backend after `.env.local` change; dev profile must read `AWS_ENABLED` |
| 403 on presign | JWT + BUYER/DEALER role; restart backend after permission changes |
