package com.cars.media;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * publicUrlForKey/extractS3Key must agree with each other once a CDN (CloudFront) sits in front
 * of the bucket: new URLs are built under the CDN host, and both the new CDN-hosted form and
 * old rows' raw S3 URLs (from before the CDN existed) still have to resolve back to the correct
 * storage key — nothing rewrites already-stored car media rows when the CDN is turned on.
 *
 * Kept as a unit test (no Spring context) so the suite does not spin a second Testcontainers
 * Postgres just to inject four @Value fields.
 */
class MediaServiceCdnUrlTest {

    private MediaService mediaService;

    @BeforeEach
    void setUp() {
        mediaService = new MediaService(null, null, null, null, null, null, null, org.mockito.Mockito.mock(MediaUploadRegistry.class), null);
        ReflectionTestUtils.setField(mediaService, "awsEnabled", true);
        ReflectionTestUtils.setField(mediaService, "bucketName", "test-bucket");
        ReflectionTestUtils.setField(mediaService, "region", "eu-north-1");
        ReflectionTestUtils.setField(mediaService, "cdnBaseUrl", "https://media.example.com");
    }

    @Test
    void publicUrlForKey_usesCdnHost_whenConfigured() {
        String url = mediaService.publicUrlForKey("uploads/7/photos/abc.jpg");

        assertEquals("https://media.example.com/uploads/7/photos/abc.jpg", url);
    }

    @Test
    void extractS3Key_readsBackTheCdnUrlItJustBuilt() {
        String url = mediaService.publicUrlForKey("uploads/7/photos/abc.jpg");

        assertEquals("uploads/7/photos/abc.jpg", mediaService.extractS3Key(url));
    }

    @Test
    void extractS3Key_stillReadsOldRawS3Urls_fromBeforeTheCdnExisted() {
        String legacyUrl = "https://test-bucket.s3.eu-north-1.amazonaws.com/uploads/7/photos/abc.jpg";

        assertEquals("uploads/7/photos/abc.jpg", mediaService.extractS3Key(legacyUrl));
    }
}
