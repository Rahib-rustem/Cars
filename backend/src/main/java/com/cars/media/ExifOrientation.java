package com.cars.media;

import java.awt.image.BufferedImage;

/**
 * Reads the EXIF Orientation tag from JPEG bytes and applies the matching pixel-level
 * rotation/flip. {@code ImageIO.read()} decodes raw sensor pixel data and never consults EXIF —
 * most phone cameras (iPhones especially) never physically rotate the pixel buffer for a
 * portrait shot, relying entirely on this tag for a viewer to display it upright. Without this,
 * a portrait phone photo decoded and re-encoded by {@code normalizeListingImage} would be stored
 * and served sideways or upside down.
 */
final class ExifOrientation {

    private ExifOrientation() {
    }

    /** 1-8 per the EXIF standard (1 = normal, no transform needed). Returns 1 for anything that
     * isn't a JPEG, has no Exif APP1 segment, or looks malformed in any way — never throws. */
    static int read(byte[] jpeg) {
        try {
            return readOrFallback(jpeg);
        } catch (Exception e) {
            return 1;
        }
    }

    private static int readOrFallback(byte[] b) {
        if (b.length < 4 || (b[0] & 0xFF) != 0xFF || (b[1] & 0xFF) != 0xD8) {
            return 1;
        }
        int offset = 2;
        while (offset + 4 <= b.length) {
            if ((b[offset] & 0xFF) != 0xFF) {
                return 1;
            }
            int marker = b[offset + 1] & 0xFF;
            if (marker == 0xD8 || marker == 0xD9) {
                offset += 2;
                continue;
            }
            if (marker == 0xDA) {
                return 1; // start-of-scan: entropy-coded data follows, no more APPn markers
            }
            int segmentLength = ((b[offset + 2] & 0xFF) << 8) | (b[offset + 3] & 0xFF);
            if (segmentLength < 2 || offset + 2 + segmentLength > b.length) {
                return 1;
            }
            if (marker == 0xE1) {
                Integer orientation = tryReadExifOrientation(b, offset + 4, offset + 2 + segmentLength);
                if (orientation != null) {
                    return orientation;
                }
            }
            offset += 2 + segmentLength;
        }
        return 1;
    }

    private static Integer tryReadExifOrientation(byte[] b, int start, int end) {
        if (start + 6 > end
                || b[start] != 'E' || b[start + 1] != 'x' || b[start + 2] != 'i' || b[start + 3] != 'f'
                || b[start + 4] != 0 || b[start + 5] != 0) {
            return null;
        }
        int tiffStart = start + 6;
        if (tiffStart + 8 > end) {
            return null;
        }
        boolean littleEndian;
        if (b[tiffStart] == 'I' && b[tiffStart + 1] == 'I') {
            littleEndian = true;
        } else if (b[tiffStart] == 'M' && b[tiffStart + 1] == 'M') {
            littleEndian = false;
        } else {
            return null;
        }
        if (readU16(b, tiffStart + 2, littleEndian) != 0x002A) {
            return null;
        }
        long firstIfdOffset = readU32(b, tiffStart + 4, littleEndian);
        int ifdOffset = tiffStart + (int) firstIfdOffset;
        if (ifdOffset < tiffStart || ifdOffset + 2 > end) {
            return null;
        }
        int entryCount = readU16(b, ifdOffset, littleEndian);
        int entriesStart = ifdOffset + 2;
        for (int i = 0; i < entryCount; i++) {
            int entryOffset = entriesStart + i * 12;
            if (entryOffset + 12 > end) {
                break;
            }
            int tag = readU16(b, entryOffset, littleEndian);
            if (tag == 0x0112) {
                int type = readU16(b, entryOffset + 2, littleEndian);
                if (type != 3) {
                    return null; // expected SHORT; anything else is not a value we understand
                }
                int value = readU16(b, entryOffset + 8, littleEndian);
                return (value >= 1 && value <= 8) ? value : null;
            }
        }
        return null;
    }

    private static int readU16(byte[] b, int offset, boolean littleEndian) {
        int b0 = b[offset] & 0xFF;
        int b1 = b[offset + 1] & 0xFF;
        return littleEndian ? (b1 << 8) | b0 : (b0 << 8) | b1;
    }

    private static long readU32(byte[] b, int offset, boolean littleEndian) {
        long b0 = b[offset] & 0xFFL;
        long b1 = b[offset + 1] & 0xFFL;
        long b2 = b[offset + 2] & 0xFFL;
        long b3 = b[offset + 3] & 0xFFL;
        return littleEndian
                ? (b3 << 24) | (b2 << 16) | (b1 << 8) | b0
                : (b0 << 24) | (b1 << 16) | (b2 << 8) | b3;
    }

    /**
     * Returns a new image with pixels physically transformed to be upright, or the same
     * instance unchanged if orientation is 1 (normal) or outside the known 1-8 range.
     * Mapping per the EXIF spec (verified against the "which corner moves where" semantics for
     * each value, not just the formula below in isolation):
     * 2=mirror horizontal, 3=rotate 180, 4=mirror vertical, 5=transpose, 6=rotate 90 CW,
     * 7=transverse, 8=rotate 270 CW (90 CCW). 5-8 swap width/height.
     */
    static BufferedImage apply(BufferedImage src, int orientation) {
        if (orientation <= 1 || orientation > 8) {
            return src;
        }
        int w = src.getWidth();
        int h = src.getHeight();
        int[] in = src.getRGB(0, 0, w, h, null, 0, w);

        boolean swap = orientation >= 5;
        int outW = swap ? h : w;
        int outH = swap ? w : h;
        int[] out = new int[outW * outH];

        for (int oy = 0; oy < outH; oy++) {
            for (int ox = 0; ox < outW; ox++) {
                int sx;
                int sy;
                switch (orientation) {
                    case 2 -> { sx = w - 1 - ox; sy = oy; }
                    case 3 -> { sx = w - 1 - ox; sy = h - 1 - oy; }
                    case 4 -> { sx = ox; sy = h - 1 - oy; }
                    case 5 -> { sx = oy; sy = ox; }
                    case 6 -> { sx = oy; sy = h - 1 - ox; }
                    case 7 -> { sx = w - 1 - oy; sy = h - 1 - ox; }
                    case 8 -> { sx = w - 1 - oy; sy = ox; }
                    default -> { sx = ox; sy = oy; }
                }
                out[oy * outW + ox] = in[sy * w + sx];
            }
        }

        BufferedImage result = new BufferedImage(outW, outH, BufferedImage.TYPE_INT_RGB);
        result.setRGB(0, 0, outW, outH, out, 0, outW);
        return result;
    }
}
