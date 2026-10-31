package com.cars.media;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** The dealer logo/cover standard — docs/flows/media/LISTING-PHOTO-STANDARD.md §7. */
class DealerImageStandardTest {

    @Test
    void theStandardValues_areTheMeasuredReference() {
        assertEquals(352, DealerImageStandard.LOGO_SIZE_PX);
        assertEquals(2020.0 / 646.0, DealerImageStandard.COVER_RATIO);
        assertEquals(0.05, DealerImageStandard.COVER_RATIO_TOLERANCE);
    }

    // ─── logo ───────────────────────────────────────────────────────────────

    @Test
    void logo_wide_transparentPng_isFittedOnWhite_352Square_jpeg_neverCropped() throws Exception {
        BufferedImage logo = new BufferedImage(1000, 500, BufferedImage.TYPE_INT_ARGB); // transparent
        Graphics2D g = logo.createGraphics();
        g.setColor(Color.RED);
        g.fillRect(0, 0, 1000, 500); // red edge to edge — a crop would lose the left/right red
        g.dispose();
        DealerImageStandard.Encoded out = DealerImageStandard.encodeLogo(png(logo));

        assertEquals("image/jpeg", out.contentType());
        BufferedImage stored = ImageIO.read(new ByteArrayInputStream(out.bytes()));
        assertEquals(352, stored.getWidth());
        assertEquals(352, stored.getHeight());
        assertWhite(stored.getRGB(176, 5));     // above the logo: white padding
        assertRed(stored.getRGB(4, 176));       // the logo's left edge is kept
        assertRed(stored.getRGB(347, 176));     // and its right edge
        assertEquals(0, JpegMarkers.read(out.bytes()).app1, "no EXIF");
    }

    @Test
    void logo_smallerThanTheSquare_isCentred_notEnlarged() throws Exception {
        BufferedImage logo = solid(120, 120, Color.BLUE);
        BufferedImage stored = ImageIO.read(new ByteArrayInputStream(DealerImageStandard.encodeLogo(png(logo)).bytes()));
        assertEquals(352, stored.getWidth());
        assertWhite(stored.getRGB(100, 100));   // outside the centred 120 px block
        assertBlue(stored.getRGB(176, 176));
        assertBlue(stored.getRGB(120, 176));    // 116..235 is the logo
        assertWhite(stored.getRGB(105, 176));
    }

    // ─── cover ratio ────────────────────────────────────────────────────────

    @ParameterizedTest(name = "{0}×{1} → {2}")
    @CsvSource({
            "2020, 646, true", "2216, 709, true", "1010, 323, true",
            "2120, 646, true", "1924, 646, true",
            "2140, 646, false", "1910, 646, false", "1508, 401, false", "2020, 1000, false", "1010, 1010, false",
    })
    void coverRatio_is2020by646_plusMinus5Percent(int w, int h, boolean ok) {
        assertEquals(ok, DealerImageStandard.coverRatioOk(w, h));
    }

    // ─── cover metadata, pixels untouched ───────────────────────────────────

    @Test
    void cover_jpeg_dropsExifIptcComment_keepsIccAdobe_andTheImageBytes() throws Exception {
        byte[] plain = jpeg(solid(2020, 646, Color.GRAY));
        byte[] withMeta = insertAfterSoi(plain,
                segment(0xE1, "Exif\0\0GPS-and-camera".getBytes(StandardCharsets.ISO_8859_1)),
                segment(0xED, "Photoshop 3.0\0IPTC".getBytes(StandardCharsets.ISO_8859_1)),
                segment(0xFE, "comment".getBytes(StandardCharsets.ISO_8859_1)),
                segment(0xE2, "ICC_PROFILE\0data".getBytes(StandardCharsets.ISO_8859_1)),
                segment(0xEE, "Adobe\0data".getBytes(StandardCharsets.ISO_8859_1)));

        DealerImageStandard.Encoded out = DealerImageStandard.cleanCover(withMeta, "image/jpeg", 2020, 646);

        JpegMarkers m = JpegMarkers.read(out.bytes());
        assertEquals(0, m.app1);
        assertEquals(0, m.app13);
        assertEquals(0, m.comments);
        assertEquals(1, m.app2);
        assertEquals(1, m.app14);
        assertArrayEquals(scanData(withMeta), scanData(out.bytes()), "image data byte for byte");
        assertEquals(2020, out.width());
    }

