package com.cars.media;

import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

/**
 * Reads duration from MP4 / QuickTime (ISO BMFF) via the {@code mvhd} box.
 * Works when {@code moov} is at the start or end of the file (typical phone videos).
 */
public final class MediaVideoProbe {

    private MediaVideoProbe() {
    }

    public static double readDurationSeconds(Path path) throws IOException {
        try (RandomAccessFile raf = new RandomAccessFile(path.toFile(), "r")) {
            Double seconds = findMvhdDurationSeconds(raf, 0L, raf.length());
            if (seconds == null || !Double.isFinite(seconds) || seconds <= 0) {
                throw new IOException("Video duration not found");
            }
            return seconds;
        }
    }

    private static Double findMvhdDurationSeconds(RandomAccessFile raf, long start, long end) throws IOException {
        long offset = start;
        while (offset + 8 <= end) {
            raf.seek(offset);
            long size = Integer.toUnsignedLong(raf.readInt());
            byte[] typeBytes = new byte[4];
            raf.readFully(typeBytes);
            String type = new String(typeBytes, StandardCharsets.ISO_8859_1);
            long headerSize = 8;

            if (size == 1) {
                if (offset + 16 > end) {
                    return null;
                }
                size = raf.readLong();
                headerSize = 16;
            } else if (size == 0) {
                size = end - offset;
            }

            if (size < headerSize || offset + size > end) {
                return null;
            }

            long contentStart = offset + headerSize;
            long contentEnd = offset + size;

            if ("mvhd".equals(type)) {
                return parseMvhd(raf, contentStart);
            }
            if ("moov".equals(type) || "trak".equals(type) || "mdia".equals(type)) {
                Double nested = findMvhdDurationSeconds(raf, contentStart, contentEnd);
                if (nested != null) {
                    return nested;
                }
            }

            offset = contentEnd;
        }
        return null;
    }

    private static double parseMvhd(RandomAccessFile raf, long payloadStart) throws IOException {
        raf.seek(payloadStart);
        int version = raf.readUnsignedByte();
        raf.skipBytes(3); // flags

        long timescale;
        long duration;
        if (version == 1) {
            raf.skipBytes(16); // creation + modification (64-bit each)
            timescale = Integer.toUnsignedLong(raf.readInt());
            duration = raf.readLong();
        } else {
            raf.skipBytes(8); // creation + modification (32-bit each)
            timescale = Integer.toUnsignedLong(raf.readInt());
            duration = Integer.toUnsignedLong(raf.readInt());
        }

        if (timescale <= 0 || duration <= 0) {
            throw new IOException("Invalid mvhd timescale/duration");
        }
        return (double) duration / (double) timescale;
    }
}
