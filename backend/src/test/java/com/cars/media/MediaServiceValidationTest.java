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

    private PresignRequest documentRequest(String contentType, Long fileSize) {
        PresignRequest request = new PresignRequest();
        request.setFilename(contentType.equals("application/pdf") ? "certificate.pdf" : "certificate.jpg");
        request.setContentType(contentType);
        request.setMediaType("DOCUMENT");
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
    void presign_sameMobileUploadKey_isDeterministicAndUserScoped() {
        PresignRequest request = imageRequest("image/jpeg", 1024L);
        request.setUploadKey("0123456789abcdef0123456789abcdef");

        PresignResponse first = mediaService.createPresignedUpload(TEST_USER_ID, request);
        PresignResponse retry = mediaService.createPresignedUpload(TEST_USER_ID, request);

        assertEquals(first.getPublicUrl(), retry.getPublicUrl());
        assertTrue(first.getPublicUrl().contains(
                "/" + TEST_USER_ID + "/photos/0123456789abcdef0123456789abcdef.jpg"));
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

    @Test
    void presign_exactImageLimit_acceptsAllSupportedFormats() {
        for (String contentType : new String[]{"image/jpeg", "image/png", "image/webp"}) {
            PresignResponse response = mediaService.createPresignedUpload(
                    TEST_USER_ID, imageRequest(contentType, ListingMediaLimits.MAX_IMAGE_BYTES));
            assertNotNull(response.getUploadUrl());
        }
    }

    @Test
    void presign_exactVideoLimit_acceptsMp4AndMov() {
        for (String contentType : new String[]{"video/mp4", "video/quicktime"}) {
            PresignRequest request = new PresignRequest();
            request.setFilename(contentType.equals("video/mp4") ? "clip.mp4" : "clip.mov");
            request.setContentType(contentType);
            request.setMediaType("VIDEO");
            request.setFileSize(ListingMediaLimits.MAX_VIDEO_BYTES);

            PresignResponse response = mediaService.createPresignedUpload(TEST_USER_ID, request);
            assertNotNull(response.getUploadUrl());
        }
    }

    @Test
    void presign_document_acceptsOnlyPdfWithinLimit() {
        PresignRequest pdf = documentRequest("application/pdf", 3 * 1024 * 1024L);
        assertNotNull(mediaService.createPresignedUpload(TEST_USER_ID, pdf).getUploadUrl());

        for (String imageType : new String[]{"image/jpeg", "image/png", "image/webp"}) {
            ApiException imageError = assertThrows(ApiException.class,
                    () -> mediaService.createPresignedUpload(
                            TEST_USER_ID, documentRequest(imageType, 1024L)));
            assertEquals(ErrorCode.MEDIA_UNSUPPORTED_TYPE, imageError.getErrorCode());
        }

        ApiException sizeError = assertThrows(ApiException.class,
                () -> mediaService.createPresignedUpload(
                        TEST_USER_ID, documentRequest("application/pdf", 3 * 1024 * 1024L + 1)));
        assertEquals(ErrorCode.MEDIA_DOCUMENT_TOO_LARGE, sizeError.getErrorCode());
    }

    /**
     * Regression: LOGO and COVER were valid @Pattern-accepted mediaType values on the DTO, but
     * createPresignedUpload's own allow-list only had IMAGE/VIDEO/DOCUMENT — every file-picker
     * logo or salon cover-photo upload failed at the presign step before ever reaching the
     * dimension check that's actually meant to gate them.
     */
    @Test
    void presign_logoAndCoverMediaTypes_accepted() {
        PresignRequest logo = imageRequest("image/jpeg", 1024L);
        logo.setMediaType("LOGO");
        assertNotNull(mediaService.createPresignedUpload(TEST_USER_ID, logo).getUploadUrl());

        PresignRequest cover = imageRequest("image/jpeg", 1024L);
        cover.setMediaType("COVER");
        assertNotNull(mediaService.createPresignedUpload(TEST_USER_ID, cover).getUploadUrl());
    }

    @Test
    void presign_unknownMediaType_rejectedInsteadOfTreatedAsImage() {
        PresignRequest request = imageRequest("image/jpeg", 1024L);
        request.setMediaType("AUDIO");

        ApiException ex = assertThrows(ApiException.class,
                () -> mediaService.createPresignedUpload(TEST_USER_ID, request));

        assertEquals(ErrorCode.MEDIA_UNSUPPORTED_TYPE, ex.getErrorCode());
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

    @Test
    void discard_ownedPendingUpload_deletesStoredObject() throws Exception {
        String relative = TEST_USER_ID + "/photos/orphan-" + ThreadLocalRandom.current().nextInt() + ".jpg";
        Path file = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(file.getParent());
        Files.write(file, new byte[]{1, 2, 3});

        mediaService.discardPendingUpload(TEST_USER_ID, localPublicUrl + "/" + relative);

        assertTrue(Files.notExists(file));
    }

    @Test
    void discard_anotherUsersUpload_isForbidden() {
        ApiException ex = assertThrows(ApiException.class,
                () -> mediaService.discardPendingUpload(
                        TEST_USER_ID, localPublicUrl + "/999999/photos/orphan.jpg"));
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

    /**
     * Regression for the reported production bug: a 1500x615 salon cover/banner photo was
     * rejected with media.image_dimensions (min 640) because confirmUpload always applied the
     * listing-photo 640px floor, even to wide-format cover images that are short by design.
     * COVER now gets its own, lower MIN_COVER_EDGE_PX floor — while the exact same dimensions
     * must still fail for a plain "IMAGE" (car listing photos are untouched by this fix).
     */
    @Test
    void confirm_coverPhoto_wideBannerBelowListingThreshold_acceptedAsCoverButNotAsImage() throws Exception {
        String fileName = "e2e-cover-" + ThreadLocalRandom.current().nextInt(1_000_000) + ".jpg";
        String relative = TEST_USER_ID + "/photos/" + fileName;
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        try {
            writeNoisyJpeg(stored.toFile(), 1500, 615);

            PresignResponse ok = mediaService.confirmUpload(
                    TEST_USER_ID, localPublicUrl + "/" + relative, "COVER");
            assertEquals(localPublicUrl + "/" + relative, ok.getPublicUrl());
        } finally {
            Files.deleteIfExists(stored);
        }

        String fileName2 = "e2e-cover-as-image-" + ThreadLocalRandom.current().nextInt(1_000_000) + ".jpg";
        String relative2 = TEST_USER_ID + "/photos/" + fileName2;
        Path stored2 = Paths.get(localStoragePath).resolve(relative2).normalize();
        Files.createDirectories(stored2.getParent());
        try {
            writeNoisyJpeg(stored2.toFile(), 1500, 615);

            ApiException ex = assertThrows(ApiException.class, () -> mediaService.confirmUpload(
                    TEST_USER_ID, localPublicUrl + "/" + relative2, "IMAGE"));
            assertEquals(ErrorCode.MEDIA_IMAGE_DIMENSIONS, ex.getErrorCode());
        } finally {
            Files.deleteIfExists(stored2);
        }
    }

    @Test
    void confirm_coverPhoto_genuinelyTooSmall_stillRejected() throws Exception {
        String fileName = "e2e-cover-tiny-" + ThreadLocalRandom.current().nextInt(1_000_000) + ".jpg";
        String relative = TEST_USER_ID + "/photos/" + fileName;
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        try {
            writeNoisyJpeg(stored.toFile(), 200, 150);

            ApiException ex = assertThrows(ApiException.class, () -> mediaService.confirmUpload(
                    TEST_USER_ID, localPublicUrl + "/" + relative, "COVER"));
            assertEquals(ErrorCode.MEDIA_IMAGE_DIMENSIONS, ex.getErrorCode());
        } finally {
            Files.deleteIfExists(stored);
        }
    }

    @Test
    void watermark_downscalesListingPhotoAndReducesStoredBytes() throws Exception {
        String fileName = "e2e-display-" + ThreadLocalRandom.current().nextInt(1_000_000) + ".jpg";
        String relative = TEST_USER_ID + "/photos/" + fileName;
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        try {
            writeNoisyJpeg(stored.toFile(), 2400, 1600);
            long originalBytes = Files.size(stored);

            MediaImageProbe.Dimensions dimensions = mediaService.watermarkImage(
                    localPublicUrl + "/" + relative);

            assertNotNull(dimensions);
            assertTrue(dimensions.width() <= 1024);
            assertTrue(dimensions.height() <= 1024);
            assertTrue(Files.size(stored) <= 250 * 1024L);
            assertTrue(Files.size(stored) < originalBytes);
            byte[] optimized = Files.readAllBytes(stored);
            assertEquals((byte) 0xFF, optimized[0]);
            assertEquals((byte) 0xD8, optimized[1]);
        } finally {
            Files.deleteIfExists(stored);
        }
    }

    /**
     * Regression for the WebP production incident: a file whose magic bytes genuinely match the
     * declared/expected type (so content-sniffing passes) but that a decoder can't actually
     * decode must be reported as a decode failure, not misfiled as MEDIA_UNSUPPORTED_TYPE — the
     * mislabeling that hid the real "no WebP reader on the classpath" cause for a long time.
     */
    @Test
    void confirm_corruptImageBytes_reportedAsDecodeFailure_notUnsupportedType() throws Exception {
        String fileName = "e2e-corrupt-" + ThreadLocalRandom.current().nextInt(1_000_000) + ".jpg";
        String relative = TEST_USER_ID + "/photos/" + fileName;
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        try {
            // Real JPEG magic bytes (FF D8 FF) so content-sniffing/type-matching passes, but no
            // valid JPEG stream behind them — any decoder must fail to read pixel dimensions.
            byte[] fakeJpeg = new byte[256];
            fakeJpeg[0] = (byte) 0xFF;
            fakeJpeg[1] = (byte) 0xD8;
            fakeJpeg[2] = (byte) 0xFF;
            for (int i = 3; i < fakeJpeg.length; i++) {
                fakeJpeg[i] = (byte) (i * 37);
            }
            Files.write(stored, fakeJpeg);

            ApiException ex = assertThrows(ApiException.class,
                    () -> mediaService.confirmUpload(TEST_USER_ID, localPublicUrl + "/" + relative, "IMAGE"));
            assertEquals(ErrorCode.MEDIA_DECODE_FAILED, ex.getErrorCode());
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
