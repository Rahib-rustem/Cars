package com.cars.media;

import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class VideoCompressorTest {

    @TempDir Path tempDir;

    private VideoCompressor newCompressor() {
        VideoCompressor compressor = new VideoCompressor();
        ReflectionTestUtils.setField(compressor, "ffmpegPath", "ffmpeg");
        return compressor;
    }

    /** Bare command name resolved via PATH — same reasoning as
     * ModerationVideoFrameExtractorTest: a hardcoded absolute path only works on one machine. */
    private Path synthesizeVideo(String name, int width, int height, int seconds) throws Exception {
        Path video = tempDir.resolve(name);
        Process process;
        try {
            process = new ProcessBuilder(
                    "ffmpeg", "-hide_banner", "-loglevel", "error",
                    "-f", "lavfi", "-i", "testsrc2=size=" + width + "x" + height + ":rate=24:duration=" + seconds,
                    "-pix_fmt", "yuv420p", "-y", video.toString()).start();
        } catch (IOException e) {
            Assumptions.abort("ffmpeg is required for VideoCompressorTest");
            return null;
        }
        Assumptions.assumeTrue(process.waitFor() == 0 && Files.size(video) > 0,
                "ffmpeg is required for VideoCompressorTest");
        return video;
    }

    private static int probeWidth(Path video) throws Exception {
        return probeDimension(video, "width");
    }

    private static int probeHeight(Path video) throws Exception {
        return probeDimension(video, "height");
    }

    private static int probeDimension(Path video, String field) throws Exception {
        Process process = new ProcessBuilder(
                "ffprobe", "-v", "error", "-select_streams", "v:0",
                "-show_entries", "stream=" + field, "-of", "csv=p=0", video.toString())
                .start();
        String output;
        try (var stream = process.getInputStream()) {
            output = new String(stream.readAllBytes()).trim();
        }
        process.waitFor(30, TimeUnit.SECONDS);
        return Integer.parseInt(output);
    }

    @Test
    void compress_downscalesLargeLandscapeVideo_toMaxWidth1280() throws Exception {
        Path source = synthesizeVideo("large-landscape.mp4", 1920, 1080, 2);
        Path output = tempDir.resolve("out-landscape.mp4");

        boolean ok = newCompressor().compress(source, output);

        assertTrue(ok);
        assertTrue(Files.size(output) > 0);
        assertEquals(1280, probeWidth(output));
        assertEquals(720, probeHeight(output));
    }

    @Test
    void compress_downscalesLargePortraitVideo_toMaxHeight720_notJustWidth() throws Exception {
        // A naive "only constrain width" filter would leave a 720-wide portrait source
        // untouched even though its height (1920) is far past the 720 cap.
        Path source = synthesizeVideo("large-portrait.mp4", 720, 1920, 2);
        Path output = tempDir.resolve("out-portrait.mp4");

        boolean ok = newCompressor().compress(source, output);

        assertTrue(ok);
        assertEquals(720, probeHeight(output));
        assertTrue(probeWidth(output) < 720, "a 720x1920 source must shrink in width too to keep aspect ratio");
    }

    @Test
    void compress_neverUpscalesASmallSource() throws Exception {
        Path source = synthesizeVideo("small.mp4", 320, 240, 2);
        Path output = tempDir.resolve("out-small.mp4");

        boolean ok = newCompressor().compress(source, output);

        assertTrue(ok);
        assertEquals(320, probeWidth(output));
        assertEquals(240, probeHeight(output));
    }

    @Test
    void compress_producesSmallerFile_forLargeSyntheticSource() throws Exception {
        Path source = synthesizeVideo("compressible.mp4", 1920, 1080, 3);
        Path output = tempDir.resolve("out-compressible.mp4");
        long sourceBytes = Files.size(source);

        boolean ok = newCompressor().compress(source, output);

        assertTrue(ok);
        assertTrue(Files.size(output) < sourceBytes,
                "compressed output (" + Files.size(output) + " bytes) should be smaller than source ("
                        + sourceBytes + " bytes)");
    }

    @Test
    void compress_invalidInput_returnsFalse_doesNotThrow() throws Exception {
        Path bogus = tempDir.resolve("not-a-video.bin");
        Files.write(bogus, new byte[]{1, 2, 3, 4, 5});
        Path output = tempDir.resolve("out-bogus.mp4");

        VideoCompressor compressor = newCompressor();
        // Still skip cleanly if ffmpeg itself isn't installed, consistent with the other tests.
        try {
            new ProcessBuilder("ffmpeg", "-version").start().waitFor();
        } catch (IOException e) {
            Assumptions.abort("ffmpeg is required for VideoCompressorTest");
        }

        boolean ok = compressor.compress(bogus, output);

        assertTrue(!ok, "garbage input must not be reported as a successful compression");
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

    @Test
    void compress_withTrim_cutsToRequestedRange_andCompressesInTheSamePass() throws Exception {
        Path source = synthesizeVideo("trim-source.mp4", 1920, 1080, 10);
        Path output = tempDir.resolve("out-trimmed.mp4");

        boolean ok = newCompressor().compress(source, output, 2.0, 3.0);

        assertTrue(ok);
        double duration = probeDuration(output);
        assertTrue(Math.abs(duration - 3.0) < 0.3,
                "trimmed output should be ~3.0s, was " + duration + "s");
        // Still compresses in the same pass — not just a raw cut.
        assertEquals(1280, probeWidth(output));
        assertEquals(720, probeHeight(output));
    }

    @Test
    void compress_withoutTrim_keepsFullSourceDuration() throws Exception {
        Path source = synthesizeVideo("no-trim-source.mp4", 640, 480, 4);
        Path output = tempDir.resolve("out-no-trim.mp4");

        boolean ok = newCompressor().compress(source, output, null, null);

        assertTrue(ok);
        double duration = probeDuration(output);
        assertTrue(Math.abs(duration - 4.0) < 0.3,
                "untrimmed output should keep the full ~4.0s, was " + duration + "s");
    }
}
