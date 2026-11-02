# Media Upload & Delivery Guide

> **Aktual həqiqət: [`docs/flows/media/FLOW.md`](flows/media/FLOW.md)** (koddan yoxlanmış axın) və
> [`docs/flows/media/CASES.md`](flows/media/CASES.md) (bütün hallar + testlər). Bu fayl ilkin **dizayn qeydidir**;
> ziddiyyət olarsa FLOW.md düzdür. 2026-10-25 yoxlamasında bu sənəddə **kodla uyğun olmayanlar** (əvvəl → indi):
>
> | Bu faylda yazılan | Kodda olan |
> |---|---|
> | Video TUS / multipart ilə, Lambda + MediaConvert → HLS, thumbnail | Video da presign → bir PUT → confirm; serverdə ffmpeg ilə H.264 ≤ 720p sıxma və istəyə bağlı kəsmə (`VideoCompressor`); HLS, Lambda, thumbnail **yoxdur** |
> | `POST /api/cars/{carId}/media/presign|confirm`, `mediaId`, `video/initiate|part|complete`, `PATCH …/order`, `…/primary`, `GET /api/media/{id}/status`, webhook | `POST /api/media/draft|presign|confirm|import-url`, `PUT /api/media/local/**` (dev), mobil `/api/mobile/v1/media/draft|photos|presign|confirm|discard` (2026-11-02-dən qonaq da, `draftId` ilə); sıra və əsas şəkil elan yaradılarkən `imageUrls` sırası ilə; köhnə yalnız `POST/DELETE /api/cars/{carId}/media` |
> | Açar `cars/{carId}/photos|thumbs|videos|hls/…`, `dealers/{id}/logo`, `users/{id}/avatar` | `uploads/{userId}/{photos|videos|documents}/…`, qonaq `uploads/draft-{uuid}/…`; köhnə `cars/{carId}/{uuid}` |
> | Confirm DB sətri yaradır | confirm heç bir sətir yazmır; `car_media` yalnız elan yaradılarkən (`CarService.attachMedia`) |
> | Hər şey CloudFront-dan, S3 bağlıdır, silmədə invalidation | `app.media.cdn-base-url` istəyə bağlıdır, yoxdursa birbaşa S3 URL; CloudFront invalidation kodu yoxdur; bucket siyasəti koddan görünmür (yoxlanmayıb) |
> | Şəkillər WebP-yə çevrilir, thumbnail-lar yaradılır | confirm-də JPEG ≤ 1024 px, ≤ 250 KB (EXIF düzəlişi); dərcdə su nişanı; thumbnail yoxdur |
> | §13: yalnız tip + ölçü yoxlanır, maks. **20** şəkil, logo 2 MB, avatar | Tip + ölçü + magic bytes + qısa kənar ≥ 640 / uzun ≤ 10 000 / ≤ 40 MP + bulanıq/çərçivə/skrinşot; **3–25** şəkil; video 5–90 s (kəsmə ilə 600 s mənbə), ≤ 200 MB; logo qısa kənar ≥ 120 (10 MB); avatar yükləməsi yoxdur — `ListingMediaLimits` (dəyişməz) |
> | DEALER-only yükləmə | daxil olmuş hər rol və qonaq (draft) yükləyə bilər |
>
> Aşağıdakı mətn tarixçə üçün saxlanılır.

> Complete guide for handling images and videos in the Cars Sale Platform.
> Covers TUS resumable upload, pre-signed URLs, HLS video streaming, image optimization, and the full upload UX.

---

## Table of Contents

