package com.cars.media;

import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class MediaService {

    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of(
            "image/jpeg", "image/png", "image/webp"
    );
    private static final Set<String> ALLOWED_VIDEO_TYPES = Set.of(
            "video/mp4", "video/quicktime"
    );
    private static final long MAX_IMAGE_BYTES = 10 * 1024 * 1024L;
    private static final long MAX_VIDEO_BYTES = 200 * 1024 * 1024L;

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
        boolean isVideo = "VIDEO".equalsIgnoreCase(request.getMediaType());

        if (isVideo) {
            if (!ALLOWED_VIDEO_TYPES.contains(contentType)) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
            }
            if (request.getFileSize() != null && request.getFileSize() > MAX_VIDEO_BYTES) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_VIDEO_TOO_LARGE);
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
        String folder = isVideo ? "videos" : "photos";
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

    @Transactional
    public List<CarMedia> uploadMedia(Long carId, Long userId, List<MultipartFile> files) throws IOException {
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
        List<CarMedia> saved = new java.util.ArrayList<>();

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

            saved.add(carMediaRepository.save(media));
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
        String contentType = file.getContentType() != null ? file.getContentType() : "";
        boolean isVideo = contentType.startsWith("video");
        if (isVideo) {
            if (!ALLOWED_VIDEO_TYPES.contains(contentType)) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
            }
            if (file.getSize() > MAX_VIDEO_BYTES) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_VIDEO_TOO_LARGE);
            }
        } else {
            if (!ALLOWED_IMAGE_TYPES.contains(contentType)) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
            }
            if (file.getSize() > MAX_IMAGE_BYTES) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_IMAGE_TOO_LARGE);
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
        return ".jpg";
    }

    public String publicUrlForKey(String s3Key) {
        if (!awsEnabled) {
            return localPublicUrl + "/" + s3Key.replaceFirst("^uploads/", "");
        }
        return String.format("https://%s.s3.%s.amazonaws.com/%s", bucketName, region, s3Key);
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
