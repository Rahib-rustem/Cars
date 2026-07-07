# Task: Media API

> Ref: `docs/MEDIA.md`, `docs/BACKEND.md` — CarMedia entity
> Estimated time: 2–3 hours

---

## 1. Existing Foundation

The `CarMedia` entity and `MediaController` already exist. These tasks extend them.

- [ ] Confirm existing endpoints: `POST /api/cars/{id}/media` (multipart) and `DELETE`
- [ ] Confirm `CarMedia` has: `id`, `url`, `s3Key`, `mediaType`, `isPrimary`, `displayOrder`, `fileSizeBytes`, `contentType`
- [ ] Plan: replace direct multipart upload with pre-signed URL flow

---

## 2. Database Migration

- [ ] `V6__add_video_processing_status.sql`:
  ```sql
  ALTER TABLE car_media
    ADD COLUMN IF NOT EXISTS processing_status VARCHAR(20),
    ADD COLUMN IF NOT EXISTS thumbnail_url     VARCHAR(500),
    ADD COLUMN IF NOT EXISTS hls_url          VARCHAR(500),
    ADD COLUMN IF NOT EXISTS upload_id        VARCHAR(255);
  ```
- [ ] Add `VideoProcessingStatus` enum to Java: `PENDING`, `PROCESSING`, `READY`, `FAILED`
- [ ] Add corresponding fields to `CarMedia` entity

---

## 3. Pre-signed URL Flow

### `PresignRequest` DTO
- [ ] `filename`, `contentType`, `fileSize`, `isPrimary` (boolean)

### `PresignResponse` DTO
- [ ] `mediaId` (Long), `uploadUrl` (String), `s3Key` (String), `expiresIn` (int, seconds)

### `ConfirmUploadRequest` DTO
- [ ] `mediaId` (Long)

### `MediaController` — new endpoints

```
POST   /api/cars/{carId}/media/presign     → getPresignedUrl()
POST   /api/cars/{carId}/media/confirm     → confirmUpload()
DELETE /api/cars/{carId}/media/{mediaId}   → deleteMedia()
PATCH  /api/cars/{carId}/media/order       → reorderMedia()
PATCH  /api/cars/{carId}/media/{mediaId}/primary → setPrimary()
GET    /api/media/{mediaId}/status         → getVideoProcessingStatus()
POST   /api/media/{mediaId}/processed      → videoProcessingWebhook() [internal — no auth]
```

---

## 4. `MediaService` Extensions

### `getPresignedUrl()`
- [ ] Validate: allowed content type (image/jpeg, image/png, image/webp)
- [ ] Validate: max file size (10MB for images, 200MB for videos)
- [ ] Validate: max media count per car (20 images + 1 video)
- [ ] Generate S3 key: `cars/{carId}/photos/{uuid}.{ext}`
- [ ] Create `CarMedia` record with `url=null` (pending confirm)
- [ ] Generate pre-signed PUT URL via AWS SDK, TTL=15 minutes
- [ ] Return `PresignResponse`

### `confirmUpload()`
- [ ] Find `CarMedia` by `mediaId`
- [ ] Set `url = CDN_URL + "/" + s3Key`
- [ ] If `isPrimary=true`: clear primary on other media first
- [ ] If no primary exists: auto-set this one as primary
- [ ] Save and return `CarMediaResponse`

### `deleteMedia()`
- [ ] Verify car ownership (dealer can only delete own cars)
- [ ] Delete from S3
- [ ] Invalidate CloudFront cache
- [ ] If was primary: promote next image to primary
- [ ] Delete `CarMedia` record

### `reorderMedia()`
- [ ] Accepts `List<{mediaId, displayOrder}>`
- [ ] Batch update `display_order` for all

### `videoProcessingWebhook()`
- [ ] Called by Lambda after HLS processing completes
- [ ] Set `processingStatus=READY`, `hlsUrl`, `thumbnailUrl`
- [ ] Notify dealer: "Your video is ready"

---

## 5. S3 Config Updates

- [ ] Confirm `S3Config.java` is wired (already exists)
- [ ] Add `S3Presigner` bean to config
- [ ] Add CORS configuration on the S3 bucket to allow browser PUT:
  ```json
  [{
    "AllowedOrigins": ["https://carsplatform.com", "http://localhost:3000"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["Content-Type"],
    "MaxAgeSeconds": 3000
  }]
  ```

---

## 6. Verify

- [ ] Dealer can get pre-signed URL → upload image directly to S3 → confirm → image appears on listing
- [ ] Uploading same image type twice: both stored
- [ ] Uploading > 20 images: 400 error returned
- [ ] Deleting primary image: next image becomes primary automatically
- [ ] Reorder: `displayOrder` updated correctly in DB
