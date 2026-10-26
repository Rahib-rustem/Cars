package com.cars.media;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * End-to-end check of confirmUpload's VIDEO path. Two different contracts depending on whether a
 * trim was applied:
 *   - no trim: confirmUpload must return immediately (not block on the ffmpeg encode) — the
 *     stored object is replaced in place by a smaller, re-encoded copy shortly after, on the
 *     videoCompressionExecutor background thread (a size-only optimization, safe to lag).
 *   - trim: confirmUpload runs the encode INLINE and only returns once the stored object is
 *     genuinely the trimmed result — trimming changes visible content (cuts the clip shorter),
 *     so serving the untrimmed original for however long an async job would otherwise take is a
 *     real bug (a user hit exactly this: the create-listing preview kept showing the full,
 *     untrimmed source immediately after confirming a trim).
 */
@SpringBootTest
class VideoCompressionIntegrationTest {

    private static final Long TEST_USER_ID = 424243L;

    @Autowired private MediaService mediaService;

    @Autowired

    private MediaUploadRegistry uploadRegistry;

    @Value("${app.media.local.public-url:http://localhost:8080/media/files}")
    private String localPublicUrl;

    @Value("${app.media.local.storage-path:./data/uploads}")
    private String localStoragePath;

    /** Bare command name resolved via PATH, same reasoning as the other ffmpeg-dependent tests
     * in this codebase — a hardcoded absolute path only works on one machine. */
    private void synthesizeVideo(Path dest, int width, int height, int seconds) throws Exception {
        Process process;
        try {
            process = new ProcessBuilder(
                    "ffmpeg", "-hide_banner", "-loglevel", "error",
                    "-f", "lavfi", "-i", "testsrc2=size=" + width + "x" + height + ":rate=24:duration=" + seconds,
                    "-pix_fmt", "yuv420p", "-y", dest.toString()).start();
        } catch (IOException e) {
            Assumptions.abort("ffmpeg is required for VideoCompressionIntegrationTest");
            return;
        }
        Assumptions.assumeTrue(process.waitFor() == 0 && Files.size(dest) > 0,
                "ffmpeg is required for VideoCompressionIntegrationTest");
    }

    @Test
    void confirmUpload_returnsImmediately_thenReplacesVideoWithSmallerCompressedCopy() throws Exception {
        String relative = TEST_USER_ID + "/videos/e2e-async-"
                + ThreadLocalRandom.current().nextInt(1_000_000) + ".mp4";
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        uploadRegistry.registerPending(relative, TEST_USER_ID, null, "VIDEO"); // as presign does
        try {
            // 6s, comfortably above the 5s floor so duration-probe rounding can't flake this.
            synthesizeVideo(stored, 1920, 1080, 6);
            long originalBytes = Files.size(stored);

            long startedAt = System.currentTimeMillis();
            mediaService.confirmUpload(TEST_USER_ID, localPublicUrl + "/" + relative, "VIDEO");
            long confirmElapsedMs = System.currentTimeMillis() - startedAt;

            assertTrue(confirmElapsedMs < 3000,
                    "confirmUpload must return immediately, not block for the ffmpeg encode ("
                            + confirmElapsedMs + "ms)");

            long deadline = System.currentTimeMillis() + 30_000;
            long sizeNow = Files.size(stored);
            while (sizeNow == originalBytes && System.currentTimeMillis() < deadline) {
                Thread.sleep(500);
                sizeNow = Files.size(stored);
            }

            assertTrue(sizeNow < originalBytes,
                    "video must have been replaced by a smaller compressed version within 30s (original="
                            + originalBytes + ", final=" + sizeNow + ")");
        } finally {
            Files.deleteIfExists(stored);
        }
    }

