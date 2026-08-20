package com.cars.ai;

import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GeminiMediaPreprocessorTest {

    @Test
    void largePng_becomesBoundedJpeg() throws Exception {
        BufferedImage source = new BufferedImage(1_600, 1_200, BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = source.createGraphics();
        for (int y = 0; y < source.getHeight(); y += 20) {
            graphics.setColor(new Color((y * 17) % 255, (y * 31) % 255, (y * 47) % 255));
            graphics.fillRect(0, y, source.getWidth(), 20);
        }
        graphics.dispose();

        ByteArrayOutputStream png = new ByteArrayOutputStream();
        ImageIO.write(source, "png", png);

        GeminiMediaPreprocessor.PreparedImage result =
                GeminiMediaPreprocessor.prepareImage(png.toByteArray());

        assertNotNull(result);
        assertEquals("image/jpeg", result.mimeType());
        assertTrue(result.bytes().length <= GeminiMediaPreprocessor.MAX_OUTPUT_BYTES);
        BufferedImage decoded = ImageIO.read(new java.io.ByteArrayInputStream(result.bytes()));
        assertEquals(GeminiMediaPreprocessor.MAX_LONG_EDGE_PX,
                Math.max(decoded.getWidth(), decoded.getHeight()));
    }

    @Test
    void invalidBytes_areRejected() {
        assertNull(GeminiMediaPreprocessor.prepareImage(new byte[]{1, 2, 3, 4}));
    }

    @Test
    void contactSheet_containsAllTwentyFiveImagesWithinBound() throws Exception {
        List<GeminiMediaPreprocessor.PreparedImage> images = new ArrayList<>();
        for (int index = 0; index < 25; index++) {
            BufferedImage source = new BufferedImage(800, 600, BufferedImage.TYPE_INT_RGB);
            Graphics2D graphics = source.createGraphics();
            graphics.setColor(new Color((index * 37) % 255, (index * 71) % 255, (index * 113) % 255));
            graphics.fillRect(0, 0, source.getWidth(), source.getHeight());
            graphics.dispose();
            ByteArrayOutputStream jpeg = new ByteArrayOutputStream();
            ImageIO.write(source, "jpeg", jpeg);
            images.add(new GeminiMediaPreprocessor.PreparedImage(jpeg.toByteArray(), "image/jpeg"));
        }

        GeminiMediaPreprocessor.PreparedImage result =
                GeminiMediaPreprocessor.prepareContactSheet(images);

        assertNotNull(result);
        assertTrue(result.bytes().length <= GeminiMediaPreprocessor.MAX_OUTPUT_BYTES);
        BufferedImage decoded = ImageIO.read(new java.io.ByteArrayInputStream(result.bytes()));
        assertEquals(1_200, decoded.getWidth());
        assertEquals(900, decoded.getHeight());
    }

    @Test
    void contactSheet_supportsMinimumThreeImages() throws Exception {
        List<GeminiMediaPreprocessor.PreparedImage> images = List.of(
                preparedSolidImage(640, 800, Color.RED),
                preparedSolidImage(800, 640, Color.GREEN),
                preparedSolidImage(640, 640, Color.BLUE)
        );

        GeminiMediaPreprocessor.PreparedImage result =
                GeminiMediaPreprocessor.prepareContactSheet(images);

        assertNotNull(result);
        BufferedImage decoded = ImageIO.read(new java.io.ByteArrayInputStream(result.bytes()));
        assertEquals(1_200, decoded.getWidth());
        assertEquals(180, decoded.getHeight());
    }

    @Test
    void contactSheet_rejectsEmptyOrCorruptInput() {
        assertNull(GeminiMediaPreprocessor.prepareContactSheet(List.of()));
        assertNull(GeminiMediaPreprocessor.prepareContactSheet(List.of(
                new GeminiMediaPreprocessor.PreparedImage(new byte[]{1, 2, 3}, "image/jpeg")
        )));
    }

    @Test
    void transparentPng_isConvertedToRgbJpeg() throws Exception {
        BufferedImage source = new BufferedImage(900, 900, BufferedImage.TYPE_INT_ARGB);
        Graphics2D graphics = source.createGraphics();
        graphics.setColor(new Color(255, 0, 0, 100));
        graphics.fillOval(50, 50, 800, 800);
        graphics.dispose();
        ByteArrayOutputStream png = new ByteArrayOutputStream();
        ImageIO.write(source, "png", png);

        GeminiMediaPreprocessor.PreparedImage result =
                GeminiMediaPreprocessor.prepareImage(png.toByteArray());

        assertNotNull(result);
        BufferedImage decoded = ImageIO.read(new java.io.ByteArrayInputStream(result.bytes()));
        assertEquals(BufferedImage.TYPE_3BYTE_BGR, decoded.getType());
    }

    @Test
    void extremePortrait_preservesAspectRatioWithinLongEdge() throws Exception {
        GeminiMediaPreprocessor.PreparedImage source =
                preparedSolidImage(640, 4_000, Color.ORANGE);

        GeminiMediaPreprocessor.PreparedImage result =
                GeminiMediaPreprocessor.prepareImage(source.bytes());

        assertNotNull(result);
        BufferedImage decoded = ImageIO.read(new java.io.ByteArrayInputStream(result.bytes()));
        assertEquals(GeminiMediaPreprocessor.MAX_LONG_EDGE_PX, decoded.getHeight());
        assertTrue(decoded.getWidth() >= 200 && decoded.getWidth() <= 206);
    }

    private static GeminiMediaPreprocessor.PreparedImage preparedSolidImage(
            int width, int height, Color color) throws Exception {
        BufferedImage source = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = source.createGraphics();
        graphics.setColor(color);
        graphics.fillRect(0, 0, width, height);
        graphics.dispose();
        ByteArrayOutputStream jpeg = new ByteArrayOutputStream();
        ImageIO.write(source, "jpeg", jpeg);
        return new GeminiMediaPreprocessor.PreparedImage(jpeg.toByteArray(), "image/jpeg");
    }
}