    @Test
    void cover_jpegWithExifRotation_isTurnedUpright_andHasNoExif() throws Exception {
        BufferedImage sideways = solid(646, 2020, Color.GREEN);
        byte[] rotated = insertAfterSoi(jpeg(sideways), segment(0xE1, exifOrientation(6)));

        DealerImageStandard.Encoded out = DealerImageStandard.cleanCover(rotated, "image/jpeg", 2020, 646);

        BufferedImage upright = ImageIO.read(new ByteArrayInputStream(out.bytes()));
        assertEquals(2020, upright.getWidth());
        assertEquals(646, upright.getHeight());
        assertEquals(0, JpegMarkers.read(out.bytes()).app1);
    }

    @Test
    void cover_png_dropsTextExifTime_keepsEveryImageChunk() throws Exception {
        byte[] plain = png(solid(2020, 646, Color.ORANGE));
        byte[] withMeta = insertPngChunksAfterIhdr(plain,
                pngChunk("tEXt", "Author\0someone"), pngChunk("eXIf", "MM\0*gps"),
                pngChunk("iTXt", "XML:com.adobe.xmp\0\0\0\0\0x"), pngChunk("tIME", "\u0007ê\n\u001e\0\0\0"));

        byte[] out = DealerImageStandard.cleanCover(withMeta, "image/png", 2020, 646).bytes();

        List<String> types = pngChunkTypes(out);
        for (String meta : List.of("tEXt", "eXIf", "iTXt", "tIME")) assertFalse(types.contains(meta), meta);
        assertArrayEquals(plain, out, "back to the original file exactly");
    }

    @Test
    void cover_webp_dropsExifAndXmp_clearsTheirFlags_fixesTheRiffSize() throws Exception {
        byte[] vp8x = new byte[10];
        vp8x[0] = 0x0C | 0x10; // EXIF + XMP + alpha flags
        byte[] image = "VP8L-image-bytes".getBytes(StandardCharsets.ISO_8859_1);
        byte[] in = riff(webpChunk("VP8X", vp8x), webpChunk("VP8L", image),
                webpChunk("EXIF", "gps".getBytes(StandardCharsets.ISO_8859_1)),
                webpChunk("XMP ", "<x/>".getBytes(StandardCharsets.ISO_8859_1)));

        byte[] out = DealerImageStandard.cleanCover(in, "image/webp", 2020, 646).bytes();

        byte[] expected = riff(webpChunk("VP8X", new byte[] {0x10, 0, 0, 0, 0, 0, 0, 0, 0, 0}), webpChunk("VP8L", image));
        assertArrayEquals(expected, out);
    }

    // ─── helpers ────────────────────────────────────────────────────────────

    private static BufferedImage solid(int w, int h, Color c) {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(c);
        g.fillRect(0, 0, w, h);
        g.dispose();
        return img;
    }

