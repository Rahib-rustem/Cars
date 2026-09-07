package com.cars.ai;

import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.util.ReflectionTestUtils;

import javax.imageio.ImageIO;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ModerationVideoFrameExtractorTest {

    @TempDir Path tempDir;

    @Test
    void extractsEightRepresentativeFramesIntoBoundedContactSheet() throws Exception {
        Path video = tempDir.resolve("sample.mp4");
        // Bare command name — resolved via PATH, same as the production
        // default (`${app.ai.video.ffmpeg-path:ffmpeg}`). A hardcoded
        // absolute Homebrew path only existed on one developer's Mac and
        // broke every Linux CI runner: ProcessBuilder#start() throws
        // before Assumptions.assumeTrue below ever runs when the binary
        // is missing at that exact path, so the "skip if unavailable"
        // guard never had a chance to fire.
        Process process;
        try {
            process = new ProcessBuilder(
                    "ffmpeg", "-hide_banner", "-loglevel", "error",
                    "-f", "lavfi", "-i", "testsrc2=size=640x360:rate=12:duration=4",
                    "-pix_fmt", "yuv420p", "-y", video.toString()).start();
        } catch (IOException e) {
            Assumptions.abort("ffmpeg is required for the video moderation integration test");
            return;
        }
        Assumptions.assumeTrue(process.waitFor() == 0 && Files.size(video) > 0,
                "ffmpeg is required for the video moderation integration test");

        ModerationVideoFrameExtractor extractor = new ModerationVideoFrameExtractor();
        ReflectionTestUtils.setField(extractor, "ffmpegPath", "ffmpeg");
        ReflectionTestUtils.setField(extractor, "ffprobePath", "ffprobe");

        var sheet = extractor.extractContactSheet(video.toUri().toString());

        assertNotNull(sheet);
        assertTrue(sheet.bytes().length > 0);
        assertTrue(sheet.bytes().length <= GeminiMediaPreprocessor.MAX_OUTPUT_BYTES);
        assertNotNull(ImageIO.read(new ByteArrayInputStream(sheet.bytes())));
    }
}
