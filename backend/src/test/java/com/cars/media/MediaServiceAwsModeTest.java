package com.cars.media;

import com.cars.car.Car;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.common.ratelimit.InMemoryRateLimitStore;
import com.cars.user.User;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * MediaService in S3 mode (app.aws.enabled=true) without AWS: a real S3Presigner signs offline
 * with dummy credentials, so signed-URL and URL-recognition rules are checked exactly as in prod.
 * Case IDs: docs/flows/media/CASES.md. *_BUG tests are 🐞 (disabled until fixed).
 */
class MediaServiceAwsModeTest {

    private static final String BUCKET = "cars-media-prod";
    private static final String CANONICAL = "https://" + BUCKET + ".s3.eu-central-1.amazonaws.com/";

    private S3Presigner presigner;
    private CarMediaRepository carMediaRepository;
    private MediaService service;

    @BeforeEach
    void setUp() {
        presigner = S3Presigner.builder()
                .region(Region.EU_CENTRAL_1)
                .credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create("AKIAEXAMPLE", "secret")))
                .build();
        carMediaRepository = mock(CarMediaRepository.class);
        var presignLimiter = new MediaPresignRateLimiter(new InMemoryRateLimitStore());
        ReflectionTestUtils.setField(presignLimiter, "max", 100);
        ReflectionTestUtils.setField(presignLimiter, "windowMinutes", 60);
        var draftLimiter = new MediaDraftRateLimiter(new InMemoryRateLimitStore());
        ReflectionTestUtils.setField(draftLimiter, "max", 100);
        ReflectionTestUtils.setField(draftLimiter, "windowMinutes", 60);
        service = new MediaService(null, carMediaRepository, null, presigner, null, presignLimiter, draftLimiter, null, org.mockito.Mockito.mock(MediaUploadRegistry.class));
        ReflectionTestUtils.setField(service, "awsEnabled", true);
        ReflectionTestUtils.setField(service, "bucketName", BUCKET);
        ReflectionTestUtils.setField(service, "region", "eu-central-1");
        ReflectionTestUtils.setField(service, "cdnBaseUrl", "");
    }

    @AfterEach
    void tearDown() {
        presigner.close();
    }

    private static com.cars.media.dto.PresignRequest image() {
        var r = new com.cars.media.dto.PresignRequest();
        r.setFilename("p.jpg");
        r.setContentType("image/jpeg");
        r.setMediaType("IMAGE");
        r.setFileSize(1234L);
        return r;
    }

    @Test
    void presign_s3_signsAPutUnderUploads_withSignedTypeAndLength_15Minutes() {
        var res = service.createPresignedUpload(77L, image());
        assertTrue(res.getPublicUrl().matches("^" + CANONICAL + "uploads/77/photos/[0-9a-f-]{36}\\.jpg$"), res.getPublicUrl());
        assertTrue(res.getUploadUrl().startsWith(CANONICAL + "uploads/77/photos/"), res.getUploadUrl());
        assertTrue(res.getUploadUrl().contains("X-Amz-Expires=900"), res.getUploadUrl());
        assertTrue(res.getUploadUrl().contains("content-length") && res.getUploadUrl().contains("content-type"),
                "Content-Type and Content-Length are part of the signature: " + res.getUploadUrl());
    }

    @Test
    void presign_s3_cdnConfigured_publicUrlUsesTheCdn() {
        ReflectionTestUtils.setField(service, "cdnBaseUrl", "https://media.avtoline.az/");
        var res = service.createPresignedUpload(77L, image());
        assertTrue(res.getPublicUrl().startsWith("https://media.avtoline.az/uploads/77/photos/"), res.getPublicUrl());
        assertDoesNotThrow(() -> service.assertOwnedStorageUrl(res.getPublicUrl()));
    }

    @Test
    void readableUrl_signsAPresignFlowDocument_30Minutes_andLeavesOtherUrlsAlone() {
        String doc = CANONICAL + "uploads/77/documents/" + java.util.UUID.randomUUID() + ".pdf";
        String signed = service.toReadableOwnDocumentUrl(doc, 77L);
        assertTrue(signed.contains("X-Amz-Signature=") && signed.contains("X-Amz-Expires=1800"), signed);
        assertEquals("", service.toReadableOwnDocumentUrl("", 77L));
        assertEquals(null, service.toReadableOwnDocumentUrl(null, 77L));
        assertEquals(java.util.List.of(), service.toReadableOwnDocumentUrls(null, 77L));
        ReflectionTestUtils.setField(service, "awsEnabled", false);
        assertEquals(doc, service.toReadableOwnDocumentUrl(doc, 77L), "local/dev URLs are returned unchanged");
    }

    @Test
    void assertOwnedStorageUrl_acceptsOurThreeKeyShapes_refusesEverythingElse() {
        assertDoesNotThrow(() -> service.assertOwnedStorageUrl(CANONICAL + "uploads/5/photos/a.jpg"));
        assertDoesNotThrow(() -> service.assertOwnedStorageUrl(
                CANONICAL + "uploads/draft-" + java.util.UUID.randomUUID() + "/videos/a.mp4"));
        assertDoesNotThrow(() -> service.assertOwnedStorageUrl(CANONICAL + "cars/12/a.jpg"));
        for (String bad : new String[]{CANONICAL + "uploads/5/avatars/a.jpg", CANONICAL + "uploads/5/photos/../../x",
                CANONICAL + "catalog/bmw.png", CANONICAL + "uploads/abc/photos/a.jpg"}) {
            ApiException ex = assertThrows(ApiException.class, () -> service.assertOwnedStorageUrl(bad), bad);
            assertEquals(ErrorCode.MEDIA_PATH_INVALID, ex.getErrorCode(), bad);
        }
        ApiException host = assertThrows(ApiException.class,
                () -> service.assertOwnedStorageUrl("https://evil.example/uploads/5/photos/a.jpg"));
        assertEquals(ErrorCode.MEDIA_URL_INVALID, host.getErrorCode());
    }

    /** MEDIA-SEC-008. toReadableUrl signs a GET for whatever key the stored string maps to — a
     * business application's `documents` are free strings (MEDIA-SEC-006), so an applicant who
     * writes "uploads/<other user>/documents/<file>.pdf" (or any key) gets a working 30-min link. */
    @Test
    void readableUrl_signsOnlyTheOwnersOwnDocuments() {
        // fixed: the only signer left is scoped to {owner}/documents/ (the unscoped one is private)
        for (String raw : new String[]{"uploads/7/documents/secret.pdf", "backups/db.sql", "uploads/42/photos/a.jpg"}) {
            String out = service.toReadableOwnDocumentUrl(raw, 42L);
            assertTrue(out == null || !out.contains("X-Amz-Signature="), "signed a read link for an arbitrary key: " + raw);
        }
        assertTrue(service.toReadableOwnDocumentUrl("uploads/42/documents/own.pdf", 42L).contains("X-Amz-Signature="),
                "the owner still gets a link to their own document");
        assertEquals(List.of(), service.toReadableOwnDocumentUrls(List.of("backups/db.sql"), 42L));
    }

    /** MEDIA-SEC-009. isOurStorageUrl falls back to `contains(".amazonaws.com/") && contains(bucket)`
     * — a URL on an attacker-owned bucket whose name merely contains ours passes, and its key
     * shape is ours, so createCar would store and display a file we never validated. */
    @Test
    void lookAlikeBucketUrl_mustBeRefused() {
        String foreign = "https://evil-" + BUCKET + ".s3.eu-central-1.amazonaws.com/uploads/5/photos/a.jpg";
        assertThrows(ApiException.class, () -> service.assertOwnedStorageUrl(foreign));
    }

    @Test
    void legacyDeleteMedia_owner_deletes_stranger403_unknown404() {
        User owner = new User();
        owner.setId(10L);
        Car car = new Car();
        car.setOwner(owner);
        CarMedia media = CarMedia.builder().id(5L).car(car).s3Key("cars/1/a.jpg").build();
        when(carMediaRepository.findById(5L)).thenReturn(Optional.of(media));
        when(carMediaRepository.findById(6L)).thenReturn(Optional.empty());
        ReflectionTestUtils.setField(service, "awsEnabled", false);
        ReflectionTestUtils.setField(service, "localStoragePath", System.getProperty("java.io.tmpdir"));

        ApiException stranger = assertThrows(ApiException.class, () -> service.deleteMedia(5L, 11L));
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, stranger.getErrorCode());
        verify(carMediaRepository, never()).delete(media);
        ApiException missing = assertThrows(ApiException.class, () -> service.deleteMedia(6L, 10L));
        assertEquals(ErrorCode.MEDIA_NOT_FOUND, missing.getErrorCode());
        service.deleteMedia(5L, 10L);
        verify(carMediaRepository).delete(media);
    }
}