    /**
     * Regression: submitting an @Async task is synchronous — only the task body is deferred —
     * so if videoCompressionExecutor's queue were ever saturated, Spring throws
     * RejectedExecutionException right inside confirmUpload's try block. Before
     * triggerVideoCompression's wrapper existed, that fell into the generic catch, deleted the
     * just-uploaded valid video, and told the user it failed to decode. Simulate that failure
     * by swapping in a self-reference that throws, and assert the upload survives it untouched.
     */
    @Test
    void confirmUpload_compressionSchedulingFails_uploadStillSucceeds_fileKept() throws Exception {
        Object realSelf = ReflectionTestUtils.getField(mediaService, "self");
        MediaService throwingSelf = org.mockito.Mockito.mock(MediaService.class);
        org.mockito.Mockito.doThrow(new java.util.concurrent.RejectedExecutionException("queue full"))
                .when(throwingSelf).compressVideoAsync(org.mockito.ArgumentMatchers.anyString(),
                        org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());
        ReflectionTestUtils.setField(mediaService, "self", throwingSelf);

        String relative = TEST_USER_ID + "/videos/e2e-reject-"
                + ThreadLocalRandom.current().nextInt(1_000_000) + ".mp4";
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        uploadRegistry.registerPending(relative, TEST_USER_ID, null, "VIDEO"); // as presign does
        try {
            synthesizeVideo(stored, 640, 480, 6);
            long originalBytes = Files.size(stored);

            var response = mediaService.confirmUpload(TEST_USER_ID, localPublicUrl + "/" + relative, "VIDEO");

            assertTrue(Files.exists(stored), "upload must survive a compression-scheduling failure");
            assertEquals(originalBytes, Files.size(stored));
            assertEquals(localPublicUrl + "/" + relative, response.getPublicUrl());
        } finally {
            ReflectionTestUtils.setField(mediaService, "self", realSelf);
            Files.deleteIfExists(stored);
        }
    }

    @Test
    void confirmUpload_videoCompressDisabled_leavesOriginalByteForByteUntouched() throws Exception {
        ReflectionTestUtils.setField(mediaService, "videoCompressEnabled", false);
        String relative = TEST_USER_ID + "/videos/e2e-disabled-"
                + ThreadLocalRandom.current().nextInt(1_000_000) + ".mp4";
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        uploadRegistry.registerPending(relative, TEST_USER_ID, null, "VIDEO"); // as presign does
        try {
            synthesizeVideo(stored, 1920, 1080, 6);
            long originalBytes = Files.size(stored);

            mediaService.confirmUpload(TEST_USER_ID, localPublicUrl + "/" + relative, "VIDEO");

            // Give any (unexpected) async job a moment, then assert nothing changed.
            Thread.sleep(3000);
            assertEquals(originalBytes, Files.size(stored));
        } finally {
            ReflectionTestUtils.setField(mediaService, "videoCompressEnabled", true);
            Files.deleteIfExists(stored);
        }
    }

    private static double probeDuration(Path video) throws Exception {
        Process process = new ProcessBuilder(
                "ffprobe", "-v", "error", "-show_entries", "format=duration",
                "-of", "default=nokey=1:noprint_wrappers=1", video.toString())
                .start();
        String output;
        try (var stream = process.getInputStream()) {
            output = new String(stream.readAllBytes()).trim();
        }
        process.waitFor(30, TimeUnit.SECONDS);
        return Double.parseDouble(output);
    }

    // ─── Trim flow (source longer than MAX_VIDEO_SECONDS) ───────────────────

    @Test
    void confirmUpload_videoOver90s_withoutTrim_rejectedAsTrimRequired() throws Exception {
        String relative = TEST_USER_ID + "/videos/e2e-trim-required-"
                + ThreadLocalRandom.current().nextInt(1_000_000) + ".mp4";
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        uploadRegistry.registerPending(relative, TEST_USER_ID, null, "VIDEO"); // as presign does
        try {
            synthesizeVideo(stored, 320, 240, 100); // over the 90s cap, under the 600s raw ceiling
            ApiException ex = assertThrows(ApiException.class, () -> mediaService.confirmUpload(
                    TEST_USER_ID, localPublicUrl + "/" + relative, "VIDEO"));
            assertEquals(ErrorCode.MEDIA_VIDEO_TRIM_REQUIRED, ex.getErrorCode());
            assertTrue(Files.notExists(stored), "rejected upload must be deleted");
        } finally {
            Files.deleteIfExists(stored);
        }
    }