1. [Media Architecture Overview](#1-media-architecture-overview)
2. [Image Upload — Pre-signed URL Flow](#2-image-upload--pre-signed-url-flow)
3. [Video Upload — TUS Resumable Protocol](#3-video-upload--tus-resumable-protocol)
4. [Video Processing Pipeline](#4-video-processing-pipeline)
5. [HLS Video Streaming](#5-hls-video-streaming)
6. [S3 Storage Structure](#6-s3-storage-structure)
7. [CloudFront Delivery](#7-cloudfront-delivery)
8. [Backend — Media API](#8-backend--media-api)
9. [Frontend — Image Upload Component](#9-frontend--image-upload-component)
10. [Frontend — Video Upload Component](#10-frontend--video-upload-component)
11. [Frontend — Image Gallery](#11-frontend--image-gallery)
12. [Frontend — Video Player](#12-frontend--video-player)
13. [Validation Rules](#13-validation-rules)
14. [Image Optimization](#14-image-optimization)
15. [TODO Tasks](#15-todo-tasks)

---

## 1. Media Architecture Overview

```
┌──────────────────────────────────────────────────────────────┐
│                         Browser                              │
│                                                              │
│  Image Upload                Video Upload                    │
│  ─────────────               ───────────────────            │
│  1. Get pre-signed URL       1. Use TUS protocol             │
│  2. PUT directly to S3       2. Resumable chunks             │
│  3. Confirm to backend       3. Resume if interrupted        │
└──────────────────┬───────────────────────┬───────────────────┘
                   │ (direct upload)       │ (TUS chunks)
                   ▼                       ▼
┌──────────────────────────────────────────────────────────────┐
│                      AWS S3 Bucket                           │
│                    (cars-media-prod)                         │
│                                                              │
│  cars/{carId}/photos/    ← Original images                   │
│  cars/{carId}/thumbs/    ← Generated thumbnails              │
│  cars/{carId}/videos/    ← Uploaded video (original)         │
│  cars/{carId}/hls/       ← HLS segments (processed)         │
│  dealers/{dealerId}/     ← Dealer logos                      │
└──────────────────┬───────────────────────────────────────────┘
                   │
          Lambda triggers on upload
                   │
┌──────────────────▼───────────────────────────────────────────┐
│                  AWS Lambda (video processing)                │
│                  ← triggers on new video upload              │
│                                                              │
│  1. Transcode to HLS (via AWS Elemental MediaConvert)        │
│  2. Generate thumbnail                                       │
│  3. Store HLS segments + thumbnail in S3                     │
│  4. Call backend webhook: POST /api/media/{id}/processed     │
└──────────────────────────────────────────────────────────────┘
                   │
┌──────────────────▼───────────────────────────────────────────┐
│                    CloudFront CDN                            │
│                                                              │
│  https://media.carsplatform.com/cars/123/photos/img.webp     │
│  https://media.carsplatform.com/cars/123/hls/video.m3u8      │
└──────────────────────────────────────────────────────────────┘
```

### Key Principles

- **Files never go through the backend server.** Images upload directly to S3 via pre-signed URL. Videos upload via TUS directly to S3.
- **Videos are processed asynchronously.** The user uploads the raw file, then a Lambda processes it to HLS in the background.
- **All media is served via CloudFront**, never directly from S3 (S3 is private).
- **TUS enables resumable uploads.** A 200MB video upload interrupted at 80% can resume from where it stopped — not restart.

---

## 2. Image Upload — Pre-signed URL Flow

### Why Pre-signed URLs?

Without pre-signed URLs:
```
Browser → POST /api/cars/123/media (multipart, 10MB image) → Backend → S3
```
The image goes through your backend server, consuming bandwidth and CPU twice.

With pre-signed URLs:
```
Browser → POST /api/cars/123/media/presign → Backend (generates URL, no file)
Browser → PUT https://s3.amazonaws.com/... (10MB goes directly to S3)
Browser → POST /api/cars/123/media/confirm (just metadata)
```
The file goes straight to S3. Your backend only handles small JSON requests.

### Step-by-Step Flow

```
Step 1: Frontend requests a pre-signed URL

  POST /api/cars/{carId}/media/presign
  Body: {
    "filename": "car-front.jpg",
    "contentType": "image/jpeg",
    "fileSize": 2048000,
    "isPrimary": true
  }

  Response: {
    "mediaId": 45,
    "uploadUrl": "https://cars-media-prod.s3.eu-central-1.amazonaws.com/cars/123/photos/a1b2c3.jpg?X-Amz-...",
    "s3Key": "cars/123/photos/a1b2c3.jpg",
    "expiresIn": 900   // 15 minutes
  }

─────────────────────────────────────────────────────────────────

Step 2: Frontend uploads file directly to S3

  PUT https://cars-media-prod.s3.eu-central-1.amazonaws.com/cars/123/photos/a1b2c3.jpg?X-Amz-...
  Headers: Content-Type: image/jpeg
  Body: [raw file bytes]

  Response: HTTP 200 OK (from S3 directly)

─────────────────────────────────────────────────────────────────

Step 3: Frontend confirms upload to backend

  POST /api/cars/{carId}/media/confirm
  Body: { "mediaId": 45 }

  Response: {
    "id": 45,
    "url": "https://media.carsplatform.com/cars/123/photos/a1b2c3.jpg",
    "s3Key": "cars/123/photos/a1b2c3.jpg",
    "mediaType": "IMAGE",
    "isPrimary": true,
    "displayOrder": 1
  }
```

---

## 3. Video Upload — TUS Resumable Protocol

### Why TUS?

Car videos can be 100–200MB. Regular HTTP uploads fail if:
- Network drops mid-upload
- User closes the tab
- Mobile connection switches from WiFi to cellular

TUS (resumable upload protocol) splits the file into chunks and tracks progress server-side. If interrupted, the upload resumes from the last successfully uploaded chunk — not from the beginning.

### TUS Protocol Basics

```
1. CREATE: Tell the server "I'm about to upload a 180MB video"
   POST /api/uploads/tus
   Headers: Upload-Length: 188743680
   Response: 201 Created, Location: /api/uploads/tus/abc123

2. UPLOAD chunks: Send 5MB at a time
   PATCH /api/uploads/tus/abc123
   Headers: Upload-Offset: 0, Content-Length: 5242880
   Response: 204 No Content, Upload-Offset: 5242880

3. RESUME: If interrupted, check where we left off
   HEAD /api/uploads/tus/abc123
   Response: Upload-Offset: 52428800  (10 chunks uploaded)
   
   Then continue from offset 52428800

4. COMPLETE: All chunks uploaded, server has the full file
```

### TUS Server in Spring Boot

Spring Boot doesn't have a built-in TUS server. The recommended approach for production is to use **AWS S3 multipart upload** directly, which provides the same resumable behavior.

Alternatively, a Node.js TUS server (`@tus/server`) can be added as a separate microservice, or deployed as a Lambda.

#### Option A (Simpler): AWS S3 Multipart Upload directly

```java
// MediaService.java — Server-side managed S3 multipart
@Service
public class MediaService {

    @Autowired
    private S3Client s3Client;

    @Value("${app.aws.s3.bucket-name}")
    private String bucket;

    /**
     * Initiate a multipart upload. Returns an uploadId.
     * Frontend calls this before starting upload.
     */
    public String initiateMultipartUpload(String s3Key, String contentType) {
        CreateMultipartUploadRequest request = CreateMultipartUploadRequest.builder()
            .bucket(bucket)
            .key(s3Key)
            .contentType(contentType)
            .build();

        return s3Client.createMultipartUpload(request).uploadId();
    }

    /**
     * Generate a pre-signed URL for one part of a multipart upload.
     * Frontend uses this URL to PUT a single chunk.
     */
    public String getPartUploadUrl(String s3Key, String uploadId, int partNumber) {
        UploadPartRequest request = UploadPartRequest.builder()
            .bucket(bucket)
            .key(s3Key)
            .uploadId(uploadId)
            .partNumber(partNumber)
            .build();

        S3Presigner presigner = S3Presigner.create();
        return presigner.presignUploadPart(
            UploadPartPresignRequest.builder()
                .signatureDuration(Duration.ofMinutes(60))
                .uploadPartRequest(request)
                .build()
        ).url().toString();
    }

    /**
     * Complete the multipart upload after all parts are uploaded.
     */
    public void completeMultipartUpload(String s3Key, String uploadId,
                                        List<CompletedPart> parts) {
        CompletedMultipartUpload completedUpload = CompletedMultipartUpload.builder()
            .parts(parts)
            .build();

        s3Client.completeMultipartUpload(
            CompleteMultipartUploadRequest.builder()
                .bucket(bucket)
                .key(s3Key)
                .uploadId(uploadId)
                .multipartUpload(completedUpload)
                .build()
        );
    }
}
```

#### Option B (Full TUS): Integrate tus-java-server library

```xml
<dependency>
    <groupId>me.desair.tus</groupId>
    <artifactId>tus-java-server</artifactId>
    <version>1.0.0-3.0</version>
</dependency>
```

```java
@RestController
@RequestMapping("/api/uploads/tus")
public class TusUploadController {

    @Autowired
    private TusFileUploadService tusService;

    @RequestMapping(method = {RequestMethod.POST, RequestMethod.PATCH, RequestMethod.HEAD, RequestMethod.DELETE, RequestMethod.GET})
    public ResponseEntity<Void> upload(HttpServletRequest request, HttpServletResponse response) throws Exception {
        tusService.process(request, response);
        return ResponseEntity.status(response.getStatus()).build();
    }
}
```

---

## 4. Video Processing Pipeline

Once a video file is uploaded to S3, it needs to be processed into HLS format for streaming. Raw MP4 files served directly are inefficient — HLS allows adaptive bitrate streaming (quality adjusts to network speed).

### Processing Trigger

An S3 event notification triggers a Lambda function when a new video lands in the `cars/{carId}/videos/` prefix:

```json
// S3 Event Notification Configuration
{
  "LambdaFunctionConfigurations": [
    {
      "LambdaFunctionArn": "arn:aws:lambda:...:function:process-car-video",
      "Events": ["s3:ObjectCreated:*"],
      "Filter": {
        "Key": {
          "FilterRules": [
            { "Name": "prefix", "Value": "cars/" },
            { "Name": "suffix", "Value": ".mp4" }
          ]
        }
      }
    }
  ]
}
```

### Lambda Processing Steps

```javascript
// Lambda function (Node.js)
exports.handler = async (event) => {
  const s3Event = event.Records[0].s3
  const bucket = s3Event.bucket.name
  const videoKey = s3Event.object.key  // e.g. "cars/123/videos/a1b2c3.mp4"

  // Extract carId from key
  const carId = videoKey.split('/')[1]
  const mediaId = extractMediaIdFromKey(videoKey)

  // 1. Notify backend: video is being processed
  await axios.patch(`${API_URL}/api/media/${mediaId}/processing-started`)

  // 2. Submit to AWS Elemental MediaConvert for HLS transcoding
  const jobId = await submitMediaConvertJob({
    inputKey: videoKey,
    outputPrefix: `cars/${carId}/hls/`,
    thumbnailKey: `cars/${carId}/thumbs/${mediaId}.jpg`,
  })

  // 3. MediaConvert will invoke another Lambda on completion
  // That Lambda will call: POST /api/media/{mediaId}/processed
}
```

### MediaConvert Job Configuration

```json
{
  "OutputGroups": [
    {
      "Name": "HLS Group",
      "OutputGroupSettings": {
        "Type": "HLS_GROUP_SETTINGS",
        "HlsGroupSettings": {
          "Destination": "s3://cars-media-prod/cars/123/hls/",
          "SegmentLength": 6,
          "MinSegmentLength": 0
        }
      },
      "Outputs": [
        {
          "NameModifier": "_1080p",
          "VideoDescription": { "Width": 1920, "Height": 1080, "CodecSettings": { "Codec": "H_264" } },
          "AudioDescriptions": [{ "CodecSettings": { "Codec": "AAC" } }]
        },
        {
          "NameModifier": "_720p",
          "VideoDescription": { "Width": 1280, "Height": 720 }
        },
        {
          "NameModifier": "_480p",
          "VideoDescription": { "Width": 854, "Height": 480 }
        }
      ]
    }
  ]
}
```

The output structure in S3:
```
cars/123/hls/
├── index.m3u8          ← Master playlist (lists all quality levels)
├── index_1080p.m3u8    ← 1080p playlist
├── index_720p.m3u8     ← 720p playlist
├── index_480p.m3u8     ← 480p playlist
├── index_1080p_00001.ts
├── index_1080p_00002.ts
├── ...
```

### Video Processing Status

The `CarMedia` entity tracks video processing state:

```java
public enum VideoProcessingStatus {
    PENDING,       // Video uploaded, not yet processed
    PROCESSING,    // Lambda is transcoding
    READY,         // HLS is available, ready to stream
    FAILED         // Processing failed
}
```

Frontend polls `GET /api/media/{mediaId}/status` every 5 seconds until `READY` or `FAILED`.

---

## 5. HLS Video Streaming

HLS (HTTP Live Streaming) is the standard for web video streaming. It enables:
- **Adaptive bitrate** — switches quality based on network speed
- **Fast start** — video begins playing before full download
- **Seeking** — jump to any point instantly

### Frontend — HLS.js Player

`hls.js` is a JavaScript library that plays HLS streams in browsers that don't natively support HLS (Chrome, Firefox). Safari supports HLS natively.

```typescript
// VideoPlayer.tsx
import Hls from 'hls.js'
import { useRef, useEffect } from 'react'

interface VideoPlayerProps {
  hlsUrl: string           // https://media.carsplatform.com/cars/123/hls/index.m3u8
  thumbnailUrl?: string    // Poster image shown before play
  autoPlay?: boolean
}

export function VideoPlayer({ hlsUrl, thumbnailUrl, autoPlay = false }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    if (Hls.isSupported()) {
      // Chrome, Firefox — use hls.js
      const hls = new Hls({
        enableWorker: true,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        startLevel: -1,         // Start at auto quality
        abrEwmaDefaultEstimate: 5000000,  // Start with 5Mbps estimate
      })

      hls.loadSource(hlsUrl)
      hls.attachMedia(video)

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (autoPlay) video.play()
      })

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad()  // Try to recover
              break
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError()
              break
            default:
              hls.destroy()
          }
        }
      })

      hlsRef.current = hls
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Safari — native HLS support
      video.src = hlsUrl
    }

    return () => {
      hlsRef.current?.destroy()
    }
  }, [hlsUrl, autoPlay])

  return (
    <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
      <video
        ref={videoRef}
        controls
        poster={thumbnailUrl}
        className="w-full h-full"
        playsInline
        preload="metadata"
      />
    </div>
  )
}
```

---

## 6. S3 Storage Structure

```
cars-media-prod/
│
├── cars/
│   └── {carId}/
│       ├── photos/
│       │   ├── {uuid}.jpg         ← Original uploaded image
│       │   └── {uuid}.webp        ← WebP conversion (auto-generated)
│       ├── thumbs/
│       │   ├── {uuid}_sm.webp     ← Small thumbnail (400×300)
│       │   └── {uuid}_md.webp     ← Medium thumbnail (800×600)
│       ├── videos/
│       │   └── {uuid}.mp4         ← Original uploaded video
│       └── hls/
│           ├── {uuid}.m3u8        ← Master HLS playlist
│           ├── {uuid}_1080p.m3u8  ← Quality playlists
│           ├── {uuid}_720p.m3u8
│           ├── {uuid}_480p.m3u8
│           └── {uuid}_*.ts        ← HLS segments
│
├── dealers/
│   └── {dealerId}/
│       └── logo.{ext}             ← Dealer logo
│
└── users/
    └── {userId}/
        └── avatar.{ext}           ← User avatar
```

### S3 Key Naming Convention

```java
// MediaService.java
private String generateImageKey(Long carId, String extension) {
    return String.format("cars/%d/photos/%s.%s",
        carId, UUID.randomUUID().toString(), extension.toLowerCase());
}

private String generateVideoKey(Long carId) {
    return String.format("cars/%d/videos/%s.mp4", carId, UUID.randomUUID().toString());
}

private String generateHlsPrefix(Long carId, String videoUuid) {
    return String.format("cars/%d/hls/%s", carId, videoUuid);
}

private String generateThumbnailKey(Long carId, String videoUuid, String size) {
    return String.format("cars/%d/thumbs/%s_%s.webp", carId, videoUuid, size);
}
```

---

## 7. CloudFront Delivery

All media is served through CloudFront, never directly from S3. The S3 bucket is private — only CloudFront can access it via Origin Access Control (OAC).

### CDN URL Construction

```typescript
// packages/shared/src/media.ts
export function getMediaUrl(s3Key: string): string {
  const cdnBase = process.env.NEXT_PUBLIC_CDN_URL ?? 'https://media.carsplatform.com'
  return `${cdnBase}/${s3Key}`
}

// Usage
const imageUrl = getMediaUrl('cars/123/photos/abc.jpg')
// → https://media.carsplatform.com/cars/123/photos/abc.jpg

const videoUrl = getMediaUrl('cars/123/hls/abc.m3u8')
// → https://media.carsplatform.com/cars/123/hls/abc.m3u8
```

### CloudFront Cache Settings

| Content Type | Cache TTL | Reason |
|---|---|---|
| `/elanlar/*/photos/*` | 7 days | Images don't change after upload |
| `/elanlar/*/hls/*` | 7 days | HLS segments are immutable |
| `/dealers/*/logo*` | 1 day | Logos rarely change |
| `/users/*/avatar*` | 1 hour | Avatars may be updated |

### Invalidating Cache After Delete

When a media item is deleted, the CloudFront cache must be invalidated:

```java
// MediaService.java
@Autowired
private CloudFrontClient cloudFrontClient;

@Value("${app.aws.cloudfront.distribution-id}")
private String distributionId;

public void deleteMedia(Long mediaId) {
    CarMedia media = carMediaRepository.findById(mediaId).orElseThrow();

    // 1. Delete from S3
    s3Client.deleteObject(DeleteObjectRequest.builder()
        .bucket(bucket)
        .key(media.getS3Key())
        .build());

    // 2. Invalidate CloudFront cache
    cloudFrontClient.createInvalidation(CreateInvalidationRequest.builder()
        .distributionId(distributionId)
        .invalidationBatch(InvalidationBatch.builder()
            .callerReference(UUID.randomUUID().toString())
            .paths(Paths.builder()
                .quantity(1)
                .items("/" + media.getS3Key())
                .build())
            .build())
        .build());

    // 3. Delete from database
    carMediaRepository.delete(media);
}
```

---

## 8. Backend — Media API

### Endpoints

```
POST   /api/cars/{carId}/media/presign        Get pre-signed URL for image
POST   /api/cars/{carId}/media/confirm        Confirm image upload complete
POST   /api/cars/{carId}/media/video/initiate Initiate multipart video upload
POST   /api/cars/{carId}/media/video/part     Get pre-signed URL for one video part
POST   /api/cars/{carId}/media/video/complete Complete multipart video upload
DELETE /api/cars/{carId}/media/{mediaId}      Delete a media item
PATCH  /api/cars/{carId}/media/order          Reorder media (update displayOrder)
PATCH  /api/cars/{carId}/media/{mediaId}/primary Set as primary image
GET    /api/media/{mediaId}/status            Get video processing status
POST   /api/media/{mediaId}/processed         Webhook from Lambda (internal)
```

### `MediaController.java`

```java
@RestController
@RequestMapping("/api/cars/{carId}/media")
@RequiredArgsConstructor
@Slf4j
public class MediaController {

    private final MediaService mediaService;

    @PostMapping("/presign")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<PresignResponse> getPresignedUrl(
            @PathVariable Long carId,
            @Valid @RequestBody PresignRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(mediaService.getPresignedUrl(carId, request, user.getId()));
    }

    @PostMapping("/confirm")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<CarMediaResponse> confirmUpload(
            @PathVariable Long carId,
            @RequestBody ConfirmUploadRequest request) {
        return ResponseEntity.ok(mediaService.confirmUpload(carId, request.getMediaId()));
    }

    @DeleteMapping("/{mediaId}")
    @PreAuthorize("hasAnyRole('DEALER', 'ADMIN')")
    public ResponseEntity<Void> deleteMedia(
            @PathVariable Long carId,
            @PathVariable Long mediaId,
            @AuthenticationPrincipal User user) {
        mediaService.deleteMedia(carId, mediaId, user.getId());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/order")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<Void> reorderMedia(
            @PathVariable Long carId,
            @RequestBody List<MediaOrderItem> order) {
        mediaService.reorderMedia(carId, order);
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/{mediaId}/primary")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<Void> setPrimary(
            @PathVariable Long carId,
            @PathVariable Long mediaId) {
        mediaService.setPrimary(carId, mediaId);
        return ResponseEntity.ok().build();
    }
}
```

---

## 9. Frontend — Image Upload Component

The image upload component handles:
- Drag-and-drop or click-to-browse file selection
- Immediate preview before upload
- Per-file upload progress via XMLHttpRequest
- Reordering via drag-and-drop (`@dnd-kit`)
- Setting the primary image
- Deleting uploaded images

```tsx
// shared/components/ImageUploader/ImageUploader.tsx

interface UploadedImage {
  mediaId: number
  url: string
  s3Key: string
  isPrimary: boolean
  displayOrder: number
  status: 'uploading' | 'done' | 'error'
  progress: number          // 0–100
  file?: File               // Only during upload
}

interface ImageUploaderProps {
  carId: number
  existingMedia: CarMediaResponse[]
  onChange: (media: CarMediaResponse[]) => void
  maxImages?: number
}

export function ImageUploader({ carId, existingMedia, onChange, maxImages = 20 }: ImageUploaderProps) {
  const [images, setImages] = useState<UploadedImage[]>(
    existingMedia.map(m => ({ ...m, status: 'done', progress: 100 }))
  )
  const [isDraggingOver, setIsDraggingOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const canAddMore = images.filter(i => i.status !== 'error').length < maxImages

  const handleFiles = async (files: FileList) => {
    const validFiles = Array.from(files)
      .filter(f => validateImageFile(f))
      .slice(0, maxImages - images.length)

    for (const file of validFiles) {
      await uploadImage(file)
    }
  }

  const uploadImage = async (file: File) => {
    // Create optimistic entry with preview
    const previewUrl = URL.createObjectURL(file)
    const tempId = Date.now()

    setImages(prev => [...prev, {
      mediaId: tempId,
      url: previewUrl,
      s3Key: '',
      isPrimary: images.length === 0,
      displayOrder: images.length,
      status: 'uploading',
      progress: 0,
      file,
    }])

    try {
      // Step 1: Get pre-signed URL
      const { mediaId, uploadUrl, s3Key } = await mediaApi.getPresignedUrl(carId, {
        filename: file.name,
        contentType: file.type,
        fileSize: file.size,
        isPrimary: images.length === 0,
      })

      // Step 2: Upload directly to S3 with progress tracking
      await uploadToS3(uploadUrl, file, (progress) => {
        setImages(prev => prev.map(img =>
          img.mediaId === tempId ? { ...img, progress } : img
        ))
      })

      // Step 3: Confirm upload to backend
      const confirmedMedia = await mediaApi.confirmUpload(carId, mediaId)

      // Step 4: Replace temp entry with confirmed data
      setImages(prev => prev.map(img =>
        img.mediaId === tempId
          ? { ...confirmedMedia, status: 'done', progress: 100 }
          : img
      ))

      URL.revokeObjectURL(previewUrl)  // Clean up blob URL
    } catch (error) {
      setImages(prev => prev.map(img =>
        img.mediaId === tempId ? { ...img, status: 'error' } : img
      ))
      toast.error(`Failed to upload ${file.name}`)
    }
  }

  const handleDelete = async (mediaId: number) => {
    await mediaApi.deleteMedia(carId, mediaId)
    setImages(prev => prev.filter(img => img.mediaId !== mediaId))
  }

  const handleSetPrimary = async (mediaId: number) => {
    await mediaApi.setPrimary(carId, mediaId)
    setImages(prev => prev.map(img => ({
      ...img,
      isPrimary: img.mediaId === mediaId,
    })))
  }

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      {canAddMore && (
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDraggingOver(true) }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setIsDraggingOver(false)
            handleFiles(e.dataTransfer.files)
          }}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors',
            isDraggingOver
              ? 'border-primary-500 bg-primary-50'
              : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
          )}
        >
          <UploadIcon className="w-10 h-10 text-gray-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-gray-700">
            Drop photos here or <span className="text-primary-600">browse</span>
          </p>
          <p className="text-xs text-gray-500 mt-1">
            JPEG, PNG, WebP · max 10MB · up to {maxImages} photos
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => e.target.files && handleFiles(e.target.files)}
          />
        </div>
      )}

      {/* Image grid — sortable */}
      <SortableImageGrid
        images={images}
        onDelete={handleDelete}
        onSetPrimary={handleSetPrimary}
        onReorder={(newOrder) => {
          setImages(newOrder)
          mediaApi.reorderMedia(carId, newOrder.map((img, i) => ({
            mediaId: img.mediaId,
            displayOrder: i
          })))
        }}
      />
    </div>
  )
}

// Upload to S3 with progress
async function uploadToS3(
  presignedUrl: string,
  file: File,
  onProgress: (percent: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        onProgress(Math.round((e.loaded / e.total) * 100))
      }
    })

    xhr.addEventListener('load', () => {
      if (xhr.status === 200) resolve()
      else reject(new Error(`S3 upload failed with status ${xhr.status}`))
    })

    xhr.addEventListener('error', () => reject(new Error('S3 upload network error')))

    xhr.open('PUT', presignedUrl)
    xhr.setRequestHeader('Content-Type', file.type)
    xhr.send(file)
  })
}
```

---

## 10. Frontend — Video Upload Component

```tsx
// shared/components/VideoUploader/VideoUploader.tsx

type VideoUploadState =
  | { status: 'idle' }
  | { status: 'uploading'; progress: number; canPause: boolean }
  | { status: 'processing'; message: string }
  | { status: 'ready'; mediaId: number; thumbnailUrl: string; hlsUrl: string }
  | { status: 'error'; message: string }

export function VideoUploader({ carId, onComplete }: {
  carId: number
  onComplete: (media: CarMediaResponse) => void
}) {
  const [state, setState] = useState<VideoUploadState>({ status: 'idle' })
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = async (file: File) => {
    if (!validateVideoFile(file)) return

    setState({ status: 'uploading', progress: 0, canPause: false })

    try {
      // 1. Initiate multipart upload
      const { uploadId, s3Key, mediaId } = await mediaApi.initiateVideoUpload(carId, {
        filename: file.name,
        fileSize: file.size,
      })

      // 2. Upload in 5MB chunks
      const CHUNK_SIZE = 5 * 1024 * 1024  // 5MB
      const totalChunks = Math.ceil(file.size / CHUNK_SIZE)
      const uploadedParts: { PartNumber: number; ETag: string }[] = []

      for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE
        const end = Math.min(start + CHUNK_SIZE, file.size)
        const chunk = file.slice(start, end)
        const partNumber = i + 1

        // Get pre-signed URL for this part
        const { partUrl } = await mediaApi.getVideoPartUrl(carId, mediaId, {
          uploadId,
          s3Key,
          partNumber,
        })

        // Upload the chunk
        const etag = await uploadChunk(partUrl, chunk, (chunkProgress) => {
          const totalProgress = ((i + chunkProgress / 100) / totalChunks) * 100
          setState({ status: 'uploading', progress: Math.round(totalProgress), canPause: true })
        })

        uploadedParts.push({ PartNumber: partNumber, ETag: etag })
      }

      // 3. Complete multipart upload
      await mediaApi.completeVideoUpload(carId, mediaId, { uploadId, s3Key, parts: uploadedParts })

      // 4. Poll for processing status
      setState({ status: 'processing', message: 'Processing video...' })
      await pollVideoStatus(mediaId)

    } catch (error) {
      setState({ status: 'error', message: extractErrorMessage(error) })
    }
  }

  const pollVideoStatus = async (mediaId: number) => {
    const poll = async () => {
      const { status, thumbnailUrl, hlsUrl } = await mediaApi.getVideoStatus(mediaId)

      if (status === 'READY') {
        const media = await mediaApi.getMedia(mediaId)
        setState({ status: 'ready', mediaId, thumbnailUrl, hlsUrl })
        onComplete(media)
      } else if (status === 'FAILED') {
        setState({ status: 'error', message: 'Video processing failed. Please try again.' })
      } else {
        setTimeout(poll, 5000)  // Poll every 5 seconds
      }
    }
    await poll()
  }

  return (
    <div>
      {state.status === 'idle' && (
        <div
          onClick={() => inputRef.current?.click()}
          className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-primary-400"
        >
          <VideoIcon className="w-10 h-10 text-gray-400 mx-auto mb-3" />
          <p className="text-sm font-medium">Upload a video</p>
          <p className="text-xs text-gray-500 mt-1">MP4, MOV · max 200MB</p>
          <input
            ref={inputRef}
            type="file"
            accept="video/mp4,video/quicktime"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
        </div>
      )}

      {state.status === 'uploading' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span>Uploading video...</span>
            <span className="font-medium">{state.progress}%</span>
          </div>
          <Progress value={state.progress} />
          <p className="text-xs text-gray-500">
            Upload interrupted? Refresh and it will resume automatically.
          </p>
        </div>
      )}

      {state.status === 'processing' && (
        <div className="flex items-center gap-3 p-4 bg-primary-50 rounded-lg">
          <Loading size="sm" />
          <div>
            <p className="font-medium text-primary-900">Processing video</p>
            <p className="text-sm text-primary-700">
              Converting to streaming format. This takes 1–5 minutes.
            </p>
          </div>
        </div>
      )}

      {state.status === 'ready' && (
        <div className="relative rounded-lg overflow-hidden">
          <VideoPlayer hlsUrl={state.hlsUrl} thumbnailUrl={state.thumbnailUrl} />
          <button
            onClick={() => setState({ status: 'idle' })}
            className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1 hover:bg-black/70"
            aria-label="Remove video"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>
      )}

      {state.status === 'error' && (
        <Alert variant="error" title="Upload failed">
          {state.message}
          <Button size="sm" variant="outline" onClick={() => setState({ status: 'idle' })} className="mt-2">
            Try again
          </Button>
        </Alert>
      )}
    </div>
  )
}
```

### `VideoProcessingStatus` — Shown on Car Detail Pages

When a car listing has a video that's still processing (dealer just uploaded it):

```tsx
export function VideoProcessingStatus({ mediaId }: { mediaId: number }) {
  const [status, setStatus] = useState<'PROCESSING' | 'READY' | 'FAILED'>('PROCESSING')

  useEffect(() => {
    const poll = async () => {
      const { status } = await mediaApi.getVideoStatus(mediaId)
      setStatus(status)
      if (status === 'PROCESSING') {
        setTimeout(poll, 10000)  // Check every 10 seconds
      }
    }
    poll()
  }, [mediaId])

  if (status === 'READY') return null  // Video player will render instead

  return (
    <div className="aspect-video bg-gray-900 rounded-lg flex items-center justify-center">
      {status === 'PROCESSING' ? (
        <div className="text-center text-white">
          <Loading variant="white" size="lg" />
          <p className="mt-3">Video is being processed...</p>
          <p className="text-sm text-gray-400 mt-1">Usually ready within 5 minutes</p>
        </div>
      ) : (
        <div className="text-center text-white">
          <AlertCircleIcon className="w-12 h-12 text-error-400 mx-auto" />
          <p className="mt-3">Video processing failed</p>
          <p className="text-sm text-gray-400 mt-1">Please contact support</p>
        </div>
      )}
    </div>
  )
}
```

---

## 11. Frontend — Image Gallery

```tsx
// shared/components/CarGallery.tsx

interface CarGalleryProps {
  images: CarMediaResponse[]   // Images only
  video?: CarMediaResponse     // Video (one per listing)
}

export function CarGallery({ images, video }: CarGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const allMedia = [
    ...images,
    ...(video ? [video] : []),
  ]

  const activeMedia = allMedia[activeIndex]

  return (
    <div className="space-y-3">
      {/* Main viewer */}
      <div className="relative aspect-[16/10] bg-gray-100 rounded-xl overflow-hidden">
        {activeMedia.mediaType === 'IMAGE' ? (
          <Image
            src={activeMedia.url}
            alt="Car photo"
            fill
            className="object-cover cursor-pointer"
            onClick={() => setLightboxOpen(true)}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 70vw, 900px"
            priority={activeIndex === 0}
          />
        ) : (
          activeMedia.processingStatus === 'READY' ? (
            <VideoPlayer hlsUrl={activeMedia.hlsUrl!} thumbnailUrl={activeMedia.thumbnailUrl} />
          ) : (
            <VideoProcessingStatus mediaId={activeMedia.id} />
          )
        )}

        {/* Image counter */}
        <div className="absolute bottom-3 right-3 bg-black/50 text-white text-sm px-2 py-1 rounded-full">
          {activeIndex + 1} / {allMedia.length}
        </div>

        {/* Arrow navigation */}
        {activeIndex > 0 && (
          <button
            onClick={() => setActiveIndex(i => i - 1)}
            className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/40 text-white rounded-full p-2 hover:bg-black/60"
            aria-label="Previous photo"
          >
            <ChevronLeftIcon className="w-5 h-5" />
          </button>
        )}
        {activeIndex < allMedia.length - 1 && (
          <button
            onClick={() => setActiveIndex(i => i + 1)}
            className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/40 text-white rounded-full p-2 hover:bg-black/60"
            aria-label="Next photo"
          >
            <ChevronRightIcon className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Thumbnail strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {allMedia.map((media, index) => (
          <button
            key={media.id}
            onClick={() => setActiveIndex(index)}
            className={cn(
              'flex-shrink-0 w-16 h-12 rounded-lg overflow-hidden border-2 transition-colors',
              activeIndex === index ? 'border-primary-500' : 'border-transparent'
            )}
          >
            {media.mediaType === 'VIDEO' ? (
              <div className="relative w-full h-full bg-gray-900">
                {media.thumbnailUrl && (
                  <Image src={media.thumbnailUrl} alt="" fill className="object-cover" />
                )}
                <PlayIcon className="absolute inset-0 m-auto w-5 h-5 text-white" />
              </div>
            ) : (
              <Image
                src={media.url}
                alt=""
                width={64}
                height={48}
                className="w-full h-full object-cover"
              />
            )}
          </button>
        ))}
      </div>

      {/* Lightbox */}
      {lightboxOpen && activeMedia.mediaType === 'IMAGE' && (
        <Lightbox
          images={images.map(i => i.url)}
          activeIndex={activeIndex}
          onClose={() => setLightboxOpen(false)}
          onNavigate={setActiveIndex}
        />
      )}
    </div>
  )
}
```

---

## 12. Frontend — Video Player

See section 5 for the full `VideoPlayer` implementation using `hls.js`.

### Usage in Car Detail Page

```tsx
// In car detail page
{car.video && car.video.processingStatus === 'READY' ? (
  <VideoPlayer
    hlsUrl={car.video.hlsUrl}
    thumbnailUrl={car.video.thumbnailUrl}
  />
) : car.video ? (
  <VideoProcessingStatus mediaId={car.video.id} />
) : null}
```

---

## 13. Validation Rules

### Image Validation

```typescript
// shared/utils/fileValidation.ts
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_IMAGE_SIZE = 10 * 1024 * 1024  // 10MB

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { valid: false, error: 'Only JPEG, PNG, and WebP images are allowed' }
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return { valid: false, error: `Image is too large. Maximum size is 10MB (yours: ${formatFileSize(file.size)})` }
  }
  return { valid: true }
}
```

### Video Validation

```typescript
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/quicktime']
const MAX_VIDEO_SIZE = 200 * 1024 * 1024  // 200MB

export function validateVideoFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
    return { valid: false, error: 'Only MP4 and MOV videos are allowed' }
  }
  if (file.size > MAX_VIDEO_SIZE) {
    return { valid: false, error: `Video is too large. Maximum size is 200MB (yours: ${formatFileSize(file.size)})` }
  }
  return { valid: true }
}
```

### Server-Side Validation (Spring Boot)

```java
@PostMapping("/presign")
public ResponseEntity<PresignResponse> getPresignedUrl(
        @PathVariable Long carId,
        @Valid @RequestBody PresignRequest request) {

    // Content type whitelist
    Set<String> allowedImageTypes = Set.of("image/jpeg", "image/png", "image/webp");
    if (!allowedImageTypes.contains(request.getContentType())) {
        throw new IllegalArgumentException("Invalid content type: " + request.getContentType());
    }

    // File size limit
    if (request.getFileSize() > 10 * 1024 * 1024) {
        throw new IllegalArgumentException("File size exceeds 10MB limit");
    }

    // Max media count check
    int currentCount = carMediaRepository.countByCarId(carId);
    if (currentCount >= 20) {
        throw new IllegalStateException("Maximum of 20 images per listing");
    }

    return ResponseEntity.ok(mediaService.getPresignedUrl(carId, request, userId));
}
```

### Summary Table

| Type | Allowed Formats | Max Size | Max Count |
|---|---|---|---|
| Images | JPEG, PNG, WebP | 10MB | 20 per listing |
| Videos | MP4, MOV | 200MB | 1 per listing |
| Dealer Logo | JPEG, PNG, WebP | 2MB | 1 per dealer |
| User Avatar | JPEG, PNG, WebP | 2MB | 1 per user |

---

## 14. Image Optimization

### Next.js `next/image` for Display

Always use `<Image>` from `next/image` for displaying images. It provides:
- Automatic WebP conversion
- Responsive sizes via `sizes` prop
- Lazy loading by default
- Prevents layout shift (reserves space)

```tsx
// ✅ Correct
import Image from 'next/image'

<Image
  src={car.primaryImageUrl}
  alt={`${car.year} ${car.make} ${car.model}`}
  fill
  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
  className="object-cover"
  priority={isAboveFold}   // true for the first image on the page
/>

// ❌ Wrong — no optimization
<img src={car.primaryImageUrl} alt="car" />
```

### `OptimizedImage` Component

A wrapper around `next/image` with sensible defaults:

```tsx
// shared/components/OptimizedImage.tsx
interface OptimizedImageProps {
  src: string
  alt: string
  aspect?: 'car' | 'square' | 'wide'   // Common aspect ratios
  priority?: boolean
  className?: string
}

const aspectClasses = {
  car:    'aspect-[16/10]',    // 1.6:1 — car photos
  square: 'aspect-square',     // 1:1 — dealer logos, avatars
  wide:   'aspect-video',      // 16:9 — hero images
}

export function OptimizedImage({ src, alt, aspect = 'car', priority, className }: OptimizedImageProps) {
  return (
    <div className={cn('relative overflow-hidden bg-gray-100', aspectClasses[aspect], className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className="object-cover"
        priority={priority}
      />
    </div>
  )
}
```

### S3 Image Resizing

For future optimization, configure a Lambda@Edge or CloudFront Function to resize images on-the-fly based on URL parameters:

```
Original:    https://media.carsplatform.com/cars/123/photos/abc.jpg
Thumbnail:   https://media.carsplatform.com/cars/123/photos/abc.jpg?w=400&h=300&fit=cover
Card image:  https://media.carsplatform.com/cars/123/photos/abc.jpg?w=800&h=500&fit=cover
```

This eliminates the need to pre-generate thumbnails — sizes are generated on demand and cached at the CDN level.

---

## 15. TODO Tasks

### Backend — Media
- [ ] Implement `MediaController` with all endpoints
- [ ] Implement `MediaService` — pre-signed URL generation
- [ ] Implement S3 multipart upload (for videos)
- [ ] Create `V2__add_video_processing_status.sql` migration
- [ ] Implement delete with CloudFront cache invalidation
- [ ] Implement reorder endpoint
- [ ] Implement set-primary endpoint
- [ ] Create webhook endpoint `/api/media/{id}/processed`

### AWS — Infrastructure
- [ ] Configure S3 event notification → Lambda trigger on video upload
- [ ] Write Lambda function: video processing with MediaConvert
- [ ] Configure MediaConvert job template (HLS output)
- [ ] Configure S3 CORS policy (allow PUT from browser)
- [ ] Configure CloudFront cache policies per content type

### Frontend — Image Upload
- [ ] Implement `ImageUploader` with drag-and-drop
- [ ] Implement `uploadToS3` with progress tracking
- [ ] Implement `SortableImageGrid` with `@dnd-kit`
- [ ] Implement primary image selection UI
- [ ] Implement delete with confirmation

### Frontend — Video Upload
- [ ] Implement `VideoUploader` with multipart chunked upload
- [ ] Implement `VideoProcessingStatus` polling component
- [ ] Implement `VideoPlayer` with HLS.js

### Frontend — Gallery
- [ ] Implement `CarGallery` with thumbnail strip
- [ ] Implement keyboard navigation (←/→)
- [ ] Implement `Lightbox` for full-screen photos
- [ ] Implement swipe gesture for mobile

### Quality
- [ ] Validate file type AND size both client-side and server-side
- [ ] Handle upload interruption gracefully (retry or resume)
- [ ] Show meaningful error messages for all failure cases
- [ ] Test on slow network (Chrome DevTools → Network throttle)
