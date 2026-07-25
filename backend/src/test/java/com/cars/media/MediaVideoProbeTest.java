package com.cars.media;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MediaVideoProbeTest {

    @TempDir
    Path tempDir;

    @Test
    void readsDurationFromMvhd() throws Exception {
        Path mp4 = tempDir.resolve("clip.mp4");
        Files.write(mp4, buildMinimalMp4(30_000, 1_000)); // 30 seconds

        double seconds = MediaVideoProbe.readDurationSeconds(mp4);
        assertEquals(30.0, seconds, 0.001);
    }

    @Test
    void rejectsMissingMoov() {
        Path bad = tempDir.resolve("bad.mp4");
        assertThrows(Exception.class, () -> {
            Files.write(bad, new byte[] {0, 0, 0, 16, 'f', 't', 'y', 'p', 'i', 's', 'o', 'm', 0, 0, 0, 0});
            MediaVideoProbe.readDurationSeconds(bad);
        });
    }

    @Test
    void durationWithinListingLimitsHelper() throws Exception {
        Path mp4 = tempDir.resolve("ok.mp4");
        Files.write(mp4, buildMinimalMp4(45_000, 1_000));
        double seconds = MediaVideoProbe.readDurationSeconds(mp4);
        assertTrue(seconds >= ListingMediaLimits.MIN_VIDEO_SECONDS);
        assertTrue(seconds <= ListingMediaLimits.MAX_VIDEO_SECONDS);
    }

    /** ftyp + moov/mvhd (version 0), timescale + duration big-endian. */
    private static byte[] buildMinimalMp4(int duration, int timescale) {
        byte[] mvhdPayload = new byte[20];
        // version 0 + flags
        mvhdPayload[0] = 0;
        // creation + modification (8 bytes zeros already)
        ByteBuffer.wrap(mvhdPayload, 12, 4).order(ByteOrder.BIG_ENDIAN).putInt(timescale);
        ByteBuffer.wrap(mvhdPayload, 16, 4).order(ByteOrder.BIG_ENDIAN).putInt(duration);

        byte[] mvhd = box("mvhd", mvhdPayload);
        byte[] moov = box("moov", mvhd);
        byte[] ftyp = box("ftyp", new byte[] {'i', 's', 'o', 'm', 0, 0, 0, 0, 'i', 's', 'o', 'm'});

        byte[] out = new byte[ftyp.length + moov.length];
        System.arraycopy(ftyp, 0, out, 0, ftyp.length);
        System.arraycopy(moov, 0, out, ftyp.length, moov.length);
        return out;
    }

    private static byte[] box(String type, byte[] payload) {
        int size = 8 + payload.length;
        byte[] box = new byte[size];
        ByteBuffer.wrap(box).order(ByteOrder.BIG_ENDIAN).putInt(size);
        byte[] typeBytes = type.getBytes(java.nio.charset.StandardCharsets.ISO_8859_1);
        System.arraycopy(typeBytes, 0, box, 4, 4);
        System.arraycopy(payload, 0, box, 8, payload.length);
        return box;
    }
}
