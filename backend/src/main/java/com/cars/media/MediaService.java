package com.cars.media;

import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.common.ApiErrors;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.media.dto.CarMediaResponse;
import com.cars.media.dto.PresignRequest;
import com.cars.media.dto.PresignResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;


import javax.imageio.ImageIO;



import java.awt.Color;
import java.awt.Font;
import java.awt.FontMetrics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;

import java.net.InetAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

@Slf4j
@Service
public class MediaService {

    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of(
            "image/jpeg", "image/png", "image/webp"
    );
    private static final Set<String> ALLOWED_VIDEO_TYPES = Set.of(
            "video/mp4", "video/quicktime"
    );
    private static final Set<String> ALLOWED_DOCUMENT_TYPES = Set.of(
            "application/pdf"
    );
    private static final long MAX_IMAGE_BYTES = ListingMediaLimits.MAX_IMAGE_BYTES;
    private static final long MAX_VIDEO_BYTES = ListingMediaLimits.MAX_VIDEO_BYTES;
    private static final long MAX_DOCUMENT_BYTES = 3 * 1024 * 1024L;
    /** Presign flow: `{userId}/photos|videos|documents/{file}` */
    private static final Pattern OWNED_UPLOAD_PATH =
            Pattern.compile("^\\d+/(photos|videos|documents)/[^/]+$");
    /** Anonymous presign flow (not-yet-signed-in guest, before the publish-time OTP step):
     * `draft-{uuid}/photos|videos|documents/{file}` — see /media/draft. */
    private static final Pattern DRAFT_UPLOAD_PATH =
            Pattern.compile("^draft-[0-9a-fA-F-]{36}/(photos|videos|documents)/[^/]+$");
    /** Legacy multipart: `cars/{carId}/{file}` */
    private static final Pattern LEGACY_CAR_MEDIA_PATH =
            Pattern.compile("^cars/\\d+/[^/]+$");

    private final CarRepository carRepository;
    private final CarMediaRepository carMediaRepository;
    private final S3Client s3Client;
    private final S3Presigner s3Presigner;
    private final VideoCompressor videoCompressor;
    private final MediaPresignRateLimiter presignRateLimiter;
    private final MediaDraftRateLimiter draftRateLimiter;
    /** Who owns each upload and how far it got — see {@link MediaUploadRegistry}. */
    private final MediaUploadRegistry uploads;
    /** Self-reference through the Spring proxy — calling an {@code @Async} method via {@code
     * this} from inside the same bean bypasses the proxy and runs synchronously, silently
     * defeating the whole point (confirmUpload would block for the length of the ffmpeg
     * encode). Routing through {@code self} goes through the proxy instead. */
    private final MediaService self;

    @Value("${app.aws.enabled:false}")
    private boolean awsEnabled;

    @Value("${app.media.video-compress-enabled:true}")
    private boolean videoCompressEnabled;

    @Value("${app.aws.s3.bucket-name:}")
    private String bucketName;

    @Value("${app.aws.region:}")
    private String region;

    @Value("${app.backend.public-url:http://localhost:8080}")
    private String backendPublicUrl;

    @Value("${app.media.local.storage-path:./data/uploads}")
    private String localStoragePath;

    @Value("${app.media.local.public-url:http://localhost:8080/media/files}")
    private String localPublicUrl;

    @Value("${app.media.cdn-base-url:}")
    private String cdnBaseUrl;

    public MediaService(
            CarRepository carRepository,
            CarMediaRepository carMediaRepository,
            @Autowired(required = false) S3Client s3Client,
            @Autowired(required = false) S3Presigner s3Presigner,
            VideoCompressor videoCompressor,
            MediaPresignRateLimiter presignRateLimiter,
            MediaDraftRateLimiter draftRateLimiter,
            @org.springframework.context.annotation.Lazy MediaService self,
            MediaUploadRegistry uploads
    ) {
        this.carRepository = carRepository;
        this.carMediaRepository = carMediaRepository;
        this.s3Client = s3Client;
        this.s3Presigner = s3Presigner;
        this.videoCompressor = videoCompressor;
        this.presignRateLimiter = presignRateLimiter;
        this.draftRateLimiter = draftRateLimiter;
        this.self = self;
        this.uploads = uploads;
    }

    /** Mints a new anonymous upload draft for a not-yet-signed-in guest — see /media/draft. */
    public String mintDraft(String clientIp) {
        if (draftRateLimiter.isBlocked(clientIp)) {
            throw ApiErrors.tooManyRequests(ErrorCode.MEDIA_DRAFT_RATE_LIMIT);
        }
        draftRateLimiter.recordActivity(clientIp);
        return UUID.randomUUID().toString();
    }

    /** Pre-create upload — user uploads before listing exists */
    public PresignResponse createPresignedUpload(Long userId, PresignRequest request) {
        if (presignRateLimiter.isBlocked(userId)) {
            throw ApiErrors.tooManyRequests(ErrorCode.MEDIA_PRESIGN_RATE_LIMIT);
        }
        ValidatedPresign v = validatePresignRequest(request);
        presignRateLimiter.recordPresign(userId);
        String storageKey = String.format("%d/%s/%s%s", userId, v.folder(), v.objectId(), v.ext());
        // uploadKey lets a client retry its own unfinished upload under the same key; a key that
        // was already confirmed or is on a listing is never handed out again (MEDIA-SEC-003) —
        // a fresh random key is used instead
        if (v.clientChosenId() && !canReuse(storageKey, userId, null)) {
            storageKey = String.format("%d/%s/%s%s", userId, v.folder(), UUID.randomUUID(), v.ext());
        }
        uploads.registerPending(storageKey, userId, null, v.mediaType());
        return presignFor(storageKey, v.contentType(), request.getFileSize());
    }

    /**
     * Same as {@link #createPresignedUpload}, for a not-yet-signed-in guest filling out
     * create-listing before the publish-time OTP step — see /media/draft. Rate-limited by client
     * IP instead of userId, since there is no user yet.
     */
    public PresignResponse createPresignedDraftUpload(String draftId, String clientIp, PresignRequest request) {
        if (draftRateLimiter.isBlocked(clientIp)) {
            throw ApiErrors.tooManyRequests(ErrorCode.MEDIA_DRAFT_RATE_LIMIT);
        }
        ValidatedPresign v = validatePresignRequest(request);
        draftRateLimiter.recordActivity(clientIp);
        // A guest's key is always the server's: the draft id is visible in every published guest
        // photo URL, so a client-chosen uploadKey let anyone presign a live photo's key and
        // replace it (MEDIA-SEC-002).
        String storageKey = String.format("draft-%s/%s/%s%s", draftId, v.folder(), UUID.randomUUID(), v.ext());
        uploads.registerPending(storageKey, null, draftId, v.mediaType());
        return presignFor(storageKey, v.contentType(), request.getFileSize());
    }

