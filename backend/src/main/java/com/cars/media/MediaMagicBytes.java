package com.cars.media;

import java.nio.charset.StandardCharsets;
import java.util.Set;

/**
 * Magic-byte sniffers for uploaded media. Shared by MediaService and LocalMediaController
 * so S3/local paths reject the same spoofed payloads.
 */
public final class MediaMagicBytes {

    private static final Set<String> VIDEO_FTYP_BRANDS = Set.of(
            "isom", "iso2", "iso3", "iso4", "iso5", "iso6",
            "mp41", "mp42", "avc1", "M4V ", "M4VH", "M4VP",
            "qt  ", "dash", "mmp4", "MSNV", "NDAS", "ndas",
            "F4V ", "f4v "
    );

    private static final Set<String> REJECTED_FTYP_BRANDS = Set.of(
            "heic", "heif", "heix", "hevc", "hevx", "mif1", "msf1", "miaf",
            "M4A ", "M4B ", "M4P "
    );

    private MediaMagicBytes() {
    }

    public static String sniffImageContentType(byte[] bytes) {
        if (bytes == null) return "";
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (bytes.length >= 8
                && bytes[0] == (byte) 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47) {
            return "image/png";
        }
        if (bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return "image/webp";
        }
        return "";
    }

    public static String sniffVideoContentType(byte[] bytes) {
        if (bytes == null || bytes.length < 12
                || bytes[4] != 'f' || bytes[5] != 't' || bytes[6] != 'y' || bytes[7] != 'p') {
            return "";
        }

        String major = brandAt(bytes, 8);
        if (major.isBlank() || REJECTED_FTYP_BRANDS.contains(major)) {
            return "";
        }
        if ("qt  ".equals(major)) {
            return "video/quicktime";
        }
        if (VIDEO_FTYP_BRANDS.contains(major)) {
            return "video/mp4";
        }

        int limit = Math.min(bytes.length, 64);
        for (int i = 16; i + 4 <= limit; i += 4) {
            String brand = brandAt(bytes, i);
            if (REJECTED_FTYP_BRANDS.contains(brand)) {
                return "";
            }
            if ("qt  ".equals(brand)) {
                return "video/quicktime";
            }
            if (VIDEO_FTYP_BRANDS.contains(brand)) {
                return "video/mp4";
            }
        }
        return "";
    }

    public static String sniffPdfContentType(byte[] bytes) {
        if (bytes == null) return "";
        if (bytes.length >= 5
                && bytes[0] == '%' && bytes[1] == 'P' && bytes[2] == 'D' && bytes[3] == 'F' && bytes[4] == '-') {
            return "application/pdf";
        }
        return "";
    }

    public static boolean looksLikeAllowedMedia(byte[] bytes) {
        return !sniffImageContentType(bytes).isBlank()
                || !sniffVideoContentType(bytes).isBlank()
                || !sniffPdfContentType(bytes).isBlank();
    }

    private static String brandAt(byte[] bytes, int offset) {
        if (bytes.length < offset + 4) {
            return "";
        }
        return new String(bytes, offset, 4, StandardCharsets.ISO_8859_1);
    }
}
