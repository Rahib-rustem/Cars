package com.cars.media;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Pins the listing photo standard — docs/flows/media/LISTING-PHOTO-STANDARD.md. A failure here means a
 * change to the stored size or encoding of every listing photo: make it only as a product
 * decision, updating the document (with its reference measurements) in the same change.
 */
class ListingPhotoStandardTest {

    @Test
    void theStandardValues_areExactlyTheMeasuredReference() {
        assertEquals(1024, ListingPhotoStandard.MAX_WIDTH_PX);
        assertEquals(768, ListingPhotoStandard.MAX_HEIGHT_PX);
        assertEquals(0.87f, ListingPhotoStandard.JPEG_QUALITY);
    }

    /** The measured reference (4:3 → 1024×768, 16:9 → 1024×576, portrait → 576×768) and other shapes. */
    @ParameterizedTest(name = "{0}×{1} → {2}×{3}")
    @CsvSource({
            "4000, 3000, 1024, 768",  // reference 4:3
            "3000, 4000, 576, 768",   // reference portrait
            "1920, 1080, 1024, 576",  // reference 16:9 — fitted, not cropped
            "1080, 1920, 432, 768",   // 9:16
            "4000, 1000, 1024, 256",  // panorama
            "1600, 1200, 1024, 768",
            "640, 480, 640, 480",     // already inside the box — never enlarged
            "1024, 768, 1024, 768",
    })
    void fit_keepsTheAspect_insideTheBox_neverEnlarges(int w, int h, int expectedW, int expectedH) {
        assertArrayEquals(new int[] {expectedW, expectedH}, ListingPhotoStandard.fit(w, h));
    }

    @Test
    void resize_returnsTheSameImage_whenItAlreadyFits() {
        BufferedImage small = new BufferedImage(640, 480, BufferedImage.TYPE_INT_RGB);
        assertSame(small, ListingPhotoStandard.resize(small));
    }

    @Test
    void writeJpeg_isBaseline_quality87_noExif() throws Exception {
        BufferedImage photo = ListingPhotoStandard.resize(detailedPhoto(1920, 1080));
        byte[] jpeg = ListingPhotoStandard.writeJpeg(photo);

        BufferedImage decoded = ImageIO.read(new ByteArrayInputStream(jpeg));
        assertEquals(1024, decoded.getWidth());
        assertEquals(576, decoded.getHeight());

        JpegHeader header = JpegHeader.read(jpeg);
        assertTrue(header.baseline, "baseline JPEG (SOF0)");
        assertFalse(header.hasExif, "no EXIF/APP1 — location and camera data are dropped");
        assertEquals(87, header.estimatedQuality(), "IJG quality estimated from the luminance table");
    }

    @Test
    void writeJpeg_sameInput_sameBytes() throws Exception {
        BufferedImage photo = ListingPhotoStandard.resize(detailedPhoto(1600, 1200));
        assertArrayEquals(ListingPhotoStandard.writeJpeg(photo), ListingPhotoStandard.writeJpeg(photo));
    }

    private static BufferedImage detailedPhoto(int width, int height) {
        BufferedImage img = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {
                img.setRGB(x, y, ((x * 31 + y * 17) % 255 << 16) | ((x * 7) % 255 << 8) | ((y * 13) % 255));
            }
        }
        return img;
    }

    /** The few header facts the standard fixes — read straight from the JPEG markers. */
    private static final class JpegHeader {
        private static final int[] STD_LUMINANCE = {
                16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55,
                14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62,
                18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92,
                49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99};

        boolean baseline;
        boolean hasExif;
        List<Integer> luminance = new ArrayList<>();

        static JpegHeader read(byte[] d) {
            JpegHeader h = new JpegHeader();
            int i = 2;
            while (i + 4 < d.length && (d[i] & 0xFF) == 0xFF) {
                int marker = d[i + 1] & 0xFF;
                int length = ((d[i + 2] & 0xFF) << 8) | (d[i + 3] & 0xFF);
                if (marker == 0xC0) h.baseline = true;
                if (marker == 0xE1) h.hasExif = true;
                if (marker == 0xDB && h.luminance.isEmpty() && (d[i + 4] & 0x0F) == 0 && (d[i + 4] >> 4) == 0) {
                    for (int k = 0; k < 64; k++) h.luminance.add(d[i + 5 + k] & 0xFF);
                }
                if (marker == 0xDA) break;
                i += 2 + length;
            }
            return h;
        }

        /** Inverse of libjpeg's quality scaling (the table sum is order-independent). */
        int estimatedQuality() {
            double sum = luminance.stream().mapToInt(Integer::intValue).sum();
            double std = 0;
            for (int v : STD_LUMINANCE) std += v;
            double scale = sum / std * 100;
            return (int) Math.round(scale <= 100 ? (200 - scale) / 2 : 5000 / scale);
        }
    }
}