    @Test
    void confirmUpload_videoOver90s_withValidTrim_succeedsAndProducesTrimmedCompressedVideo() throws Exception {
        String relative = TEST_USER_ID + "/videos/e2e-trim-valid-"
                + ThreadLocalRandom.current().nextInt(1_000_000) + ".mp4";
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        uploadRegistry.registerPending(relative, TEST_USER_ID, null, "VIDEO"); // as presign does
        try {
            synthesizeVideo(stored, 640, 480, 100);
            long originalBytes = Files.size(stored);

            var response = mediaService.confirmUpload(
                    TEST_USER_ID, localPublicUrl + "/" + relative, "VIDEO", 10.0, 70.0); // 60s clip

            assertEquals(localPublicUrl + "/" + relative, response.getPublicUrl());

            // Synchronous, not async-and-eventually: the stored object must already be the
            // trimmed+compressed result the instant confirmUpload returns — no polling, no wait.
            assertTrue(Files.size(stored) < originalBytes,
                    "trimmed+compressed output must already be smaller than the 100s source by the time "
                            + "confirmUpload returns");

            double finalDuration = probeDuration(stored);
            assertTrue(Math.abs(finalDuration - 60.0) < 1.0,
                    "final stored video should be ~60s (trimmed from 10s to 70s), was " + finalDuration + "s");
        } finally {
            Files.deleteIfExists(stored);
        }
    }

    /**
     * Trimming has no safe "keep the original" fallback (unlike the best-effort async
     * re-encode) — an untrimmed-but-over-90s video violates the whole point of requiring a
     * trim, so a real ffmpeg failure here must fail the upload outright and clean up, not
     * silently leave a non-compliant file live under a URL the client thinks is done.
     */
    @Test
    void confirmUpload_videoOver90s_trimCompressionFails_rejectedAsTrimFailed_uploadDeleted() throws Exception {
        Object realCompressor = ReflectionTestUtils.getField(mediaService, "videoCompressor");
        VideoCompressor failingCompressor = org.mockito.Mockito.mock(VideoCompressor.class);
        org.mockito.Mockito.when(failingCompressor.compress(
                        org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any(),
                        org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any()))
                .thenReturn(false);
        ReflectionTestUtils.setField(mediaService, "videoCompressor", failingCompressor);

        String relative = TEST_USER_ID + "/videos/e2e-trim-ffmpeg-fails-"
                + ThreadLocalRandom.current().nextInt(1_000_000) + ".mp4";
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        uploadRegistry.registerPending(relative, TEST_USER_ID, null, "VIDEO"); // as presign does
        try {
            synthesizeVideo(stored, 320, 240, 100);

            ApiException ex = assertThrows(ApiException.class, () -> mediaService.confirmUpload(
                    TEST_USER_ID, localPublicUrl + "/" + relative, "VIDEO", 10.0, 70.0));

            assertEquals(ErrorCode.MEDIA_VIDEO_TRIM_FAILED, ex.getErrorCode());
            assertTrue(Files.notExists(stored), "a required trim that failed must delete the upload, "
                    + "never leave the untrimmed original live");
        } finally {
            ReflectionTestUtils.setField(mediaService, "videoCompressor", realCompressor);
            Files.deleteIfExists(stored);
        }
    }

    @Test
    void confirmUpload_videoOver90s_trimRangeStillOver90s_rejectedAsTrimInvalid() throws Exception {
        String relative = TEST_USER_ID + "/videos/e2e-trim-toolong-"
                + ThreadLocalRandom.current().nextInt(1_000_000) + ".mp4";
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        uploadRegistry.registerPending(relative, TEST_USER_ID, null, "VIDEO"); // as presign does
        try {
            synthesizeVideo(stored, 320, 240, 100);
            ApiException ex = assertThrows(ApiException.class, () -> mediaService.confirmUpload(
                    TEST_USER_ID, localPublicUrl + "/" + relative, "VIDEO", 0.0, 95.0)); // 95s > 90s cap
            assertEquals(ErrorCode.MEDIA_VIDEO_TRIM_INVALID, ex.getErrorCode());
        } finally {
            Files.deleteIfExists(stored);
        }
    }

