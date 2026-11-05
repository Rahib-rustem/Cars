package com.cars.media;

import org.junit.jupiter.api.Test;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Verifies each EXIF orientation value's pixel transform against the standard's
 * "which corner moves where" semantics (not against the formula in isolation) — e.g. orientation
 * 6 (rotate 90 CW) must put the original's bottom-left pixel at the new image's top-left corner,
 * because that is what physically rotating a photo clockwise does.
 */
class ExifOrientationTest {

    /** 3 wide x 2 tall; pixel (x, y) encodes its own coordinates so any remap is checkable. */
    private static BufferedImage markerImage(int w, int h) {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                img.setRGB(x, y, (x << 16) | (y << 8));
            }
        }
        return img;
    }

    private static int pixel(BufferedImage img, int x, int y) {
        return img.getRGB(x, y);
    }

    @Test
    void orientation1_or_unknown_isNoOp() {
        BufferedImage src = markerImage(3, 2);
        assertEquals(src, ExifOrientation.apply(src, 1));
        assertEquals(src, ExifOrientation.apply(src, 0));
        assertEquals(src, ExifOrientation.apply(src, 9));
    }

    @Test
    void orientation2_mirrorsHorizontal_sameSize() {
        BufferedImage src = markerImage(3, 2);
        BufferedImage out = ExifOrientation.apply(src, 2);
        assertEquals(3, out.getWidth());
        assertEquals(2, out.getHeight());
        // new top-left == old top-right; new top-right == old top-left
        assertEquals(pixel(src, 2, 0), pixel(out, 0, 0));
        assertEquals(pixel(src, 0, 0), pixel(out, 2, 0));
    }

    @Test
    void orientation3_rotates180_sameSize() {
        BufferedImage src = markerImage(3, 2);
        BufferedImage out = ExifOrientation.apply(src, 3);
        assertEquals(3, out.getWidth());
        assertEquals(2, out.getHeight());
        // new top-left == old bottom-right
        assertEquals(pixel(src, 2, 1), pixel(out, 0, 0));
        assertEquals(pixel(src, 0, 0), pixel(out, 2, 1));
    }

    @Test
    void orientation4_mirrorsVertical_sameSize() {
        BufferedImage src = markerImage(3, 2);
        BufferedImage out = ExifOrientation.apply(src, 4);
        assertEquals(3, out.getWidth());
        assertEquals(2, out.getHeight());
        // new top-left == old bottom-left
        assertEquals(pixel(src, 0, 1), pixel(out, 0, 0));
        assertEquals(pixel(src, 0, 0), pixel(out, 0, 1));
    }

    @Test
    void orientation5_transposesAndSwapsDimensions() {
        BufferedImage src = markerImage(3, 2);
        BufferedImage out = ExifOrientation.apply(src, 5);
        assertEquals(2, out.getWidth());
        assertEquals(3, out.getHeight());
        for (int y = 0; y < 2; y++) {
            for (int x = 0; x < 3; x++) {
                assertEquals(pixel(src, x, y), pixel(out, y, x),
                        "transpose must satisfy out(y,x) == in(x,y) at (" + x + "," + y + ")");
            }
        }
    }

    @Test
    void orientation6_rotates90Clockwise_andSwapsDimensions() {
        BufferedImage src = markerImage(3, 2); // w=3, h=2
        BufferedImage out = ExifOrientation.apply(src, 6);
        assertEquals(2, out.getWidth());  // outW = h
        assertEquals(3, out.getHeight()); // outH = w

        // Rotating clockwise: old top-left -> new top-right; old top-right -> new bottom-right;
        // old bottom-left -> new top-left; old bottom-right -> new bottom-left.
        assertEquals(pixel(src, 0, 1), pixel(out, 0, 0));                       // new TL = old BL
        assertEquals(pixel(src, 0, 0), pixel(out, out.getWidth() - 1, 0));       // new TR = old TL
        assertEquals(pixel(src, 2, 0), pixel(out, out.getWidth() - 1, out.getHeight() - 1)); // new BR = old TR
        assertEquals(pixel(src, 2, 1), pixel(out, 0, out.getHeight() - 1));      // new BL = old BR
    }

    @Test
    void orientation7_isTransverse_andSwapsDimensions() {
        BufferedImage src = markerImage(3, 2);
        BufferedImage out = ExifOrientation.apply(src, 7);
        assertEquals(2, out.getWidth());
        assertEquals(3, out.getHeight());
        // Transverse == transpose then rotate 180: out(ox,oy) == in(w-1-oy, h-1-ox).
        for (int oy = 0; oy < 3; oy++) {
            for (int ox = 0; ox < 2; ox++) {
                assertEquals(pixel(src, 3 - 1 - oy, 2 - 1 - ox), pixel(out, ox, oy));
            }
        }
    }

    @Test
    void orientation8_rotates270Clockwise_andSwapsDimensions() {
        BufferedImage src = markerImage(3, 2); // w=3, h=2
        BufferedImage out = ExifOrientation.apply(src, 8);
        assertEquals(2, out.getWidth());
        assertEquals(3, out.getHeight());

        // Rotating 270 CW (= 90 CCW): old top-left -> new bottom-left; old top-right -> new
        // top-left; old bottom-left -> new bottom-right; old bottom-right -> new top-right.
        assertEquals(pixel(src, 2, 0), pixel(out, 0, 0));                       // new TL = old TR
        assertEquals(pixel(src, 0, 0), pixel(out, 0, out.getHeight() - 1));     // new BL = old TL
        assertEquals(pixel(src, 2, 1), pixel(out, out.getWidth() - 1, 0));      // new TR = old BR
        assertEquals(pixel(src, 0, 1), pixel(out, out.getWidth() - 1, out.getHeight() - 1)); // new BR = old BL
    }

    // ─── read(): parses a minimal, hand-built JPEG APP1/Exif/TIFF/IFD0 segment ──────────────

    private static byte[] jpegWithOrientation(Integer orientationOrNull, boolean littleEndian) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(0xFF); out.write(0xD8); // SOI

        if (orientationOrNull != null) {
            byte[] app1 = buildApp1(orientationOrNull, littleEndian);
            out.write(0xFF); out.write(0xE1);
            out.write((app1.length + 2) >> 8);
            out.write((app1.length + 2) & 0xFF);
            out.write(app1);
        }

        out.write(0xFF); out.write(0xD9); // EOI
        return out.toByteArray();
    }

    private static byte[] buildApp1(int orientation, boolean littleEndian) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(new byte[]{'E', 'x', 'i', 'f', 0, 0});

        out.write(littleEndian ? new byte[]{'I', 'I'} : new byte[]{'M', 'M'});
        writeU16(out, 0x002A, littleEndian);
        writeU32(out, 8, littleEndian); // first IFD right after this 8-byte header

        writeU16(out, 1, littleEndian); // one entry
        writeU16(out, 0x0112, littleEndian); // tag: Orientation
        writeU16(out, 3, littleEndian);      // type: SHORT
        writeU32(out, 1, littleEndian);      // count: 1
        writeU16(out, orientation, littleEndian);
        writeU16(out, 0, littleEndian); // padding to fill the 4-byte value slot

        return out.toByteArray();
    }

    private static void writeU16(ByteArrayOutputStream out, int value, boolean littleEndian) {
        if (littleEndian) {
            out.write(value & 0xFF);
            out.write((value >> 8) & 0xFF);
        } else {
            out.write((value >> 8) & 0xFF);
            out.write(value & 0xFF);
        }
    }

    private static void writeU32(ByteArrayOutputStream out, long value, boolean littleEndian) {
        if (littleEndian) {
            out.write((int) (value & 0xFF));
            out.write((int) ((value >> 8) & 0xFF));
            out.write((int) ((value >> 16) & 0xFF));
            out.write((int) ((value >> 24) & 0xFF));
        } else {
            out.write((int) ((value >> 24) & 0xFF));
            out.write((int) ((value >> 16) & 0xFF));
            out.write((int) ((value >> 8) & 0xFF));
            out.write((int) (value & 0xFF));
        }
    }

    @Test
    void read_noExifSegment_returnsNormal() throws IOException {
        assertEquals(1, ExifOrientation.read(jpegWithOrientation(null, true)));
    }

    @Test
    void read_notAJpeg_returnsNormal() {
        assertEquals(1, ExifOrientation.read(new byte[]{1, 2, 3, 4, 5}));
        assertEquals(1, ExifOrientation.read(new byte[0]));
    }

    @Test
    void read_littleEndianOrientation6_parsedCorrectly() throws IOException {
        assertEquals(6, ExifOrientation.read(jpegWithOrientation(6, true)));
    }

    @Test
    void read_bigEndianOrientation8_parsedCorrectly() throws IOException {
        assertEquals(8, ExifOrientation.read(jpegWithOrientation(8, false)));
    }

    @Test
    void read_allEightValues_roundTrip() throws IOException {
        for (int orientation = 1; orientation <= 8; orientation++) {
            assertEquals(orientation, ExifOrientation.read(jpegWithOrientation(orientation, true)),
                    "orientation " + orientation + " (little-endian)");
            assertEquals(orientation, ExifOrientation.read(jpegWithOrientation(orientation, false)),
                    "orientation " + orientation + " (big-endian)");
        }
    }
}
