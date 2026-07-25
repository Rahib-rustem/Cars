package com.cars.media;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MediaMagicBytesTest {

    @Test
    void sniffsJpegPngWebp() {
        assertEquals("image/jpeg", MediaMagicBytes.sniffImageContentType(new byte[] {
                (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0x00
        }));
        assertEquals("image/png", MediaMagicBytes.sniffImageContentType(new byte[] {
                (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
        }));
        assertEquals("image/webp", MediaMagicBytes.sniffImageContentType(new byte[] {
                'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P'
        }));
    }

    @Test
    void acceptsMp4AndQuickTimeBrands() {
        assertEquals("video/mp4", MediaMagicBytes.sniffVideoContentType(ftyp("isom")));
        assertEquals("video/mp4", MediaMagicBytes.sniffVideoContentType(ftyp("mp42")));
        assertEquals("video/quicktime", MediaMagicBytes.sniffVideoContentType(ftyp("qt  ")));
    }

    @Test
    void rejectsHeicAndM4aAsVideo() {
        assertEquals("", MediaMagicBytes.sniffVideoContentType(ftyp("heic")));
        assertEquals("", MediaMagicBytes.sniffVideoContentType(ftyp("mif1")));
        assertEquals("", MediaMagicBytes.sniffVideoContentType(ftyp("M4A ")));
        assertEquals("", MediaMagicBytes.sniffVideoContentType(ftyp("xxxx")));
    }

    @Test
    void looksLikeAllowedMediaCoversPdf() {
        assertTrue(MediaMagicBytes.looksLikeAllowedMedia(new byte[] {
                '%', 'P', 'D', 'F', '-', '1', '.', '4'
        }));
    }

    private static byte[] ftyp(String brand) {
        byte[] bytes = new byte[16];
        bytes[0] = 0;
        bytes[1] = 0;
        bytes[2] = 0;
        bytes[3] = 16;
        bytes[4] = 'f';
        bytes[5] = 't';
        bytes[6] = 'y';
        bytes[7] = 'p';
        byte[] brandBytes = brand.getBytes(java.nio.charset.StandardCharsets.ISO_8859_1);
        System.arraycopy(brandBytes, 0, bytes, 8, 4);
        return bytes;
    }
}
