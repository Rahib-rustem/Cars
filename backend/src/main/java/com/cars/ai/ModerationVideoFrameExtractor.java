package com.cars.ai;

import com.cars.media.ListingMediaLimits;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.TimeUnit;

/** Extracts a bounded, representative video contact sheet for vision moderation. */
@Slf4j
@Component
public class ModerationVideoFrameExtractor {

    private static final int FRAME_COUNT = 8;
    private static final long PROCESS_TIMEOUT_SECONDS = 25;

    @Value("${app.ai.video.ffmpeg-path:ffmpeg}")
    private String ffmpegPath;

    @Value("${app.ai.video.ffprobe-path:ffprobe}")
    private String ffprobePath;

    GeminiMediaPreprocessor.PreparedImage extractContactSheet(String videoUrl) {
        Path directory = null;
        try {
            directory = Files.createTempDirectory("listing-moderation-video-");
            Path input = directory.resolve("source-video");
            if (!download(videoUrl, input)) {
                return null;
            }

            double duration = probeDuration(input);
            if (!Double.isFinite(duration) || duration <= 0) {
                return null;
            }

            List<GeminiMediaPreprocessor.PreparedImage> frames = new ArrayList<>();
            for (int i = 0; i < FRAME_COUNT; i++) {
                double timestamp = duration * (i + 0.5) / FRAME_COUNT;
                Path output = directory.resolve("frame-" + i + ".jpg");
                if (!extractFrame(input, output, timestamp)) {
                    return null;
                }
                var prepared = GeminiMediaPreprocessor.prepareImage(Files.readAllBytes(output));
                if (prepared == null) {
                    return null;
                }
                frames.add(prepared);
            }
            return GeminiMediaPreprocessor.prepareContactSheet(frames);
        } catch (Exception e) {
            log.warn("Video frame extraction failed for {}: {}", videoUrl, e.getMessage());
            return null;
        } finally {
            deleteTree(directory);
        }
    }

    private boolean download(String url, Path target) {
        try (InputStream input = URI.create(url).toURL().openStream();
             OutputStream output = Files.newOutputStream(target)) {
            byte[] buffer = new byte[64 * 1024];
            long copied = 0;
            int read;
            while ((read = input.read(buffer)) >= 0) {
                copied += read;
                if (copied > ListingMediaLimits.MAX_VIDEO_BYTES) {
                    return false;
                }
                output.write(buffer, 0, read);
            }
            return copied > 0;
        } catch (Exception e) {
            log.warn("Video download failed for moderation {}: {}", url, e.getMessage());
            return false;
        }
    }

    private double probeDuration(Path input) throws Exception {
        Process process = new ProcessBuilder(
                ffprobePath, "-v", "error", "-show_entries", "format=duration",
                "-of", "default=nokey=1:noprint_wrappers=1", input.toString())
                .redirectErrorStream(true)
                .start();
        String output;
        try (InputStream stream = process.getInputStream()) {
            output = new String(stream.readAllBytes()).trim();
        }
        if (!process.waitFor(PROCESS_TIMEOUT_SECONDS, TimeUnit.SECONDS)) {
            process.destroyForcibly();
            return -1;
        }
        return process.exitValue() == 0 ? Double.parseDouble(output) : -1;
    }

    private boolean extractFrame(Path input, Path output, double timestamp) throws Exception {
        Process process = new ProcessBuilder(
                ffmpegPath, "-hide_banner", "-loglevel", "error", "-ss",
                String.format(java.util.Locale.ROOT, "%.3f", timestamp), "-i", input.toString(),
                "-frames:v", "1", "-vf", "scale=640:-2", "-q:v", "4",
                "-y", output.toString())
                .redirectErrorStream(true)
                .start();
        try (InputStream stream = process.getInputStream()) {
            stream.readAllBytes();
        }
        if (!process.waitFor(PROCESS_TIMEOUT_SECONDS, TimeUnit.SECONDS)) {
            process.destroyForcibly();
            return false;
        }
        return process.exitValue() == 0 && Files.isRegularFile(output) && Files.size(output) > 0;
    }

    private void deleteTree(Path directory) {
        if (directory == null) return;
        try (var paths = Files.walk(directory)) {
            paths.sorted(Comparator.reverseOrder()).forEach(path -> {
                try {
                    Files.deleteIfExists(path);
                } catch (Exception ignored) {
                    // Best effort for temporary moderation files.
                }
            });
        } catch (Exception ignored) {
            // Best effort for temporary moderation files.
        }
    }
}