    @Test
    void confirmUpload_videoOver90s_trimEndBeyondSourceDuration_rejectedAsTrimInvalid() throws Exception {
        String relative = TEST_USER_ID + "/videos/e2e-trim-beyond-"
                + ThreadLocalRandom.current().nextInt(1_000_000) + ".mp4";
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        uploadRegistry.registerPending(relative, TEST_USER_ID, null, "VIDEO"); // as presign does
        try {
            synthesizeVideo(stored, 320, 240, 100);
            ApiException ex = assertThrows(ApiException.class, () -> mediaService.confirmUpload(
                    TEST_USER_ID, localPublicUrl + "/" + relative, "VIDEO", 50.0, 200.0)); // beyond the 100s source
            assertEquals(ErrorCode.MEDIA_VIDEO_TRIM_INVALID, ex.getErrorCode());
        } finally {
            Files.deleteIfExists(stored);
        }
    }

    @Test
    void confirmUpload_videoBeyondRawCeiling_rejectedAsDuration_evenWithTrimProvided() throws Exception {
        String relative = TEST_USER_ID + "/videos/e2e-trim-rawceiling-"
                + ThreadLocalRandom.current().nextInt(1_000_000) + ".mp4";
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        uploadRegistry.registerPending(relative, TEST_USER_ID, null, "VIDEO"); // as presign does
        try {
            // Looping a short clip is far faster than synthesizing 601s directly.
            Path seed = Paths.get(localStoragePath).resolve(relative + "-seed.mp4").normalize();
            synthesizeVideo(seed, 160, 120, 10);
            Process loop = new ProcessBuilder(
                    "ffmpeg", "-y", "-stream_loop", "60", "-i", seed.toString(), "-c", "copy", stored.toString())
                    .redirectErrorStream(true).start();
            Assumptions.assumeTrue(loop.waitFor() == 0 && Files.size(stored) > 0);
            Files.deleteIfExists(seed);

            ApiException ex = assertThrows(ApiException.class, () -> mediaService.confirmUpload(
                    TEST_USER_ID, localPublicUrl + "/" + relative, "VIDEO", 0.0, 90.0));
            assertEquals(ErrorCode.MEDIA_VIDEO_DURATION, ex.getErrorCode());
        } finally {
            Files.deleteIfExists(stored);
        }
    }

    @Test
    void confirmUpload_videoWithinRange_trimParamsIgnored_fullVideoKept() throws Exception {
        String relative = TEST_USER_ID + "/videos/e2e-trim-ignored-"
                + ThreadLocalRandom.current().nextInt(1_000_000) + ".mp4";
        Path stored = Paths.get(localStoragePath).resolve(relative).normalize();
        Files.createDirectories(stored.getParent());
        uploadRegistry.registerPending(relative, TEST_USER_ID, null, "VIDEO"); // as presign does
        try {
            synthesizeVideo(stored, 320, 240, 6); // already within [5,90]s
            long originalBytes = Files.size(stored);

            // Nonsensical trim range for a 6s video — must be silently ignored since no trim
            // is required for a video already within range.
            mediaService.confirmUpload(TEST_USER_ID, localPublicUrl + "/" + relative, "VIDEO", 50.0, 80.0);

            long deadline = System.currentTimeMillis() + 30_000;
            long sizeNow = Files.size(stored);
            while (sizeNow == originalBytes && System.currentTimeMillis() < deadline) {
                Thread.sleep(500);
                sizeNow = Files.size(stored);
            }
            double finalDuration = probeDuration(stored);
            assertTrue(Math.abs(finalDuration - 6.0) < 1.0,
                    "in-range video's full ~6s must be kept, ignoring the bogus trim range, was " + finalDuration + "s");
        } finally {
            Files.deleteIfExists(stored);
        }
    }
}
