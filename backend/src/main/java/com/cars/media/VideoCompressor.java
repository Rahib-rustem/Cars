package com.cars.media;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

/**
 * Re-encodes a listing video for web delivery: H.264/AAC, capped at 1280x720 (never upscaled —
 * {@code min(...)} in the scale filter is a no-op for anything already smaller), CRF 23 (the
 * commonly-cited "good quality, reasonable size" default for H.264 — see FFmpeg's own encoding
 * guide), and {@code +faststart} so the moov atom sits at the front of the file and playback can
 * begin before the whole file downloads (phone-recorded .mov/.mp4 files often have it at the end).
 * {@code -fs} is a hard safety ceiling, not the primary size control — CRF already keeps normal
 * footage well under it; it only guards against unusually long/complex source material.
 */
@Slf4j
@Component
public class VideoCompressor {

    private static final int MAX_WIDTH_PX = 1280;
    private static final int MAX_HEIGHT_PX = 720;
    private static final int CRF = 23;
    private static final long SAFETY_MAX_BYTES = 80L * 1024 * 1024;
    private static final long PROCESS_TIMEOUT_SECONDS = 180;

    @Value("${app.media.ffmpeg-path:ffmpeg}")
    private String ffmpegPath;

    /** Returns true and leaves a valid file at {@code output} on success. Returns false (and the
     * caller must keep the original instead) on any failure — a bad transcode must never destroy
     * the only copy of a user's upload. */
    public boolean compress(Path input, Path output) {
        return compress(input, output, null, null);
    }

    /**
     * @param trimStartSeconds/trimDurationSeconds null for "encode the whole input" (the common
     * case — most uploads are already within the single-shot duration cap). When set, cuts to
     * [trimStartSeconds, trimStartSeconds + trimDurationSeconds) in the same pass as compression
     * — one ffmpeg invocation, not trim-then-compress. {@code -ss} is placed BEFORE {@code -i}:
     * since the output is re-encoded (not stream-copied), ffmpeg seeks to the nearest preceding
     * keyframe and decodes forward to the exact requested frame before encoding starts — fast
     * AND frame-accurate, not the "may land near but not exactly on the target" behavior that
     * applies to copy-mode trimming.
     */
    public boolean compress(Path input, Path output, Double trimStartSeconds, Double trimDurationSeconds) {
        List<String> command = new ArrayList<>();
        command.add(ffmpegPath);
        command.add("-y");
        if (trimStartSeconds != null) {
            command.add("-ss");
            command.add(String.format(Locale.ROOT, "%.3f", trimStartSeconds));
        }
        command.add("-i");
        command.add(input.toString());
        if (trimDurationSeconds != null) {
            command.add("-t");
            command.add(String.format(Locale.ROOT, "%.3f", trimDurationSeconds));
        }
        command.add("-vf");
        command.add("scale='min(" + MAX_WIDTH_PX + ",iw)':'min(" + MAX_HEIGHT_PX + ",ih)'"
                + ":force_original_aspect_ratio=decrease:force_divisible_by=2");
        command.add("-crf");
        command.add(String.valueOf(CRF));
        command.add("-preset");
        command.add("veryfast");
        command.add("-c:v");
        command.add("libx264");
        command.add("-c:a");
        command.add("aac");
        command.add("-b:a");
        command.add("128k");
        command.add("-movflags");
        command.add("+faststart");
        command.add("-fs");
        command.add(String.valueOf(SAFETY_MAX_BYTES));
        command.add(output.toString());
        try {
            Process process = new ProcessBuilder(command).redirectErrorStream(true).start();
            String processOutput;
            try (InputStream stream = process.getInputStream()) {
                processOutput = new String(stream.readAllBytes());
            }
            if (!process.waitFor(PROCESS_TIMEOUT_SECONDS, TimeUnit.SECONDS)) {
                process.destroyForcibly();
                log.warn("ffmpeg video compression timed out after {}s for {}", PROCESS_TIMEOUT_SECONDS, input);
                return false;
            }
            if (process.exitValue() != 0 || !Files.isRegularFile(output) || Files.size(output) == 0) {
                log.warn("ffmpeg video compression failed (exit={}) for {}: {}",
                        process.exitValue(), input, lastLines(processOutput, 15));
                return false;
            }
            return true;
        } catch (Exception e) {
            log.warn("ffmpeg video compression threw for {}: {}", input, e.getMessage());
            return false;
        }
    }

    private static String lastLines(String text, int maxLines) {
        String[] lines = text.split("\n");
        int from = Math.max(0, lines.length - maxLines);
        return String.join("\n", List.of(lines).subList(from, lines.length));
    }
}
