package com.cars.media;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.media.dto.PresignRequest;
import com.cars.media.dto.PresignResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Security-sensitive media gates in local-storage mode (aws disabled — the default off-AWS
 * profile): presign type/size validation, and the ownership / path-traversal checks that
 * confirmUpload runs before trusting a client-supplied "I uploaded this" URL.
 */
@SpringBootTest
class MediaServiceValidationTest {

    private static final long TEST_USER_ID = 424242L;

    @Autowired private MediaService mediaService;

    @Value("${app.media.local.public-url:http://localhost:8080/media/files}")
    private String localPublicUrl;

    @Value("${app.media.local.storage-path:./data/uploads}")
    private String localStoragePath;

    private PresignRequest imageRequest(String contentType, Long fileSize) {
        PresignRequest request = new PresignRequest();
        request.setFilename("photo.jpg");
        request.setContentType(contentType);
        request.setMediaType("IMAGE");
        request.setFileSize(fileSize);
        return request;
    }

    // ─── Presign validation ─────────────────────────────────────────────────

    @Test
    void presign_validImage_returnsUserScopedUrls() {
        PresignResponse response = mediaService.createPresignedUpload(
                TEST_USER_ID, imageRequest("image/jpeg", 1024L));

        assertNotNull(response.getUploadUrl());
        assertTrue(response.getPublicUrl().contains("/" + TEST_USER_ID + "/photos/"),
                "public url must be scoped to the uploader's folder: " + response.getPublicUrl());
    }

    @Test
    void presign_unsupportedContentType_rejected() {
        ApiException ex = assertThrows(ApiException.class,
                () -> mediaService.createPresignedUpload(TEST_USER_ID, imageRequest("image/gif", 1024L)));
        assertEquals(ErrorCode.MEDIA_UNSUPPORTED_TYPE, ex.getErrorCode());

        ApiException svg = assertThrows(ApiException.class,
                () -> mediaService.createPresignedUpload(TEST_USER_ID, imageRequest("image/svg+xml", 1024L)));
        assertEquals(ErrorCode.MEDIA_UNSUPPORTED_TYPE, svg.getErrorCode());
    }

    @Test
    void presign_oversizedImage_rejected() {
        ApiException ex = assertThrows(ApiException.class,
                () -> mediaService.createPresignedUpload(
                        TEST_USER_ID, imageRequest("image/jpeg", ListingMediaLimits.MAX_IMAGE_BYTES + 1)));
        assertEquals(ErrorCode.MEDIA_IMAGE_TOO_LARGE, ex.getErrorCode());
    }

    @Test
    void presign_oversizedVideo_rejected() {
        PresignRequest request = new PresignRequest();
        request.setFilename("clip.mp4");
        request.setContentType("video/mp4");
        request.setMediaType("VIDEO");
        request.setFileSize(ListingMediaLimits.MAX_VIDEO_BYTES + 1);

        ApiException ex = assertThrows(ApiException.class,
                () -> mediaService.createPresignedUpload(TEST_USER_ID, request));
        assertEquals(ErrorCode.MEDIA_VIDEO_TOO_LARGE, ex.getErrorCode());
    }

    // ─── confirmUpload gate: URL trust boundary ─────────────────────────────

    @Test
    void confirm_foreignHostUrl_rejected() {
        ApiException ex = assertThrows(ApiException.class,
                () -> mediaService.confirmUpload(
                        TEST_USER_ID, "https://evil.example.com/" + TEST_USER_ID + "/photos/a.jpg", "IMAGE"));
        assertEquals(ErrorCode.MEDIA_URL_INVALID, ex.getErrorCode());
    }

    @Test
    void confirm_pathTraversal_rejected() {
        ApiException ex = assertThrows(ApiException.class,
                () -> mediaService.confirmUpload(
                        TEST_USER_ID, localPublicUrl + "/" + TEST_USER_ID + "/photos/../../etc/passwd", "IMAGE"));
        assertEquals(ErrorCode.MEDIA_PATH_INVALID, ex.getErrorCode());
    }

    @Test
    void confirm_anotherUsersFolder_forbidden() {
        ApiException ex = assertThrows(ApiException.class,
                () -> mediaService.confirmUpload(
                        TEST_USER_ID, localPublicUrl + "/999999/photos/someones.jpg", "IMAGE"));
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, ex.getErrorCode());
    }

    // ─── confirmUpload: stored-object validation ────────────────────────────

    @Test
    void confirm_realStoredImage_passes_thenContentSniffCatchesFakes() throws Exception {
        String fileName = "e2e-confirm-" + ThreadLocalRandom.current().nextInt(1_000_000) + ".jpg";
        String relative = TEST_USER_ID + "/photos/" + fileName;
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        try {
            // Valid: ≥640px short edge, high-frequency content so the blur probe passes.
            writeNoisyJpeg(stored.toFile(), 800, 700);
            PresignResponse ok = mediaService.confirmUpload(
                    TEST_USER_ID, localPublicUrl + "/" + relative, "IMAGE");
            assertEquals(localPublicUrl + "/" + relative, ok.getPublicUrl());

            // Content sniffing: a .jpg name holding non-image bytes must not confirm.
            // (confirmUpload deletes the failed object itself as a spam guard.)
            Files.write(stored, "#!/bin/sh\necho pwned".getBytes());
            ApiException ex = assertThrows(ApiException.class,
                    () -> mediaService.confirmUpload(TEST_USER_ID, localPublicUrl + "/" + relative, "IMAGE"));
            assertEquals(ErrorCode.MEDIA_UNSUPPORTED_TYPE, ex.getErrorCode());
        } finally {
            Files.deleteIfExists(stored);
        }
    }

    @Test
    void confirm_tooSmallImage_rejectedByDimensionGate() throws Exception {
        String fileName = "e2e-small-" + ThreadLocalRandom.current().nextInt(1_000_000) + ".jpg";
        String relative = TEST_USER_ID + "/photos/" + fileName;
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        try {
            writeNoisyJpeg(stored.toFile(), 320, 240);
            ApiException ex = assertThrows(ApiException.class,
                    () -> mediaService.confirmUpload(TEST_USER_ID, localPublicUrl + "/" + relative, "IMAGE"));
            assertEquals(ErrorCode.MEDIA_IMAGE_DIMENSIONS, ex.getErrorCode());
        } finally {
            Files.deleteIfExists(stored);
        }
    }

    private static void writeNoisyJpeg(File target, int width, int height) throws Exception {
        BufferedImage img = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {
                img.setRGB(x, y, ((x * 31 + y * 17) % 255 << 16) | ((x * 7) % 255 << 8) | ((y * 13) % 255));
            }
        }
        ImageIO.write(img, "jpg", target);
    }
}