    private static byte[] png(BufferedImage img) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "png", out);
        return out.toByteArray();
    }

    private static byte[] jpeg(BufferedImage img) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "jpg", out);
        return out.toByteArray();
    }

    private static void assertWhite(int rgb) {
        assertTrue(channel(rgb, 16) > 240 && channel(rgb, 8) > 240 && channel(rgb, 0) > 240, "white, got " + Integer.toHexString(rgb));
    }

    private static void assertRed(int rgb) {
        assertTrue(channel(rgb, 16) > 200 && channel(rgb, 8) < 60 && channel(rgb, 0) < 60, "red, got " + Integer.toHexString(rgb));
    }

    private static void assertBlue(int rgb) {
        assertTrue(channel(rgb, 0) > 200 && channel(rgb, 16) < 60, "blue, got " + Integer.toHexString(rgb));
    }

    private static int channel(int rgb, int shift) {
        return (rgb >> shift) & 0xFF;
    }

    private static byte[] segment(int marker, byte[] payload) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(0xFF);
        out.write(marker);
        out.write((payload.length + 2) >> 8);
        out.write((payload.length + 2) & 0xFF);
        out.writeBytes(payload);
        return out.toByteArray();
    }

    private static byte[] insertAfterSoi(byte[] jpeg, byte[]... segments) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(jpeg, 0, 2);
        for (byte[] s : segments) out.writeBytes(s);
        out.write(jpeg, 2, jpeg.length - 2);
        return out.toByteArray();
    }

    /** Minimal big-endian EXIF APP1 payload carrying only the orientation tag. */
    private static byte[] exifOrientation(int orientation) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.writeBytes(new byte[] {'E', 'x', 'i', 'f', 0, 0, 'M', 'M', 0, 0x2A, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1});
        out.write(0);
        out.write(orientation);
        out.writeBytes(new byte[] {0, 0, 0, 0, 0, 0});
        return out.toByteArray();
    }

    private static byte[] scanData(byte[] jpeg) {
        for (int i = 2; i + 1 < jpeg.length; i++) {
            if ((jpeg[i] & 0xFF) == 0xFF && (jpeg[i + 1] & 0xFF) == 0xDA) {
                return java.util.Arrays.copyOfRange(jpeg, i, jpeg.length);
            }
        }
        throw new AssertionError("no SOS");
    }

    private static final class JpegMarkers {
        int app1, app2, app13, app14, comments;

        static JpegMarkers read(byte[] d) {
            JpegMarkers m = new JpegMarkers();
            int i = 2;
            while (i + 4 <= d.length && (d[i] & 0xFF) == 0xFF) {
                int marker = d[i + 1] & 0xFF;
                if (marker == 0xDA) break;
                int length = ((d[i + 2] & 0xFF) << 8) | (d[i + 3] & 0xFF);
                if (marker == 0xE1) m.app1++;
                if (marker == 0xE2) m.app2++;
                if (marker == 0xED) m.app13++;
                if (marker == 0xEE) m.app14++;
                if (marker == 0xFE) m.comments++;
                i += 2 + length;
            }
            return m;
        }
    }

    private static byte[] pngChunk(String type, String data) {
        byte[] payload = data.getBytes(StandardCharsets.ISO_8859_1);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.writeBytes(new byte[] {(byte) (payload.length >> 24), (byte) (payload.length >> 16), (byte) (payload.length >> 8), (byte) payload.length});
        out.writeBytes(type.getBytes(StandardCharsets.US_ASCII));
        out.writeBytes(payload);
        out.writeBytes(new byte[4]); // CRC is not checked by the strip
        return out.toByteArray();
    }

    private static byte[] insertPngChunksAfterIhdr(byte[] png, byte[]... chunks) {
        int afterIhdr = 8 + 12 + 13;
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(png, 0, afterIhdr);
        for (byte[] c : chunks) out.writeBytes(c);
        out.write(png, afterIhdr, png.length - afterIhdr);
        return out.toByteArray();
    }

    private static List<String> pngChunkTypes(byte[] png) {
        List<String> types = new ArrayList<>();
        int i = 8;
        while (i + 12 <= png.length) {
            int len = ((png[i] & 0xFF) << 24) | ((png[i + 1] & 0xFF) << 16) | ((png[i + 2] & 0xFF) << 8) | (png[i + 3] & 0xFF);
            types.add(new String(png, i + 4, 4, StandardCharsets.US_ASCII));
            i += len + 12;
        }
        return types;
    }

    private static byte[] webpChunk(String type, byte[] data) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.writeBytes(type.getBytes(StandardCharsets.US_ASCII));
        out.writeBytes(new byte[] {(byte) data.length, (byte) (data.length >> 8), (byte) (data.length >> 16), (byte) (data.length >> 24)});
        out.writeBytes(data);
        if ((data.length & 1) == 1) out.write(0);
        return out.toByteArray();
    }

    private static byte[] riff(byte[]... chunks) {
        ByteArrayOutputStream body = new ByteArrayOutputStream();
        for (byte[] c : chunks) body.writeBytes(c);
        int size = body.size() + 4;
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.writeBytes("RIFF".getBytes(StandardCharsets.US_ASCII));
        out.writeBytes(new byte[] {(byte) size, (byte) (size >> 8), (byte) (size >> 16), (byte) (size >> 24)});
        out.writeBytes("WEBP".getBytes(StandardCharsets.US_ASCII));
        out.writeBytes(body.toByteArray());
        return out.toByteArray();
    }
}
