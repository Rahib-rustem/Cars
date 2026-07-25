package com.cars.media;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MediaImageQualityProbeTest {

    @TempDir
    Path tempDir;

    @Test
    void rejectsHeavyBlackFrame() throws Exception {
        Path file = tempDir.resolve("framed.jpg");
        BufferedImage img = new BufferedImage(800, 600, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.BLACK);
        g.fillRect(0, 0, 800, 600);
        // Busy center content
        for (int y = 80; y < 520; y++) {
            for (int x = 80; x < 720; x++) {
                img.setRGB(x, y, new Color((x * 3) % 255, (y * 5) % 255, (x + y) % 255).getRGB());
            }
        }
        g.dispose();
        ImageIO.write(img, "jpg", file.toFile());

        assertEquals(MediaImageQualityProbe.QualityIssue.FRAMED, MediaImageQualityProbe.inspect(file));
    }

    @Test
    void rejectsScreenshotLetterbox() throws Exception {
        Path file = tempDir.resolve("shot.jpg");
        BufferedImage img = new BufferedImage(800, 600, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(new Color(20, 20, 20));
        g.fillRect(0, 0, 800, 600);
        for (int y = 70; y < 530; y++) {
            for (int x = 0; x < 800; x++) {
                img.setRGB(x, y, new Color((x * 7) % 255, (y * 3) % 255, 90).getRGB());
            }
        }
        g.dispose();
        ImageIO.write(img, "jpg", file.toFile());

        MediaImageQualityProbe.QualityIssue issue = MediaImageQualityProbe.inspect(file);
        assertTrue(
                issue == MediaImageQualityProbe.QualityIssue.SCREENSHOT
                        || issue == MediaImageQualityProbe.QualityIssue.FRAMED,
                "expected screenshot/framed, got " + issue
        );
    }

    @Test
    void sharpDetailedPhotoPassesHeuristics() throws Exception {
        Path file = tempDir.resolve("sharp.jpg");
        BufferedImage img = new BufferedImage(800, 600, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < 600; y++) {
            for (int x = 0; x < 800; x++) {
                // High-frequency checkerboard-like noise → sharp laplacian
                int v = ((x / 3) + (y / 3)) % 2 == 0 ? 40 : 220;
                img.setRGB(x, y, new Color(v, v, v).getRGB());
            }
        }
        ImageIO.write(img, "jpg", file.toFile());

        assertNull(MediaImageQualityProbe.inspect(file));
    }

    @Test
    void blurryFlatImageFailsSharpness() {
        int[][] gray = new int[64][64];
        for (int y = 0; y < 64; y++) {
            for (int x = 0; x < 64; x++) {
                gray[y][x] = 128;
            }
        }
        assertTrue(MediaImageQualityProbe.laplacianVariance(gray) < MediaImageQualityProbe.MIN_SHARPNESS);
    }
}