    /**
     * A listing photo sent straight to the server (POST /api/media/photos): the raw file, nothing
     * resized in the browser. Read only up to MAX_IMAGE_BYTES — a bigger body is cut off there,
     * never buffered whole. Stored under a server-chosen key, then validated and normalised by the
     * very same confirm path the presign flow uses, so the answer carries the stored copy's own
     * size and the preview shows exactly what the listing will show.
     *
     * @param userId the signed-in owner, or null for a guest (then {@code draftId} + {@code clientIp})
     * @param declaredBytes the request's Content-Length, -1 when unknown
     */
    public PresignResponse uploadListingPhoto(
            Long userId, String draftId, String clientIp, InputStream body, long declaredBytes) {
        if (userId != null) {
            if (presignRateLimiter.isBlocked(userId)) {
                throw ApiErrors.tooManyRequests(ErrorCode.MEDIA_PRESIGN_RATE_LIMIT);
            }
        } else if (draftRateLimiter.isBlocked(clientIp)) {
            throw ApiErrors.tooManyRequests(ErrorCode.MEDIA_DRAFT_RATE_LIMIT);
        }
        if (declaredBytes > MAX_IMAGE_BYTES) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_IMAGE_TOO_LARGE);
        }
        byte[] bytes;
        try {
            bytes = readLimited(body, MAX_IMAGE_BYTES);
        } catch (IOException e) {
            log.warn("Reading an uploaded photo failed: {}", e.toString());
            throw ApiErrors.badRequest(ErrorCode.MEDIA_STORAGE_READ_FAILED);
        }
        if (bytes.length == 0) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
        }
        String contentType = MediaMagicBytes.sniffImageContentType(bytes);
        if (!ALLOWED_IMAGE_TYPES.contains(contentType)) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
        }
        // only a photo that passed size and type counts against the quota (same rule as presign)
        if (userId != null) {
            presignRateLimiter.recordPresign(userId);
        } else {
            draftRateLimiter.recordActivity(clientIp);
        }

        String ext = extensionFromFilename(null, contentType);
        String storageKey = userId != null
                ? String.format("%d/photos/%s%s", userId, UUID.randomUUID(), ext)
                : String.format("draft-%s/photos/%s%s", draftId, UUID.randomUUID(), ext);
        uploads.registerPending(storageKey, userId, userId != null ? null : draftId, "IMAGE");
        String objectKey = toObjectKey(storageKey);
        try {
            writeStoredBytes(storageKey, objectKey, bytes, contentType);
        } catch (IOException | RuntimeException e) {
            uploads.forget(storageKey);
            log.warn("Storing an uploaded photo at {} failed: {}", storageKey, e.toString());
            throw ApiErrors.badRequest(ErrorCode.MEDIA_STORAGE_READ_FAILED);
        }
        String publicUrl = awsEnabled ? publicUrlForKey(objectKey) : localPublicUrl + "/" + storageKey;
        MediaUpload upload = uploads.requireConfirmable(storageKey, userId, userId != null ? null : draftId);
        return confirmUploadAt(upload, storageKey, publicUrl, "IMAGE", null, null);
    }

    private void writeStoredBytes(String relativeKey, String objectKey, byte[] bytes, String contentType)
            throws IOException {
        if (awsEnabled) {
            if (s3Client == null) {
                throw new IOException("S3 client is unavailable");
            }
            s3Client.putObject(
                    PutObjectRequest.builder()
                            .bucket(bucketName)
                            .key(objectKey)
                            .contentType(contentType)
                            .contentLength((long) bytes.length)
                            .build(),
                    RequestBody.fromBytes(bytes));
            return;
        }
        Path root = Paths.get(localStoragePath).normalize().toAbsolutePath();
        Path target = root.resolve(relativeKey).normalize();
        if (!target.startsWith(root)) {
            throw new IOException("Key escapes the storage root");
        }
        Files.createDirectories(target.getParent());
        Files.write(target, bytes);
    }

    private record ValidatedPresign(
            String contentType, String folder, String objectId, String ext, String mediaType, boolean clientChosenId) {}

    /** The owner's own key that is still PENDING (a retry) or not used at all. */
    private boolean canReuse(String storageKey, Long userId, String draftId) {
        if (uploads.isUnused(storageKey)) return true;
        try {
            uploads.requireConfirmable(storageKey, userId, draftId);
            return uploads.isPending(storageKey);
        } catch (ApiException notOurs) {
            return false;
        }
    }

    private ValidatedPresign validatePresignRequest(PresignRequest request) {
        String contentType = request.getContentType() != null ? request.getContentType() : "image/jpeg";
        String mediaType = request.getMediaType() != null ? request.getMediaType().trim().toUpperCase() : "IMAGE";
        if (!Set.of("IMAGE", "VIDEO", "DOCUMENT", "LOGO", "COVER").contains(mediaType)) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
        }
        boolean isVideo = "VIDEO".equals(mediaType);
        boolean isDocument = "DOCUMENT".equals(mediaType);

        if (isVideo) {
            if (!ALLOWED_VIDEO_TYPES.contains(contentType)) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
            }
            if (request.getFileSize() != null && request.getFileSize() > MAX_VIDEO_BYTES) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_VIDEO_TOO_LARGE);
            }
        } else if (isDocument) {
            if (!ALLOWED_DOCUMENT_TYPES.contains(contentType)) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
            }
            if (request.getFileSize() != null && request.getFileSize() > MAX_DOCUMENT_BYTES) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_DOCUMENT_TOO_LARGE);
            }
        } else {
            if (!ALLOWED_IMAGE_TYPES.contains(contentType)) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
            }
            if (request.getFileSize() != null && request.getFileSize() > MAX_IMAGE_BYTES) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_IMAGE_TOO_LARGE);
            }
        }

        // Only requests that pass type/size validation count against the quota — a user
        // retrying after fixing a rejected file shouldn't burn their hourly allowance for it
        // (same "record only on success" convention as ContactPhoneRevealService).
        String ext = extensionFromFilename(null, contentType);
        String folder = isVideo ? "videos" : isDocument ? "documents" : "photos";
        String objectId = StringUtils.hasText(request.getUploadKey())
                ? request.getUploadKey().trim()
                : UUID.randomUUID().toString();
        return new ValidatedPresign(contentType, folder, objectId, ext, mediaType,
                StringUtils.hasText(request.getUploadKey()));
    }

    private PresignResponse presignFor(String storageKey, String contentType, Long fileSize) {
        if (!awsEnabled) {
            String uploadUrl = backendPublicUrl + "/api/media/local/" + storageKey;
            String publicUrl = localPublicUrl + "/" + storageKey;
            return PresignResponse.builder()
                    .uploadUrl(uploadUrl)
                    .publicUrl(publicUrl)
                    .build();
        }

        String s3Key = "uploads/" + storageKey;
        PutObjectRequest objectRequest = PutObjectRequest.builder()
                .bucket(bucketName)
                .key(s3Key)
                .contentType(contentType)
                .contentLength(fileSize)
                .build();

        PutObjectPresignRequest presignRequest = PutObjectPresignRequest.builder()
                .signatureDuration(Duration.ofMinutes(15))
                .putObjectRequest(objectRequest)
                .build();

        String uploadUrl = s3Presigner.presignPutObject(presignRequest).url().toString();
        String publicUrl = publicUrlForKey(s3Key);

        return PresignResponse.builder()
                .uploadUrl(uploadUrl)
                .publicUrl(publicUrl)
                .build();
    }

    /**
     * Post-upload gate: object must belong to {@code userId}, match size limits,
     * and pass magic-byte sniff (S3 clients can ignore signed Content-Type).
     */
    public PresignResponse confirmUpload(Long userId, String publicUrl, String mediaType) {
        return confirmUpload(userId, publicUrl, mediaType, null, null);
    }

    /**
     * @param trimStartSeconds/trimEndSeconds only meaningful for VIDEO, and only required when
     * the source exceeds MAX_VIDEO_SECONDS (see resolveVideoTrim) — null for every other call.
     */
    public PresignResponse confirmUpload(
            Long userId, String publicUrl, String mediaType, Double trimStartSeconds, Double trimEndSeconds) {
        String relativeKey = requireOwnedRelativeKey(userId, publicUrl);
        MediaUpload upload = uploads.requireConfirmable(relativeKey, userId, null);
        return confirmUploadAt(upload, relativeKey, publicUrl, mediaType, trimStartSeconds, trimEndSeconds);
    }

    /** Same as {@link #confirmUpload}, for a not-yet-signed-in guest — see /media/draft. */
    public PresignResponse confirmDraftUpload(
            String draftId, String publicUrl, String mediaType, Double trimStartSeconds, Double trimEndSeconds) {
        String relativeKey = requireOwnedDraftRelativeKey(draftId, publicUrl);
        MediaUpload upload = uploads.requireConfirmable(relativeKey, null, draftId);
        return confirmUploadAt(upload, relativeKey, publicUrl, mediaType, trimStartSeconds, trimEndSeconds);
    }

    /**
     * Validates and normalises a PENDING upload. Called only after the registry confirmed the
     * caller owns it and it is not on a listing — before that, a stranger holding a guest photo's
     * URL could "confirm" it as a video so validation failed and the live photo was deleted
     * (MEDIA-SEC-001). An already CONFIRMED upload is answered from the record, never re-read or
     * deleted.
     */
    private PresignResponse confirmUploadAt(
            MediaUpload upload, String relativeKey, String publicUrl, String mediaType,
            Double trimStartSeconds, Double trimEndSeconds) {
        if (upload != null && upload.getStatus() == MediaUpload.Status.CONFIRMED
                && isDealerImage(mediaType) && !mediaType.equalsIgnoreCase(upload.getMediaType())) {
            // confirmed as another kind (an app that sent a cover as IMAGE): it is validated and stored
            // as this kind now, never let through on the strength of the earlier, different check
            validateStoredObject(relativeKey, mediaType, null, null);
            MediaImageProbe.Dimensions dim;
            try {
                dim = standardizeDealerImage(relativeKey, mediaType);
            } catch (IOException e) {
                log.warn("Re-confirming {} as {} failed: {}", relativeKey, mediaType, e.getMessage());
                throw ApiErrors.badRequest(ErrorCode.MEDIA_DECODE_FAILED);
            }
            uploads.reconfirmAs(relativeKey, mediaType, dim.width(), dim.height());
            return PresignResponse.builder()
                    .uploadUrl(publicUrl)
                    .publicUrl(publicUrl)
                    .width(dim.width())
                    .height(dim.height())
                    .build();
        }
        if (upload != null && upload.getStatus() == MediaUpload.Status.CONFIRMED) {
            return PresignResponse.builder()
                    .uploadUrl(publicUrl)
                    .publicUrl(publicUrl)
                    .width(upload.getWidth())
                    .height(upload.getHeight())
                    .build();
        }
        MediaImageProbe.Dimensions dim;
        try {
            MediaValidationResult validated = validateStoredObject(relativeKey, mediaType, trimStartSeconds, trimEndSeconds);
            dim = validated.dimensions();
            if ("IMAGE".equalsIgnoreCase(mediaType)) {
                dim = normalizeListingImage(relativeKey);
            } else if ("LOGO".equalsIgnoreCase(mediaType) || "COVER".equalsIgnoreCase(mediaType)) {
                dim = standardizeDealerImage(relativeKey, mediaType);
            } else if ("VIDEO".equalsIgnoreCase(mediaType)) {
                triggerVideoCompression(relativeKey, validated.videoTrim());
            }
        } catch (ApiException ex) {
            deleteStoredObjectQuietly(toObjectKey(relativeKey));
            uploads.forget(relativeKey);
            throw ex;
        } catch (Exception ex) {
            deleteStoredObjectQuietly(toObjectKey(relativeKey));
            uploads.forget(relativeKey);
            log.warn("Uploaded image normalization failed for {}: {}", relativeKey, ex.getMessage());
            throw ApiErrors.badRequest(ErrorCode.MEDIA_DECODE_FAILED);
        }
        uploads.markConfirmed(relativeKey, mediaType,
                dim != null ? dim.width() : null, dim != null ? dim.height() : null);
        return PresignResponse.builder()
                .uploadUrl(publicUrl)
                .publicUrl(publicUrl)
                .width(dim != null ? dim.width() : null)
                .height(dim != null ? dim.height() : null)
                .build();
    }

    /** Removes a pre-listing upload that the authenticated owner abandoned. */
    public void discardPendingUpload(Long userId, String publicUrl) {
        String relativeKey = requireOwnedRelativeKey(userId, publicUrl);
        uploads.requireConfirmable(relativeKey, userId, null); // never a photo already on a listing
        deleteStoredObject(toObjectKey(relativeKey));
        uploads.forget(relativeKey);
    }

    /** Same as {@link #discardPendingUpload}, for a not-yet-signed-in guest's draft upload. */
    public void discardPendingDraftUpload(String draftId, String publicUrl) {
        String relativeKey = requireOwnedDraftRelativeKey(draftId, publicUrl);
        uploads.requireConfirmable(relativeKey, null, draftId); // never a photo already on a listing
        deleteStoredObject(toObjectKey(relativeKey));
        uploads.forget(relativeKey);
    }

    /** Path-shape check only — that the URL is one of our storage objects. */
    public void assertOwnedStorageUrl(String publicUrl) {
        requireOurRelativeKey(publicUrl);
    }

    /**
     * A listing attaches this upload: our storage, confirmed, and the listing owner's own (or the
     * guest draft its owner published) — MEDIA-SEC-004/005. Not re-downloaded: /media/confirm
     * validated it and a confirmed or attached key is never presigned or PUT again.
     */
    public void claimForListing(String publicUrl, Long carOwnerId, Long actingUserId, Long carId) {
        uploads.claimForListing(requireOurRelativeKey(publicUrl), carOwnerId, actingUserId, carId);
    }

    /** Whether deleting this listing may delete the stored object (never another user's file). */
    public boolean belongsToListing(String s3Key, Long carOwnerId, Long carId) {
        return uploads.belongsToListing(stripUploadsPrefix(s3Key), carOwnerId, carId);
    }

    /**
     * A logo / cover / document URL saved on a business application or salon profile: our storage,
     * this user's own confirmed upload of one of the given kinds (MEDIA-SEC-006/007).
     */
    public void requireOwnConfirmedUpload(Long userId, String publicUrl, java.util.Set<String> mediaTypes) {
        String relative = requireOwnedRelativeKey(userId, publicUrl);
        uploads.requireOwnConfirmed(relative, userId, mediaTypes);
    }

    private static final String WATERMARK_TEXT = "Avtoline.az";

    /**
     * Stamps the platform mark onto a listing photo already sitting in storage, and returns
     * its natural pixel size (read from the same decode, no extra fetch) so the caller can
     * store it — lets the frontend size the display frame before the image itself downloads.
     * Best-effort: only ever called on freshly-attached (never-before-seen) listing photo
     * URLs, so re-editing a listing without changing photos never re-stamps an already
     * watermarked image. Never throws — a watermark failure must not block saving a listing.
     * Returns null (skip, dimensions unknown) on any failure.
     */
    public MediaImageProbe.Dimensions watermarkImage(String publicUrl) {
        try {
            String relativeKey = requireOurRelativeKey(publicUrl);
            String objectKey = toObjectKey(relativeKey);

            StoredImage stored = fetchStoredImage(relativeKey, objectKey);
            if (stored == null) {
                return null;
            }

            BufferedImage src = ImageIO.read(new ByteArrayInputStream(stored.bytes()));
            if (src == null) {
                return null;
            }
            EncodedListingImage optimized = encodeListingImage(src, true);
            MediaImageProbe.Dimensions dimensions = new MediaImageProbe.Dimensions(
                    optimized.width(), optimized.height());
            byte[] stamped = optimized.bytes();

            if (awsEnabled) {
                s3Client.putObject(
                        PutObjectRequest.builder()
                                .bucket(bucketName)
                                .key(objectKey)
                                .contentType("image/jpeg")
                                .build(),
                        RequestBody.fromBytes(stamped));
            } else {
                Path target = Paths.get(localStoragePath).resolve(relativeKey).normalize();
                Files.write(target, stamped);
            }
            return dimensions;
        } catch (Exception e) {
            log.warn("Watermark skipped for {}: {}", publicUrl, e.getMessage());
            return null;
        }
    }

    /** Fire-and-forget wrapper — watermarking used to run synchronously inside the
     * create/update-listing request (a full S3 fetch + decode + re-encode + S3 put per photo,
     * on top of what /media/confirm already did moments earlier), which was a real, reported
     * cause of the publish request occasionally blowing past the client timeout. Dimensions no
     * longer come from this call — CarService gets them from confirm's response (or the
     * probeDimensions fallback below) before this ever runs, so a slow/failed watermark here
     * only delays the visible watermark, never the listing itself. */
    @org.springframework.scheduling.annotation.Async("moderationExecutor")
    @Transactional
    public void watermarkImageAsync(String publicUrl) {
        MediaImageProbe.Dimensions dimensions = watermarkImage(publicUrl);
        if (dimensions == null) {
            return;
        }
        List<CarMedia> rows = carMediaRepository.findAllByUrl(publicUrl);
        for (CarMedia media : rows) {
            media.setWidth(dimensions.width());
            media.setHeight(dimensions.height());
            media.setSystemWatermarked(true);
        }
        if (!rows.isEmpty()) {
            carMediaRepository.saveAll(rows);
        }
    }

    /**
     * Re-encodes a confirmed video for web delivery and overwrites it in place at the same
     * storage key — no DB status field, no separate copy: there is exactly one object at this
     * key before and after, just smaller once this finishes. Unlike watermarking, this doesn't
     * wait for moderation approval — it only changes bitrate/resolution, never visible content,
     * so there's no "original vs. platform-branded" distinction to protect. Runs on a small,
     * dedicated thread pool (videoCompressionExecutor, not the shared moderationExecutor) since
     * ffmpeg encoding is CPU-heavy and can take tens of seconds, unlike the lighter jobs that
     * pool otherwise carries. Never blocks or fails the upload: a failed/timed-out/disabled
     * compression just leaves the original in place, logged, not retried.
     */
    /**
     * Submitting an {@code @Async} task is itself synchronous — only the task body is deferred.
     * If videoCompressionExecutor's queue is ever saturated (pool=2, queue=50: 52 compressions
     * already pending), Spring throws RejectedExecutionException synchronously, right here,
     * inside confirmUpload's try block. Left uncaught, that would hit the generic "something
     * went wrong" catch below, delete the just-uploaded, perfectly valid video, and tell the
     * user their upload failed to decode — for a reason that has nothing to do with their file.
     * A plain (non-trim) re-encode is a best-effort size optimization and must never be able to
     * fail the upload itself, so it stays async/fire-and-forget.
     *
     * Trimming is different: it changes visible content (cuts the clip down), so the object at
     * this key is not yet "done" — serving it as-is (full length) until some later async job
     * finishes is exactly the bug a real user hit (the create-listing preview, and the gallery
     * after publish, briefly or indefinitely showed the untrimmed source). It runs inline here
     * instead, on the request thread, so confirmUpload's response is only sent once the object
     * genuinely is the trimmed result — verified real-world: ~6s for a 97s source clip, an
     * acceptable wait given the user just finished an interactive trim step.
     */
    private void triggerVideoCompression(String relativeKey, double[] videoTrim) {
        if (videoTrim != null) {
            boolean ok = compressVideoNow(relativeKey, videoTrim[0], videoTrim[1]);
            if (!ok) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_VIDEO_TRIM_FAILED);
            }
            return;
        }
        try {
            self.compressVideoAsync(relativeKey, null, null);
        } catch (Exception e) {
            log.warn("Could not schedule video compression for key={}: {} — original kept uncompressed",
                    relativeKey, e.getMessage());
        }
    }

    /** @param trimStartSeconds/trimDurationSeconds null to encode the whole input unchanged. */
    @org.springframework.scheduling.annotation.Async("videoCompressionExecutor")
    public void compressVideoAsync(String relativeKey, Double trimStartSeconds, Double trimDurationSeconds) {
        compressVideoNow(relativeKey, trimStartSeconds, trimDurationSeconds);
    }

    /** @return true once the stored object genuinely reflects the compressed/trimmed output;
     * false (original left in place, or absent entirely if compression is disabled) on any
     * failure. Callers decide whether that's acceptable — fine for the best-effort async
     * re-encode, not for a required trim (see triggerVideoCompression). */
    private boolean compressVideoNow(String relativeKey, Double trimStartSeconds, Double trimDurationSeconds) {
        if (!videoCompressEnabled) {
            return false;
        }
        String objectKey = toObjectKey(relativeKey);
        Path workDir = null;
        try {
            workDir = Files.createTempDirectory("video-compress-");
            Path input = materializeVideoForCompression(relativeKey, objectKey, workDir);
            long originalBytes = Files.size(input);
            Path output = workDir.resolve("output.mp4");

            long startedAt = System.currentTimeMillis();
            boolean ok = videoCompressor.compress(input, output, trimStartSeconds, trimDurationSeconds);
            long elapsedMs = System.currentTimeMillis() - startedAt;

            if (!ok) {
                log.warn("Video compression failed for key={} after {}ms — original kept ({} bytes)",
                        relativeKey, elapsedMs, originalBytes);
                return false;
            }

            long compressedBytes = Files.size(output);
            writeStoredVideo(relativeKey, objectKey, output);
            log.info("Video compressed: key={} originalBytes={} compressedBytes={} ratio={}% elapsedMs={} trimmed={}",
                    relativeKey, originalBytes, compressedBytes,
                    originalBytes > 0 ? Math.round(100.0 * compressedBytes / originalBytes) : 0, elapsedMs,
                    trimStartSeconds != null);
            return true;
        } catch (Exception e) {
            log.warn("Video compression threw for key={}: {}", relativeKey, e.getMessage());
            return false;
        } finally {
            deleteTree(workDir);
        }
    }

    private Path materializeVideoForCompression(String relativeKey, String objectKey, Path workDir) throws IOException {
        if (awsEnabled) {
            Path input = workDir.resolve("input");
            downloadS3Object(objectKey, input, "VIDEO", MAX_VIDEO_BYTES);
            return input;
        }
        Path target = Paths.get(localStoragePath).resolve(relativeKey).normalize();
        Path root = Paths.get(localStoragePath).normalize().toAbsolutePath();
        if (!target.toAbsolutePath().startsWith(root) || !Files.isRegularFile(target)) {
            throw new IOException("Local video not found: " + relativeKey);
        }
        return target;
    }

    private void writeStoredVideo(String relativeKey, String objectKey, Path source) throws IOException {
        if (awsEnabled) {
            if (s3Client == null) {
                throw new IOException("S3 client is unavailable");
            }
            s3Client.putObject(
                    PutObjectRequest.builder()
                            .bucket(bucketName)
                            .key(objectKey)
                            // This overwrites an object at a URL the client may already hold open
                            // (the gallery preview, set the moment confirmUpload returns) — without
                            // an explicit directive, a client that cached the pre-overwrite response
                            // (however narrow that window) would keep serving the untrimmed original
                            // indefinitely. Forces revalidation on every fetch instead.
                            .cacheControl("no-cache")
                            .contentType("video/mp4")
                            .build(),
                    RequestBody.fromFile(source));
            return;
        }
        Path target = Paths.get(localStoragePath).resolve(relativeKey).normalize();
        Files.copy(source, target, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
    }

    private static void deleteTree(Path directory) {
        if (directory == null) {
            return;
        }
        try (var paths = Files.walk(directory)) {
            paths.sorted(java.util.Comparator.reverseOrder()).forEach(path -> {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException ignored) {
                    /* best-effort cleanup of a temp compression workspace */
                }
            });
        } catch (IOException ignored) {
            /* best-effort cleanup of a temp compression workspace */
        }
    }

    /**
     * Applies the platform watermark only at the publication boundary. New uploads remain
     * original during moderation, so a user-supplied watermark cannot be confused with ours.
     * Safe to retry: successfully processed rows are persisted and skipped on the next call.
     */
    @Transactional
    public boolean watermarkApprovedListing(Car car) {
        List<CarMedia> images = car.getMedia().stream()
                .filter(media -> media.getMediaType() == MediaType.IMAGE)
                .toList();
        for (CarMedia media : images) {
            if (media.isSystemWatermarked()) {
                continue;
            }
            MediaImageProbe.Dimensions dimensions = watermarkImage(media.getUrl());
            if (dimensions == null) {
                log.warn("Publication blocked: system watermark failed for listing {} media {}",
                        car.getId(), media.getId());
                return false;
            }
            media.setWidth(dimensions.width());
            media.setHeight(dimensions.height());
            media.setSystemWatermarked(true);
            carMediaRepository.save(media);
        }
        return true;
    }

    /**
     * Read-only dimension probe for a photo already sitting in storage — no re-watermark, no
     * write. Used to backfill {@code width}/{@code height} on rows that predate those columns
     * (see CarMediaDimensionsBackfillRunner). Never throws; returns null on any failure.
     */
    public MediaImageProbe.Dimensions probeDimensions(String publicUrl) {
        try {
            String relativeKey = requireOurRelativeKey(publicUrl);
            String objectKey = toObjectKey(relativeKey);

            StoredImage stored = fetchStoredImage(relativeKey, objectKey);
            if (stored == null) {
                return null;
            }
            BufferedImage src = ImageIO.read(new ByteArrayInputStream(stored.bytes()));
            if (src == null) {
                return null;
            }
            return new MediaImageProbe.Dimensions(src.getWidth(), src.getHeight());
        } catch (Exception e) {
            log.warn("Dimension probe skipped for {}: {}", publicUrl, e.getMessage());
            return null;
        }
    }

    private record StoredImage(byte[] bytes, String contentType) {}

    private StoredImage fetchStoredImage(String relativeKey, String objectKey) throws IOException {
        byte[] original;
        String contentType;
        if (awsEnabled) {
            if (s3Client == null) {
                return null;
            }
            ResponseBytes<GetObjectResponse> resp = s3Client.getObjectAsBytes(
                    GetObjectRequest.builder().bucket(bucketName).key(objectKey).build());
            original = resp.asByteArray();
            contentType = resp.response().contentType();
        } else {
            Path target = Paths.get(localStoragePath).resolve(relativeKey).normalize();
            Path root = Paths.get(localStoragePath).normalize().toAbsolutePath();
            if (!target.toAbsolutePath().startsWith(root) || !Files.isRegularFile(target)) {
                return null;
            }
            original = Files.readAllBytes(target);
            contentType = null;
        }

        if (!StringUtils.hasText(contentType) || !ALLOWED_IMAGE_TYPES.contains(contentType)) {
            contentType = MediaMagicBytes.sniffImageContentType(original);
        }
        if (!ALLOWED_IMAGE_TYPES.contains(contentType)) {
            return null;
        }
        return new StoredImage(original, contentType);
    }

    /**
     * Replaces a confirmed photo with the bounded display copy before it can be attached to
     * a listing or sent to AI. This is deliberately watermark-free: provenance is established
     * only after moderation, at the publication boundary.
     */
    /**
     * A dealer logo or cover, already validated, rewritten in the dealer image standard
     * (DealerImageStandard): the logo as a 352×352 JPEG, the cover with its metadata removed.
     */
    private MediaImageProbe.Dimensions standardizeDealerImage(String relativeKey, String mediaType) throws IOException {
        String objectKey = toObjectKey(relativeKey);
        StoredImage stored = fetchStoredImage(relativeKey, objectKey);
        if (stored == null) {
            throw new IOException("Stored image is unavailable");
        }
        DealerImageStandard.Encoded encoded = standardizeDealerImageBytes(stored.bytes(), stored.contentType(), mediaType);
        writeStoredBytes(relativeKey, objectKey, encoded.bytes(), encoded.contentType());
        return new MediaImageProbe.Dimensions(encoded.width(), encoded.height());
    }

    private static boolean isDealerImage(String mediaType) {
        return "LOGO".equalsIgnoreCase(mediaType) || "COVER".equalsIgnoreCase(mediaType);
    }

    private static DealerImageStandard.Encoded standardizeDealerImageBytes(
            byte[] bytes, String contentType, String mediaType) throws IOException {
        if ("LOGO".equalsIgnoreCase(mediaType)) {
            return DealerImageStandard.encodeLogo(bytes);
        }
        MediaImageProbe.Dimensions raw = MediaImageProbe.readDimensions(bytes, contentType);
        int orientation = ExifOrientation.read(bytes);
        boolean swapped = orientation >= 5 && orientation <= 8;
        return DealerImageStandard.cleanCover(bytes, contentType,
                swapped ? raw.height() : raw.width(), swapped ? raw.width() : raw.height());
    }

    private MediaImageProbe.Dimensions normalizeListingImage(String relativeKey) throws IOException {
        String objectKey = toObjectKey(relativeKey);
        StoredImage stored = fetchStoredImage(relativeKey, objectKey);
        if (stored == null) {
            throw new IOException("Stored image is unavailable");
        }
        BufferedImage source = ImageIO.read(new ByteArrayInputStream(stored.bytes()));
        if (source == null) {
            throw new IOException("Stored image cannot be decoded");
        }
        // The only point an original, possibly EXIF-rotated upload gets decoded before being
        // overwritten with this normalized copy — correct it here, once, rather than at every
        // later read (watermarking re-reads this already-normalized, already-upright copy).
        source = ExifOrientation.apply(source, ExifOrientation.read(stored.bytes()));
        EncodedListingImage normalized = encodeListingImage(source, false);
        writeStoredJpeg(relativeKey, objectKey, normalized.bytes());
        return new MediaImageProbe.Dimensions(normalized.width(), normalized.height());
    }

    private void writeStoredJpeg(String relativeKey, String objectKey, byte[] bytes) throws IOException {
        if (awsEnabled) {
            if (s3Client == null) {
                throw new IOException("S3 client is unavailable");
            }
            s3Client.putObject(
                    PutObjectRequest.builder()
                            .bucket(bucketName)
                            .key(objectKey)
                            .contentType("image/jpeg")
                            .build(),
                    RequestBody.fromBytes(bytes));
            return;
        }
        Path target = Paths.get(localStoragePath).resolve(relativeKey).normalize();
        Files.write(target, bytes);
    }

    /**
     * Startup/idempotent: backfills {@code width}/{@code height} on IMAGE rows saved before
     * those columns existed, so every listing benefits from server-known dimensions, not just
     * ones re-saved going forward. Safe on every boot — only touches rows still missing a size.
     * @return number of rows updated
     */
    @Transactional
    public int backfillMediaDimensions() {
        int updated = 0;
        for (CarMedia media : carMediaRepository.findByMediaTypeAndWidthIsNull(MediaType.IMAGE)) {
            MediaImageProbe.Dimensions dimensions = probeDimensions(media.getUrl());
            if (dimensions == null) {
                continue;
            }
            media.setWidth(dimensions.width());
            media.setHeight(dimensions.height());
            carMediaRepository.save(media);
            updated++;
        }
        return updated;
    }

    /**
     * Repeating diagonal "Avtoline.az" tiles — legible brand mark that also discourages
     * lifting photos into other listings/platforms, matching common marketplace practice.
     */
    private static BufferedImage drawTiledWatermark(BufferedImage src) {
        BufferedImage out = new BufferedImage(src.getWidth(), src.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(src, 0, 0, null);

        int shortEdge = Math.min(src.getWidth(), src.getHeight());
        int fontSize = Math.max(12, shortEdge / 22);
        g.setFont(new Font("SansSerif", Font.PLAIN, fontSize));
        FontMetrics fm = g.getFontMetrics();
        int textWidth = fm.stringWidth(WATERMARK_TEXT);

        g.rotate(-Math.toRadians(28), src.getWidth() / 2.0, src.getHeight() / 2.0);
        int stepX = textWidth + fontSize * 9;
        int stepY = fontSize * 11;
        for (int y = -src.getHeight(); y < src.getHeight() * 2; y += stepY) {
            for (int x = -src.getWidth(); x < src.getWidth() * 2; x += stepX) {
                g.setColor(new Color(255, 255, 255, 40));
                g.drawString(WATERMARK_TEXT, x, y);
            }
        }
        g.dispose();
        return out;
    }

    /** Sized and encoded by {@link ListingPhotoStandard} only — the watermark is drawn on the
     * already-standard copy, so publication never changes the size. */
    private static EncodedListingImage encodeListingImage(
            BufferedImage source, boolean applyWatermark) throws IOException {
        BufferedImage image = ListingPhotoStandard.resize(source);
        BufferedImage output = applyWatermark ? drawTiledWatermark(image) : image;
        return new EncodedListingImage(ListingPhotoStandard.writeJpeg(output), image.getWidth(), image.getHeight());
    }

    private record EncodedListingImage(byte[] bytes, int width, int height) {}

    /**
     * Download a remote image and store it in S3 / local storage.
     * Never persist the source URL — always re-host the bytes.
     */
    public PresignResponse importFromUrl(Long userId, String rawUrl, String mediaType) {
        URI uri = parsePublicHttpUrl(rawUrl);
        assertUrlSafe(uri);

        FetchedImage fetched = fetchImageBytes(uri);
        byte[] bytes = fetched.bytes();
        String contentType = fetched.contentType();

        if (bytes == null || bytes.length == 0) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FETCH_FAILED);
        }
        if (bytes.length > MAX_IMAGE_BYTES) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_IMAGE_TOO_LARGE);
        }

        // Remote Content-Type is untrusted, even when it claims an allowed image type.
        contentType = MediaMagicBytes.sniffImageContentType(bytes);
        if (!ALLOWED_IMAGE_TYPES.contains(contentType)) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
        }

        try {
            if ("COVER".equalsIgnoreCase(mediaType)) {
                CoverImageValidator.validate(bytes);
            } else {
                MediaImageProbe.Dimensions dim = MediaImageProbe.readDimensions(bytes, contentType);
                assertImageDimensionsWithinRange(dim, minEdgePxFor(mediaType));
            }
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            // Imported URLs may contain signed query parameters; never copy them into logs.
            log.warn("Failed to decode imported image: {}", e.toString());
            throw ApiErrors.badRequest(ErrorCode.MEDIA_DECODE_FAILED);
        }

        // stored in the same standard as an uploaded file of this kind
        try {
            if ("LOGO".equalsIgnoreCase(mediaType) || "COVER".equalsIgnoreCase(mediaType)) {
                DealerImageStandard.Encoded encoded = standardizeDealerImageBytes(bytes, contentType, mediaType);
                bytes = encoded.bytes();
                contentType = encoded.contentType();
            }
        } catch (IOException e) {
            log.warn("Failed to standardize imported image: {}", e.toString());
            throw ApiErrors.badRequest(ErrorCode.MEDIA_DECODE_FAILED);
        }

        String ext = extensionFromFilename(null, contentType);
        String storageKey = String.format("%d/photos/%s%s", userId, UUID.randomUUID(), ext);
        // validated right here — registered as this user's confirmed upload
        uploads.registerConfirmed(storageKey, userId, mediaType, null, null);

        try {
            if (!awsEnabled) {
                Path target = Paths.get(localStoragePath).resolve(storageKey).normalize();
                Files.createDirectories(target.getParent());
                Files.write(target, bytes);
                String publicUrl = localPublicUrl + "/" + storageKey;
                return PresignResponse.builder()
                        .uploadUrl(publicUrl)
                        .publicUrl(publicUrl)
                        .build();
            }

            String s3Key = "uploads/" + storageKey;
            PutObjectRequest put = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(s3Key)
                    .contentType(contentType)
                    .contentLength((long) bytes.length)
                    .build();
            s3Client.putObject(put, RequestBody.fromBytes(bytes));
            String publicUrl = publicUrlForKey(s3Key);
            return PresignResponse.builder()
                    .uploadUrl(publicUrl)
                    .publicUrl(publicUrl)
                    .build();
        } catch (IOException e) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FETCH_FAILED);
        }
    }

    private URI parsePublicHttpUrl(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
        }
        try {
            URI uri = URI.create(rawUrl.trim());
            String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase() : "";
            if (!scheme.equals("http") && !scheme.equals("https")) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
            }
            if (uri.getHost() == null || uri.getHost().isBlank()) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
            }
            return uri;
        } catch (IllegalArgumentException e) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
        }
    }

    private void assertHostAllowed(URI uri) {
        assertUrlSafe(uri);
    }

    private record FetchedImage(byte[] bytes, String contentType) {}

    /**
     * Fetch with redirects disabled at the client; validate every hop manually.
     * Caps body size while streaming to avoid memory DoS.
     */
    private FetchedImage fetchImageBytes(URI start) {
        HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();

        URI current = start;
        for (int hop = 0; hop < 4; hop++) {
            assertUrlSafe(current);
            try {
                HttpRequest httpRequest = HttpRequest.newBuilder(current)
                        .timeout(Duration.ofSeconds(25))
                        .header("User-Agent", "Avtoline-MediaImport/1.0")
                        .GET()
                        .build();
                HttpResponse<InputStream> response =
                        client.send(httpRequest, HttpResponse.BodyHandlers.ofInputStream());
                int status = response.statusCode();
                if (status >= 300 && status < 400) {
                    String location = response.headers().firstValue("Location").orElse("");
                    response.body().close();
                    if (location.isBlank()) {
                        throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FETCH_FAILED);
                    }
                    current = current.resolve(location);
                    continue;
                }
                if (status < 200 || status >= 300) {
                    response.body().close();
                    throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FETCH_FAILED);
                }
                String contentType = response.headers().firstValue("Content-Type")
                        .map(v -> v.split(";")[0].trim().toLowerCase(Locale.ROOT))
                        .orElse("");
                byte[] bytes = readLimited(response.body(), MAX_IMAGE_BYTES);
                return new FetchedImage(bytes, contentType);
            } catch (ApiException e) {
                throw e;
            } catch (Exception e) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FETCH_FAILED);
            }
        }
        throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FORBIDDEN_HOST);
    }

    private static byte[] readLimited(InputStream in, long maxBytes) throws IOException {
        try (in; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            long total = 0;
            int n;
            while ((n = in.read(buf)) >= 0) {
                total += n;
                if (total > maxBytes) {
                    throw ApiErrors.badRequest(ErrorCode.MEDIA_IMAGE_TOO_LARGE);
                }
                out.write(buf, 0, n);
            }
            return out.toByteArray();
        }
    }

    private void assertUrlSafe(URI uri) {
        if (uri == null || uri.getHost() == null || uri.getHost().isBlank()) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
        }
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        if (!scheme.equals("http") && !scheme.equals("https")) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
        }
        String host = uri.getHost().toLowerCase(Locale.ROOT);
        if (host.equals("localhost")
                || host.equals("127.0.0.1")
                || host.equals("0.0.0.0")
                || host.equals("::1")
                || host.endsWith(".local")
                || host.endsWith(".internal")
                || host.equals("metadata.google.internal")
                || host.endsWith(".metadata.google.internal")
                || host.equals("metadata")
                || host.startsWith("169.254.")
                || host.startsWith("10.")
                || host.startsWith("192.168.")
                || host.matches("172\\.(1[6-9]|2[0-9]|3[0-1])\\..*")) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FORBIDDEN_HOST);
        }
        try {
            InetAddress[] addresses = InetAddress.getAllByName(host);
            for (InetAddress address : addresses) {
                if (address.isAnyLocalAddress()
                        || address.isLoopbackAddress()
                        || address.isLinkLocalAddress()
                        || address.isSiteLocalAddress()
                        || address.isMulticastAddress()) {
                    throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FORBIDDEN_HOST);
                }
                byte[] raw = address.getAddress();
                if (raw.length == 4) {
                    int b0 = raw[0] & 0xff;
                    int b1 = raw[1] & 0xff;
                    // 100.64.0.0/10 (CGNAT) and 169.254.0.0/16 already covered by link-local
                    if (b0 == 100 && b1 >= 64 && b1 <= 127) {
                        throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FORBIDDEN_HOST);
                    }
                }
            }
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FORBIDDEN_HOST);
        }
    }

    @Transactional
    public List<CarMediaResponse> uploadMedia(Long carId, Long userId, List<MultipartFile> files) throws IOException {
        Car car = carRepository.findById(carId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", carId));

        if (!car.isOwnedBy(userId)) {
            throw ApiErrors.forbidden(ErrorCode.MEDIA_NOT_AUTHORIZED);
        }

        if (files == null || files.isEmpty()) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_PHOTOS_REQUIRED);
        }
        if (files.size() > 25) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_MAX);
        }

        boolean hasPrimary = car.getMedia().stream().anyMatch(CarMedia::isPrimary);
        int orderStart = car.getMedia().size();
        List<CarMediaResponse> saved = new java.util.ArrayList<>();

        for (int i = 0; i < files.size(); i++) {
            MultipartFile file = files.get(i);
            validateUploadFile(file);
            String s3Key = buildS3Key(carId, file.getOriginalFilename());
            String url = uploadToS3(file, s3Key);

            MediaType mediaType = file.getContentType() != null && file.getContentType().startsWith("video")
                    ? MediaType.VIDEO
                    : MediaType.IMAGE;

            boolean isPrimary = !hasPrimary && i == 0;
            if (isPrimary) hasPrimary = true;

            CarMedia media = CarMedia.builder()
                    .url(url)
                    .s3Key(s3Key)
                    .mediaType(mediaType)
                    .isPrimary(isPrimary)
                    .displayOrder(orderStart + i)
                    .fileSizeBytes(file.getSize())
                    .contentType(file.getContentType())
                    .car(car)
                    .build();

            saved.add(CarMediaResponse.from(carMediaRepository.save(media)));
        }
        return saved;
    }

    @Transactional
    public void deleteMedia(Long mediaId, Long userId) {
        CarMedia media = carMediaRepository.findById(mediaId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.MEDIA_NOT_FOUND, "id", mediaId));

        if (!media.getCar().isOwnedBy(userId)) {
            throw ApiErrors.forbidden(ErrorCode.MEDIA_NOT_AUTHORIZED);
        }

        deleteFromS3(media.getS3Key());
        carMediaRepository.delete(media);
    }

    /** Best-effort removal of an uploaded object (local dev or S3). */
    public void deleteStoredObject(String s3Key) {
        if (s3Key == null || s3Key.isBlank()) {
            return;
        }
        deleteFromS3(s3Key);
    }

    private String uploadToS3(MultipartFile file, String s3Key) throws IOException {
        if (!awsEnabled) {
            Path target = Paths.get(localStoragePath).resolve(s3Key).normalize();
            Files.createDirectories(target.getParent());
            Files.write(target, file.getBytes());
            return localPublicUrl + "/" + s3Key;
        }

        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(bucketName)
                .key(s3Key)
                .contentType(file.getContentType())
                .contentLength(file.getSize())
                .build();

        s3Client.putObject(request, RequestBody.fromInputStream(file.getInputStream(), file.getSize()));

        return String.format("https://%s.s3.%s.amazonaws.com/%s", bucketName, region, s3Key);
    }

    private void deleteFromS3(String s3Key) {
        if (!awsEnabled) {
            try {
                Path target = Paths.get(localStoragePath).resolve(s3Key).normalize();
                Files.deleteIfExists(target);
            } catch (IOException ignored) {
                /* best-effort in dev */
            }
            return;
        }

        s3Client.deleteObject(DeleteObjectRequest.builder()
                .bucket(bucketName)
                .key(s3Key)
                .build());
    }

    private void validateUploadFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_REQUIRED);
        }

        Path temp = null;
        try {
            temp = Files.createTempFile("media-multipart-", ".bin");
            file.transferTo(temp);

            byte[] header;
            try (InputStream in = Files.newInputStream(temp)) {
                header = in.readNBytes(64);
            }

            String sniffedImage = MediaMagicBytes.sniffImageContentType(header);
            String sniffedVideo = MediaMagicBytes.sniffVideoContentType(header);
            String sniffedPdf = MediaMagicBytes.sniffPdfContentType(header);
            String sniffed = !sniffedImage.isBlank() ? sniffedImage
                    : !sniffedVideo.isBlank() ? sniffedVideo
                    : sniffedPdf;

            if (sniffed.isBlank()) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
            }

            String declared = file.getContentType() != null ? file.getContentType() : "";
            if (!declared.isBlank() && !declared.equalsIgnoreCase(sniffed)
                    && !(declared.startsWith("video/") && sniffed.startsWith("video/"))) {
                if (!(ALLOWED_VIDEO_TYPES.contains(declared) && ALLOWED_VIDEO_TYPES.contains(sniffed))) {
                    throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
                }
            }

            long size = Files.size(temp);
            if (ALLOWED_VIDEO_TYPES.contains(sniffed)) {
                assertSizeWithinLimit(size, "VIDEO", MAX_VIDEO_BYTES);
                assertVideoDuration(temp);
            } else if (ALLOWED_IMAGE_TYPES.contains(sniffed)) {
                assertSizeWithinLimit(size, "IMAGE", MAX_IMAGE_BYTES);
                assertImageDimensions(temp, sniffed, ListingMediaLimits.MIN_IMAGE_EDGE_PX);
                assertImageQuality(temp);
            } else if (ALLOWED_DOCUMENT_TYPES.contains(sniffed)) {
                assertSizeWithinLimit(size, "DOCUMENT", MAX_DOCUMENT_BYTES);
            } else {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
            }
        } catch (ApiException e) {
            throw e;
        } catch (IOException e) {
            log.warn("Failed to read uploaded multipart file to a temp file: {}", e.toString());
            throw ApiErrors.badRequest(ErrorCode.MEDIA_STORAGE_READ_FAILED);
        } finally {
            if (temp != null) {
                try {
                    Files.deleteIfExists(temp);
                } catch (IOException ignored) {
                    /* best-effort */
                }
            }
        }
    }

    private String buildS3Key(Long carId, String originalFilename) {
        String ext = extensionFromFilename(originalFilename, null);
        return String.format("cars/%d/%s%s", carId, UUID.randomUUID(), ext);
    }

    private String extensionFromFilename(String filename, String contentType) {
        if (filename != null && filename.contains(".")) {
            return filename.substring(filename.lastIndexOf('.'));
        }
        if ("image/png".equals(contentType)) return ".png";
        if ("image/webp".equals(contentType)) return ".webp";
        if ("video/mp4".equals(contentType)) return ".mp4";
        if ("video/quicktime".equals(contentType)) return ".mov";
        if ("application/pdf".equals(contentType)) return ".pdf";
        return ".jpg";
    }

    public String publicUrlForKey(String s3Key) {
        if (!awsEnabled) {
            return localPublicUrl + "/" + s3Key.replaceFirst("^uploads/", "");
        }
        if (cdnBaseUrl != null && !cdnBaseUrl.isBlank()) {
            return stripTrailingSlash(cdnBaseUrl) + "/" + s3Key;
        }
        return String.format("https://%s.s3.%s.amazonaws.com/%s", bucketName, region, s3Key);
    }

    private static String stripTrailingSlash(String url) {
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    /**
     * Readable URL for private S3 objects (short-lived GET presign). Private: only
     * {@link #toReadableOwnDocumentUrl} may sign, and only the owner's own documents.
     * Local/dev URLs are returned unchanged.
     */
    private String toReadableUrl(String storedUrl) {
        if (storedUrl == null || storedUrl.isBlank() || !awsEnabled || s3Presigner == null) {
            return storedUrl;
        }
        try {
            String key = extractS3Key(storedUrl);
            if (key.isBlank() || key.startsWith("http")) {
                return storedUrl;
            }
            GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                    .bucket(bucketName)
                    .key(key)
                    .build();
            GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                    .signatureDuration(Duration.ofMinutes(30))
                    .getObjectRequest(getObjectRequest)
                    .build();
            return s3Presigner.presignGetObject(presignRequest).url().toString();
        } catch (Exception e) {
            log.warn("Failed to presign media URL: {}", storedUrl, e);
            return storedUrl;
        }
    }

    /**
     * Signed read link for a document of {@code ownerUserId} only — before, any stored string that
     * looked like a key got a 30-minute signed GET (MEDIA-SEC-008).
     */
    public String toReadableOwnDocumentUrl(String storedUrl, Long ownerUserId) {
        if (storedUrl == null || storedUrl.isBlank() || !awsEnabled || s3Presigner == null) {
            return storedUrl;
        }
        String relative = stripUploadsPrefix(extractS3Key(storedUrl));
        if (ownerUserId == null || relative.contains("..")
                || !relative.startsWith(ownerUserId + "/documents/")) {
            return null;
        }
        return toReadableUrl(storedUrl);
    }

    public List<String> toReadableOwnDocumentUrls(List<String> storedUrls, Long ownerUserId) {
        if (storedUrls == null || storedUrls.isEmpty()) {
            return List.of();
        }
        return storedUrls.stream()
                .map(url -> toReadableOwnDocumentUrl(url, ownerUserId))
                .filter(java.util.Objects::nonNull)
                .toList();
    }

    /** Extract storage key from a full public URL, or return the URL itself as fallback */
    public String extractS3Key(String url) {
        if (url == null) return "";
        if (!awsEnabled && url.startsWith(localPublicUrl)) {
            return url.substring(localPublicUrl.length() + 1);
        }
        if (cdnBaseUrl != null && !cdnBaseUrl.isBlank()) {
            String cdnPrefix = stripTrailingSlash(cdnBaseUrl) + "/";
            if (url.startsWith(cdnPrefix)) {
                return url.substring(cdnPrefix.length());
            }
        }
        String prefix = String.format("https://%s.s3.%s.amazonaws.com/", bucketName, region);
        if (url.startsWith(prefix)) {
            return url.substring(prefix.length());
        }
        int idx = url.indexOf(".amazonaws.com/");
        if (idx >= 0) {
            return url.substring(idx + ".amazonaws.com/".length());
        }
        return url;
    }

    private String requireOwnedRelativeKey(Long userId, String publicUrl) {
        if (publicUrl == null || publicUrl.isBlank()) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
        }
        if (!isOurStorageUrl(publicUrl)) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
        }
        String relative = stripUploadsPrefix(extractS3Key(publicUrl));
        if (relative.contains("..") || !OWNED_UPLOAD_PATH.matcher(relative).matches()) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_PATH_INVALID);
        }
        if (!relative.startsWith(userId + "/")) {
            throw ApiErrors.forbidden(ErrorCode.MEDIA_NOT_AUTHORIZED);
        }
        return relative;
    }

    /** Same as {@link #requireOwnedRelativeKey}, for a not-yet-signed-in guest's draft — the
     * "owner" is the draftId itself rather than a userId. */
    private String requireOwnedDraftRelativeKey(String draftId, String publicUrl) {
        if (publicUrl == null || publicUrl.isBlank()) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
        }
        if (!isOurStorageUrl(publicUrl)) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
        }
        String relative = stripUploadsPrefix(extractS3Key(publicUrl));
        if (relative.contains("..") || !DRAFT_UPLOAD_PATH.matcher(relative).matches()) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_PATH_INVALID);
        }
        if (!relative.startsWith("draft-" + draftId + "/")) {
            throw ApiErrors.forbidden(ErrorCode.MEDIA_NOT_AUTHORIZED);
        }
        return relative;
    }

    private String requireOurRelativeKey(String publicUrl) {
        if (publicUrl == null || publicUrl.isBlank()) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
        }
        if (!isOurStorageUrl(publicUrl)) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
        }
        String extracted = extractS3Key(publicUrl);
        String relative = stripUploadsPrefix(extracted);
        if (relative.contains("..")
                || !(OWNED_UPLOAD_PATH.matcher(relative).matches()
                || DRAFT_UPLOAD_PATH.matcher(relative).matches()
                || LEGACY_CAR_MEDIA_PATH.matcher(relative).matches())) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_PATH_INVALID);
        }
        return relative;
    }

    private boolean isOurStorageUrl(String url) {
        if (!awsEnabled) {
            return url.startsWith(localPublicUrl + "/") || url.startsWith(localPublicUrl);
        }
        if (cdnBaseUrl != null && !cdnBaseUrl.isBlank() && url.startsWith(stripTrailingSlash(cdnBaseUrl) + "/")) {
            return true;
        }
        if (bucketName == null || bucketName.isBlank() || region == null || region.isBlank()) {
            return false;
        }
        // exact host only — "contains the bucket name" accepted evil-<bucket>.s3… (MEDIA-SEC-009)
        String canonical = String.format("https://%s.s3.%s.amazonaws.com/", bucketName, region);
        return url.startsWith(canonical);
    }

    private static String stripUploadsPrefix(String key) {
        if (key == null) return "";
        return key.startsWith("uploads/") ? key.substring("uploads/".length()) : key;
    }

    private String toObjectKey(String relativeKey) {
        if (!awsEnabled) {
            return relativeKey;
        }
        if (relativeKey.startsWith("uploads/") || relativeKey.startsWith("cars/")) {
            return relativeKey;
        }
        return "uploads/" + relativeKey;
    }

    /** @param dimensions decoded pixel size for an image/logo (null for video/document, or if
     * validation didn't reach the decode step) — confirmUpload gets it straight from this same
     * read, no second fetch+decode required.
     * @param videoTrim {startSeconds, durationSeconds} ffmpeg should encode — null for "encode
     * the whole video" (every non-VIDEO kind, and VIDEO already within MAX_VIDEO_SECONDS). */
    private record MediaValidationResult(MediaImageProbe.Dimensions dimensions, double[] videoTrim) {}

    private MediaValidationResult validateStoredObject(
            String relativeKey, String mediaType, Double trimStartSeconds, Double trimEndSeconds) {
        String kind = mediaType != null ? mediaType.trim().toUpperCase(Locale.ROOT) : "IMAGE";
        long maxBytes = switch (kind) {
            case "VIDEO" -> MAX_VIDEO_BYTES;
            case "DOCUMENT" -> MAX_DOCUMENT_BYTES;
            default -> MAX_IMAGE_BYTES;
        };

        String objectKey = toObjectKey(relativeKey);
        Path materialised = null;
        Path temp = null;
        try {
            if (awsEnabled) {
                if (s3Client == null) {
                    throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
                }
                try {
                    HeadObjectResponse head = s3Client.headObject(HeadObjectRequest.builder()
                            .bucket(bucketName)
                            .key(objectKey)
                            .build());
                    long size = head.contentLength() != null ? head.contentLength() : 0L;
                    assertSizeWithinLimit(size, kind, maxBytes);

                    if ("DOCUMENT".equals(kind)) {
                        byte[] header = readS3HeaderBytes(objectKey);
                        String sniffed = sniffContentType(header);
                        if (!matchesExpectedMedia(kind, sniffed)) {
                            throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
                        }
                        return new MediaValidationResult(null, null);
                    }

                    temp = Files.createTempFile("media-validate-", ".bin");
                    downloadS3Object(objectKey, temp, kind, maxBytes);
                    materialised = temp;
                } catch (NoSuchKeyException e) {
                    throw ApiErrors.notFound(ErrorCode.MEDIA_NOT_FOUND);
                } catch (S3Exception e) {
                    if (e.statusCode() == 404) {
                        throw ApiErrors.notFound(ErrorCode.MEDIA_NOT_FOUND);
                    }
                    log.warn("S3 validate failed for key={}: {}", objectKey, e.awsErrorDetails());
                    throw ApiErrors.badRequest(ErrorCode.MEDIA_STORAGE_READ_FAILED);
                } catch (IOException e) {
                    log.warn("Failed to download S3 object key={} for validation: {}", objectKey, e.toString());
                    throw ApiErrors.badRequest(ErrorCode.MEDIA_STORAGE_READ_FAILED);
                }
            } else {
                Path target = Paths.get(localStoragePath).resolve(relativeKey).normalize();
                Path root = Paths.get(localStoragePath).normalize().toAbsolutePath();
                if (!target.toAbsolutePath().startsWith(root) || !Files.isRegularFile(target)) {
                    throw ApiErrors.notFound(ErrorCode.MEDIA_NOT_FOUND);
                }
                try {
                    assertSizeWithinLimit(Files.size(target), kind, maxBytes);
                } catch (IOException e) {
                    log.warn("Failed to read local media file size at {}: {}", target, e.toString());
                    throw ApiErrors.badRequest(ErrorCode.MEDIA_STORAGE_READ_FAILED);
                }
                materialised = target;
            }

            byte[] header;
            try (InputStream in = Files.newInputStream(materialised)) {
                header = in.readNBytes(64);
            } catch (IOException e) {
                log.warn("Failed to read header bytes from {} for validation: {}", materialised, e.toString());
                throw ApiErrors.badRequest(ErrorCode.MEDIA_STORAGE_READ_FAILED);
            }

            String sniffed = sniffContentType(header);
            if (!matchesExpectedMedia(kind, sniffed)) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
            }

            if ("VIDEO".equals(kind)) {
                double[] trim = resolveVideoTrim(materialised, trimStartSeconds, trimEndSeconds);
                return new MediaValidationResult(null, trim);
            } else if ("COVER".equals(kind)) {
                try {
                    return new MediaValidationResult(CoverImageValidator.validate(Files.readAllBytes(materialised)), null);
                } catch (IOException e) {
                    throw ApiErrors.badRequest(ErrorCode.MEDIA_STORAGE_READ_FAILED);
                }
            } else if ("LOGO".equals(kind)) {
                // Logos are small brand marks, not photos — skip the blur/framing/screenshot heuristics.
                return new MediaValidationResult(assertImageDimensions(materialised, sniffed, minEdgePxFor(kind)), null);
            } else if (!"DOCUMENT".equals(kind)) {
                MediaImageProbe.Dimensions dim = assertImageDimensions(materialised, sniffed, minEdgePxFor(kind));
                assertImageQuality(materialised);
                return new MediaValidationResult(dim, null);
            }
            return new MediaValidationResult(null, null);
        } finally {
            if (temp != null) {
                try {
                    Files.deleteIfExists(temp);
                } catch (IOException ignored) {
                    /* best-effort */
                }
            }
        }
    }

    private void assertSizeWithinLimit(long size, String kind, long maxBytes) {
        if (size <= 0) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
        }
        if (size > maxBytes) {
            throw ApiErrors.badRequest(switch (kind) {
                case "VIDEO" -> ErrorCode.MEDIA_VIDEO_TOO_LARGE;
                case "DOCUMENT" -> ErrorCode.MEDIA_DOCUMENT_TOO_LARGE;
                default -> ErrorCode.MEDIA_IMAGE_TOO_LARGE;
            });
        }
    }

    private MediaImageProbe.Dimensions assertImageDimensions(Path path, String contentType, int minEdgePx) {
        try {
            MediaImageProbe.Dimensions dim = MediaImageProbe.readDimensions(path, contentType);
            assertImageDimensionsWithinRange(dim, minEdgePx);
            return dim;
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.warn("Image dimension probe failed for {}: {}", path, e.toString());
            throw ApiErrors.badRequest(ErrorCode.MEDIA_DECODE_FAILED);
        }
    }

    /** Reports the actual detected size and the required range so the user knows exactly what failed. */
    private void assertImageDimensionsWithinRange(MediaImageProbe.Dimensions dim, int minEdgePx) {
        int minEdge = Math.min(dim.width(), dim.height());
        int maxEdge = Math.max(dim.width(), dim.height());
        long pixels = (long) dim.width() * dim.height();
        // Each edge can individually sit under MAX_IMAGE_EDGE_PX (10,000) while their product
        // still forces a ~400MB BufferedImage on the full decode MediaImageQualityProbe does
        // right after this check — a total-pixel cap is the guard that actually bounds that,
        // the same one CoverImageValidator already enforces for cover photos.
        if (minEdge < minEdgePx || maxEdge > ListingMediaLimits.MAX_IMAGE_EDGE_PX
                || pixels > ListingMediaLimits.MAX_IMAGE_PIXELS) {
            throw ApiErrors.of(ErrorCode.MEDIA_IMAGE_DIMENSIONS, HttpStatus.BAD_REQUEST, Map.of(
                    "width", dim.width(),
                    "height", dim.height(),
                    "min", minEdgePx,
                    "max", ListingMediaLimits.MAX_IMAGE_EDGE_PX
            ));
        }
    }

    private static int minEdgePxFor(String kind) {
        return switch (kind) {
            case "LOGO" -> ListingMediaLimits.MIN_LOGO_EDGE_PX;
            case "COVER" -> ListingMediaLimits.MIN_COVER_EDGE_PX;
            default -> ListingMediaLimits.MIN_IMAGE_EDGE_PX;
        };
    }

    private void assertImageQuality(Path path) {
        try {
            MediaImageQualityProbe.QualityIssue issue = MediaImageQualityProbe.inspect(path);
            if (issue == null) {
                return;
            }
            throw ApiErrors.badRequest(switch (issue) {
                case BLURRY -> ErrorCode.MEDIA_IMAGE_BLURRY;
                case FRAMED -> ErrorCode.MEDIA_IMAGE_FRAMED;
                case SCREENSHOT -> ErrorCode.MEDIA_IMAGE_SCREENSHOT;
            });
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.warn("Image quality probe failed for {}: {}", path, e.toString());
            throw ApiErrors.badRequest(ErrorCode.MEDIA_PROBE_FAILED);
        }
    }

    /** Legacy multipart upload path only (POST /api/cars/{carId}/media) — simple hard cap, no
     * trim support there (that flow has no trim-UI client to produce trimStart/trimEnd). The
     * presign/confirm flow uses resolveVideoTrim below instead. */
    private void assertVideoDuration(Path path) {
        try {
            double seconds = MediaVideoProbe.readDurationSeconds(path);
            if (seconds < ListingMediaLimits.MIN_VIDEO_SECONDS
                    || seconds > ListingMediaLimits.MAX_VIDEO_SECONDS) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_VIDEO_DURATION);
            }
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.warn("Video duration probe failed for {}: {}", path, e.toString());
            throw ApiErrors.badRequest(ErrorCode.MEDIA_PROBE_FAILED);
        }
    }

    /**
     * Resolves what ffmpeg should encode for a confirmed video upload:
     * - source already within [MIN_VIDEO_SECONDS, MAX_VIDEO_SECONDS]: returns null (encode as-is,
     *   trimStart/trimEnd are ignored even if sent).
     * - source longer than MAX_VIDEO_SECONDS but within MAX_RAW_VIDEO_SECONDS_BEFORE_TRIM: a
     *   valid [trimStartSeconds, trimEndSeconds) range is REQUIRED — the client's trim UI must
     *   have shown and the user must have picked a range — producing a {@code
     *   MEDIA_VIDEO_TRIM_REQUIRED}/{@code MEDIA_VIDEO_TRIM_INVALID} rejection otherwise.
     * - shorter than MIN_VIDEO_SECONDS, or longer than MAX_RAW_VIDEO_SECONDS_BEFORE_TRIM even
     *   with trimming: rejected outright with MEDIA_VIDEO_DURATION — not a realistic listing clip.
     * @return {startSeconds, durationSeconds} for ffmpeg's -ss/-t, or null for "whole video".
     */
    private double[] resolveVideoTrim(Path path, Double trimStartSeconds, Double trimEndSeconds) {
        double sourceSeconds;
        try {
            sourceSeconds = MediaVideoProbe.readDurationSeconds(path);
        } catch (Exception e) {
            log.warn("Video duration probe failed for {}: {}", path, e.toString());
            throw ApiErrors.badRequest(ErrorCode.MEDIA_PROBE_FAILED);
        }

        if (sourceSeconds < ListingMediaLimits.MIN_VIDEO_SECONDS
                || sourceSeconds > ListingMediaLimits.MAX_RAW_VIDEO_SECONDS_BEFORE_TRIM) {
            throw ApiErrors.of(ErrorCode.MEDIA_VIDEO_DURATION, HttpStatus.BAD_REQUEST, Map.of(
                    "durationSeconds", sourceSeconds,
                    "min", ListingMediaLimits.MIN_VIDEO_SECONDS,
                    "max", ListingMediaLimits.MAX_VIDEO_SECONDS));
        }
        if (sourceSeconds <= ListingMediaLimits.MAX_VIDEO_SECONDS) {
            return null;
        }

        if (trimStartSeconds == null || trimEndSeconds == null) {
            throw ApiErrors.of(ErrorCode.MEDIA_VIDEO_TRIM_REQUIRED, HttpStatus.BAD_REQUEST, Map.of(
                    "durationSeconds", sourceSeconds,
                    "max", ListingMediaLimits.MAX_VIDEO_SECONDS));
        }
        double trimmedLength = trimEndSeconds - trimStartSeconds;
        // 0.5s tolerance: the browser's <video>.duration and our own box-parsed duration can
        // differ by a hair due to container/probe rounding — never reject a client that picked
        // "the whole clip" as its range just because of that drift.
        if (trimStartSeconds < 0 || trimEndSeconds > sourceSeconds + 0.5
                || trimmedLength < ListingMediaLimits.MIN_VIDEO_SECONDS
                || trimmedLength > ListingMediaLimits.MAX_VIDEO_SECONDS) {
            throw ApiErrors.of(ErrorCode.MEDIA_VIDEO_TRIM_INVALID, HttpStatus.BAD_REQUEST, Map.of(
                    "trimStart", trimStartSeconds, "trimEnd", trimEndSeconds, "sourceDuration", sourceSeconds,
                    "min", ListingMediaLimits.MIN_VIDEO_SECONDS, "max", ListingMediaLimits.MAX_VIDEO_SECONDS));
        }
        return new double[]{trimStartSeconds, trimmedLength};
    }

    private void downloadS3Object(String objectKey, Path target, String kind, long maxBytes) throws IOException {
        GetObjectRequest get = GetObjectRequest.builder()
                .bucket(bucketName)
                .key(objectKey)
                .build();
        try (ResponseInputStream<GetObjectResponse> stream = s3Client.getObject(get)) {
            try (var out = Files.newOutputStream(target)) {
                byte[] buffer = new byte[8192];
                long total = 0;
                int count;
                while ((count = stream.read(buffer)) != -1) {
                    total += count;
                    if (total > maxBytes) { stream.abort(); assertSizeWithinLimit(total, kind, maxBytes); }
                    out.write(buffer, 0, count);
                }
                assertSizeWithinLimit(total, kind, maxBytes);
            }
        }
    }

    private byte[] readS3HeaderBytes(String objectKey) {
        GetObjectRequest get = GetObjectRequest.builder()
                .bucket(bucketName)
                .key(objectKey)
                .range("bytes=0-63")
                .build();
        try (ResponseInputStream<GetObjectResponse> stream = s3Client.getObject(get)) {
            return stream.readNBytes(64);
        } catch (IOException e) {
            log.warn("Failed to read S3 header bytes for key={}: {}", objectKey, e.toString());
            throw ApiErrors.badRequest(ErrorCode.MEDIA_STORAGE_READ_FAILED);
        }
    }

    private String sniffContentType(byte[] header) {
        String image = MediaMagicBytes.sniffImageContentType(header);
        if (!image.isBlank()) return image;
        String video = MediaMagicBytes.sniffVideoContentType(header);
        if (!video.isBlank()) return video;
        return MediaMagicBytes.sniffPdfContentType(header);
    }

    private boolean matchesExpectedMedia(String kind, String sniffed) {
        if (sniffed == null || sniffed.isBlank()) return false;
        return switch (kind) {
            case "VIDEO" -> ALLOWED_VIDEO_TYPES.contains(sniffed);
            case "DOCUMENT" -> ALLOWED_DOCUMENT_TYPES.contains(sniffed);
            default -> ALLOWED_IMAGE_TYPES.contains(sniffed);
        };
    }

    private void deleteStoredObjectQuietly(String objectKey) {
        try {
            deleteFromS3(objectKey);
        } catch (Exception e) {
            log.warn("Failed to delete rejected upload key={}", objectKey, e);
        }
    }
}
