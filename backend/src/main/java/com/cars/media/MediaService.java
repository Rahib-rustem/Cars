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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.util.List;
import java.util.Set;
import java.util.UUID;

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
    private static final long MAX_IMAGE_BYTES = 10 * 1024 * 1024L;
    private static final long MAX_VIDEO_BYTES = 200 * 1024 * 1024L;
    private static final long MAX_DOCUMENT_BYTES = 10 * 1024 * 1024L;

    private final CarRepository carRepository;
    private final CarMediaRepository carMediaRepository;
    private final S3Client s3Client;
    private final S3Presigner s3Presigner;

    @Value("${app.aws.enabled:false}")
    private boolean awsEnabled;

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

    public MediaService(
            CarRepository carRepository,
            CarMediaRepository carMediaRepository,
            @Autowired(required = false) S3Client s3Client,
            @Autowired(required = false) S3Presigner s3Presigner
    ) {
        this.carRepository = carRepository;
        this.carMediaRepository = carMediaRepository;
        this.s3Client = s3Client;
        this.s3Presigner = s3Presigner;
    }

    /** Pre-create upload — user uploads before listing exists */
    public PresignResponse createPresignedUpload(Long userId, PresignRequest request) {
        String contentType = request.getContentType() != null ? request.getContentType() : "image/jpeg";
        String mediaType = request.getMediaType() != null ? request.getMediaType().trim().toUpperCase() : "IMAGE";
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
                throw ApiErrors.badRequest(ErrorCode.MEDIA_IMAGE_TOO_LARGE);
            }
        } else {
            if (!ALLOWED_IMAGE_TYPES.contains(contentType)) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
            }
            if (request.getFileSize() != null && request.getFileSize() > MAX_IMAGE_BYTES) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_IMAGE_TOO_LARGE);
            }
        }

        String ext = extensionFromFilename(request.getFilename(), contentType);
        String folder = isVideo ? "videos" : isDocument ? "documents" : "photos";
        String storageKey = String.format("%d/%s/%s%s", userId, folder, UUID.randomUUID(), ext);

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
     * Download a remote image and store it in S3 / local storage.
     * Never persist the source URL — always re-host the bytes.
     */
    public PresignResponse importFromUrl(Long userId, String rawUrl) {
        URI uri = parsePublicHttpUrl(rawUrl);
        assertHostAllowed(uri);

        byte[] bytes;
        String contentType;
        try {
            HttpClient client = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(10))
                    .followRedirects(HttpClient.Redirect.NORMAL)
                    .build();
            HttpRequest httpRequest = HttpRequest.newBuilder(uri)
                    .timeout(Duration.ofSeconds(25))
                    .header("User-Agent", "Avtoline-MediaImport/1.0")
                    .GET()
                    .build();
            HttpResponse<byte[]> response = client.send(httpRequest, HttpResponse.BodyHandlers.ofByteArray());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FETCH_FAILED);
            }
            bytes = response.body();
            contentType = response.headers().firstValue("Content-Type")
                    .map(v -> v.split(";")[0].trim().toLowerCase())
                    .orElse("");
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FETCH_FAILED);
        }

        if (bytes == null || bytes.length == 0) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FETCH_FAILED);
        }
        if (bytes.length > MAX_IMAGE_BYTES) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_IMAGE_TOO_LARGE);
        }

        // Sniff from magic bytes when header is missing/wrong
        if (!ALLOWED_IMAGE_TYPES.contains(contentType)) {
            contentType = sniffImageContentType(bytes);
        }
        if (!ALLOWED_IMAGE_TYPES.contains(contentType)) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
        }

        String ext = extensionFromFilename(null, contentType);
        String storageKey = String.format("%d/photos/%s%s", userId, UUID.randomUUID(), ext);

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
        String host = uri.getHost().toLowerCase();
        if (host.equals("localhost")
                || host.equals("127.0.0.1")
                || host.equals("0.0.0.0")
                || host.equals("::1")
                || host.endsWith(".local")
                || host.endsWith(".internal")
                || host.equals("metadata.google.internal")
                || host.startsWith("169.254.")
                || host.startsWith("10.")
                || host.startsWith("192.168.")
                || host.matches("172\\.(1[6-9]|2[0-9]|3[0-1])\\..*")) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FORBIDDEN_HOST);
        }
    }

    private String sniffImageContentType(byte[] bytes) {
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (bytes.length >= 8
                && bytes[0] == (byte) 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47) {
            return "image/png";
        }
        if (bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return "image/webp";
        }
        return "";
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
        if (files.size() > 20) {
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
        byte[] header;
        try {
            header = file.getInputStream().readNBytes(16);
        } catch (IOException e) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
        }

        String sniffedImage = sniffImageContentType(header);
        String sniffedVideo = sniffVideoContentType(header);
        String sniffedPdf = sniffPdfContentType(header);
        String sniffed = !sniffedImage.isBlank() ? sniffedImage
                : !sniffedVideo.isBlank() ? sniffedVideo
                : sniffedPdf;

        if (sniffed.isBlank()) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
        }

        String declared = file.getContentType() != null ? file.getContentType() : "";
        if (!declared.isBlank() && !declared.equalsIgnoreCase(sniffed)
                && !(declared.startsWith("video/") && sniffed.startsWith("video/"))) {
            // Allow minor video subtype mismatch only when both are allowed videos.
            if (!(ALLOWED_VIDEO_TYPES.contains(declared) && ALLOWED_VIDEO_TYPES.contains(sniffed))) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
            }
        }

        if (ALLOWED_VIDEO_TYPES.contains(sniffed)) {
            if (file.getSize() > MAX_VIDEO_BYTES) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_VIDEO_TOO_LARGE);
            }
        } else if (ALLOWED_IMAGE_TYPES.contains(sniffed)) {
            if (file.getSize() > MAX_IMAGE_BYTES) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_IMAGE_TOO_LARGE);
            }
        } else if (ALLOWED_DOCUMENT_TYPES.contains(sniffed)) {
            if (file.getSize() > MAX_DOCUMENT_BYTES) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_DOCUMENT_TOO_LARGE);
            }
        } else {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
        }
    }

    private String sniffVideoContentType(byte[] bytes) {
        // ISO BMFF / MP4 / MOV: ....ftyp
        if (bytes.length >= 8
                && bytes[4] == 'f' && bytes[5] == 't' && bytes[6] == 'y' && bytes[7] == 'p') {
            return "video/mp4";
        }
        return "";
    }

    private String sniffPdfContentType(byte[] bytes) {
        if (bytes.length >= 5
                && bytes[0] == '%' && bytes[1] == 'P' && bytes[2] == 'D' && bytes[3] == 'F' && bytes[4] == '-') {
            return "application/pdf";
        }
        return "";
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
        return String.format("https://%s.s3.%s.amazonaws.com/%s", bucketName, region, s3Key);
    }

    /**
     * Readable URL for private S3 objects (short-lived GET presign).
     * Local/dev URLs are returned unchanged.
     */
    public String toReadableUrl(String storedUrl) {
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

    public List<String> toReadableUrls(List<String> storedUrls) {
        if (storedUrls == null || storedUrls.isEmpty()) {
            return storedUrls == null ? List.of() : storedUrls;
        }
        return storedUrls.stream().map(this::toReadableUrl).toList();
    }

    /** Extract storage key from a full public URL, or return the URL itself as fallback */
    public String extractS3Key(String url) {
        if (url == null) return "";
        if (!awsEnabled && url.startsWith(localPublicUrl)) {
            return url.substring(localPublicUrl.length() + 1);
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
}
