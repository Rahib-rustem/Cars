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
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The anonymous/draft upload path — a not-yet-signed-in guest filling out create-listing before
 * the publish-time OTP step must get the exact same real-S3(-shaped) upload experience as a
 * signed-in user, scoped to a draftId instead of a userId (see MediaService.mintDraft /
 * createPresignedDraftUpload / confirmDraftUpload, and DRAFT_UPLOAD_PATH).
 */
@SpringBootTest
class MediaDraftUploadTest {

    @Autowired private MediaService mediaService;

    @Autowired

    private MediaUploadRegistry uploadRegistry;

    @Value("${app.media.local.public-url:http://localhost:8080/media/files}")
    private String localPublicUrl;

    @Value("${app.media.local.storage-path:./data/uploads}")
    private String localStoragePath;

    private String freshIp() {
        return "198.51.100." + (int) (Math.random() * 250) + "-" + UUID.randomUUID();
    }

    private PresignRequest imageRequest() {
        PresignRequest request = new PresignRequest();
        request.setFilename("photo.jpg");
        request.setContentType("image/jpeg");
        request.setMediaType("IMAGE");
        request.setFileSize(1024L);
        return request;
    }

    @Test
    void mintDraft_returnsDistinctUuidsEachCall() {
        String a = mediaService.mintDraft(freshIp());
        String b = mediaService.mintDraft(freshIp());
        assertNotNull(a);
        assertNotEquals(a, b);
        assertTrue(a.matches("^[0-9a-fA-F-]{36}$"));
    }

    @Test
    void draftPresign_returnsDraftScopedUrl_notUserScoped() {
        String draftId = mediaService.mintDraft(freshIp());
        PresignResponse response = mediaService.createPresignedDraftUpload(draftId, freshIp(), imageRequest());

        assertNotNull(response.getUploadUrl());
        assertTrue(response.getPublicUrl().contains("/draft-" + draftId + "/photos/"),
                "public url must be scoped to this draft's folder: " + response.getPublicUrl());
    }

    @Test
    void draftMint_exceedsIpQuota_rejectedWithRateLimitCode() {
        String ip = freshIp();
        org.springframework.test.util.ReflectionTestUtils.setField(
                getDraftRateLimiter(), "max", 5);
        try {
            for (int i = 0; i < 5; i++) {
                assertNotNull(mediaService.mintDraft(ip), "mint " + (i + 1) + "/5 should still succeed");
            }
            ApiException ex = assertThrows(ApiException.class, () -> mediaService.mintDraft(ip));
            assertEquals(ErrorCode.MEDIA_DRAFT_RATE_LIMIT, ex.getErrorCode());
        } finally {
            org.springframework.test.util.ReflectionTestUtils.setField(
                    getDraftRateLimiter(), "max", 60);
        }
    }

    private MediaDraftRateLimiter getDraftRateLimiter() {
        return (MediaDraftRateLimiter) org.springframework.test.util.ReflectionTestUtils.getField(mediaService, "draftRateLimiter");
    }

    @Test
    void draftConfirm_realStoredImage_withMatchingDraftId_passes() throws Exception {
        String draftId = mediaService.mintDraft(freshIp());
        String fileName = "e2e-draft-" + ThreadLocalRandom.current().nextInt(1_000_000) + ".jpg";
        String relative = "draft-" + draftId + "/photos/" + fileName;
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        uploadRegistry.registerPending(relative, null, draftId, "IMAGE"); // as presign does
        try {
            writeNoisyJpeg(stored.toFile(), 800, 700);
            PresignResponse ok = mediaService.confirmDraftUpload(
                    draftId, localPublicUrl + "/" + relative, "IMAGE", null, null);
            assertEquals(localPublicUrl + "/" + relative, ok.getPublicUrl());
        } finally {
            Files.deleteIfExists(stored);
        }
    }

    @Test
    void draftConfirm_mismatchedDraftId_forbidden() throws Exception {
        String ownerDraftId = mediaService.mintDraft(freshIp());
        String attackerDraftId = mediaService.mintDraft(freshIp());
        String fileName = "e2e-draft-steal-" + ThreadLocalRandom.current().nextInt(1_000_000) + ".jpg";
        String relative = "draft-" + ownerDraftId + "/photos/" + fileName;
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        uploadRegistry.registerPending(relative, null, ownerDraftId, "IMAGE"); // as presign does
        try {
            writeNoisyJpeg(stored.toFile(), 800, 700);
            ApiException ex = assertThrows(ApiException.class, () -> mediaService.confirmDraftUpload(
                    attackerDraftId, localPublicUrl + "/" + relative, "IMAGE", null, null));
            assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, ex.getErrorCode());
        } finally {
            Files.deleteIfExists(stored);
        }
    }

    @Test
    void draftConfirm_nonDraftShapedUrl_rejectedAsPathInvalid() {
        String draftId = mediaService.mintDraft(freshIp());
        ApiException ex = assertThrows(ApiException.class, () -> mediaService.confirmDraftUpload(
                draftId, localPublicUrl + "/424242/photos/someones.jpg", "IMAGE", null, null));
        assertEquals(ErrorCode.MEDIA_PATH_INVALID, ex.getErrorCode());
    }

    /**
     * The whole point of this architecture: once a draft upload is confirmed, createCar's
     * existing assertOwnedStorageUrl gate (unchanged by this feature) must accept its URL —
     * DRAFT_UPLOAD_PATH was added to requireOurRelativeKey specifically so no separate "claim"
     * step is needed at publish time.
     */
    @Test
    void draftOriginUrl_acceptedByAssertOwnedStorageUrl_sameGateCarCreationUses() throws Exception {
        String draftId = mediaService.mintDraft(freshIp());
        String fileName = "e2e-draft-claim-" + ThreadLocalRandom.current().nextInt(1_000_000) + ".jpg";
        String relative = "draft-" + draftId + "/photos/" + fileName;
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        uploadRegistry.registerPending(relative, null, draftId, "IMAGE"); // as presign does
        try {
            writeNoisyJpeg(stored.toFile(), 800, 700);
            String publicUrl = localPublicUrl + "/" + relative;
            mediaService.confirmDraftUpload(draftId, publicUrl, "IMAGE", null, null);

            // Must not throw.
            mediaService.assertOwnedStorageUrl(publicUrl);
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
