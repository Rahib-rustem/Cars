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

    // 2026-11-16: low variance alone made white showroom walls read as screen bars (real Salam Avto
    // photos refused). A screen bar is one solid colour; a wall is shaded and grainy.
    private static final int W = 320;
    private static final int H = 240;
    private static final int BAR = (int) Math.round(Math.min(W, H) * 0.08);

    private static double noise(int x, int y) {
        return (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
    }

    private static int[][] image(java.util.function.IntBinaryOperator edge, boolean sides) {
        int[][] gray = new int[H][W];
        for (int y = 0; y < H; y++) {
            for (int x = 0; x < W; x++) {
                boolean inBar = sides ? x < BAR || x >= W - BAR : y < BAR || y >= H - BAR;
                gray[y][x] = inBar ? edge.applyAsInt(x, y) : ((x >> 2) + (y >> 2)) % 2 == 0 ? 40 : 200;
            }
        }
        return gray;
    }

    @Test
    void solidBarsAtTheSides_areAScreenshot() {
        int[][] gray = image((x, y) -> (int) Math.round(18 + 2 * noise(x, y)), true);
        assertTrue(MediaImageQualityProbe.looksLikeScreenshot(gray, W, H));
    }

    @Test
    void solidBlackBarsTopAndBottom_areAScreenshot() {
        int[][] gray = image((x, y) -> (int) Math.round(2 * Math.abs(noise(x, y))), false);
        assertTrue(MediaImageQualityProbe.looksLikeScreenshot(gray, W, H));
    }

    @Test
    void shadedWhiteWallsAtTheSides_areNotAScreenshot() {
        int[][] gray = image((x, y) -> (int) Math.round(215 + 8 * Math.sin(y / 30.0) + 6 * noise(x, y)), true);
        assertTrue(MediaImageQualityProbe.flatShare(gray, 0, 0, BAR, H) < MediaImageQualityProbe.BAR_FLAT_SHARE);
        assertEquals(false, MediaImageQualityProbe.looksLikeScreenshot(gray, W, H));
    }

    @Test
    void shadedCeilingAndFloor_areNotAScreenshot() {
        int[][] gray = image((x, y) -> (int) Math.round(210 + 10 * Math.cos(x / 40.0) + 5 * noise(x, y)), false);
        assertEquals(false, MediaImageQualityProbe.looksLikeScreenshot(gray, W, H));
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

    // 2026-11-22: screen pixels. A phone screenshot's status bar sat inside the fixed 8 % strip and
    // broke the "flat bar" test, so 40 of 40 real phone screenshots passed. One-colour pixel lines
    // edge to edge catch them; a camera's sensor noise never draws such a line.
    private static final java.util.Random RANDOM = new java.util.Random(7);

    /** Busy, noisy content like a real photo. */
    private static int photoPixel(int x, int y) {
        int v = ((x >> 3) + (y >> 3)) % 2 == 0 ? 70 : 170;
        int n = RANDOM.nextInt(31) - 15;
        int c = Math.max(0, Math.min(255, v + n));
        return (c << 16) | (Math.max(0, Math.min(255, c + 10)) << 8) | Math.max(0, Math.min(255, c - 10));
    }

    /** A 1170×2532 phone screen: one-colour background, a status bar with text, the photo in the middle. */
    private Path phoneScreenshot(String name, int background, int text) throws Exception {
        int w = 1170;
        int h = 2532;
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                img.setRGB(x, y, background);
            }
        }
        Graphics2D g = img.createGraphics();
        g.setColor(new Color(text));
        g.setFont(g.getFont().deriveFont(48f));
        g.drawString("9:41", 70, 90);
        g.drawString("5G  87%", 900, 90);
        g.dispose();
        for (int y = 827; y < 827 + 878; y++) {
            for (int x = 0; x < w; x++) {
                img.setRGB(x, y, photoPixel(x, y));
            }
        }
        Path file = tempDir.resolve(name);
        ImageIO.write(img, name.endsWith(".png") ? "png" : "jpg", file.toFile());
        return file;
    }

    @Test
    void phoneScreenshotOnBlack_withAStatusBar_isAScreenshot() throws Exception {
        assertEquals(MediaImageQualityProbe.QualityIssue.SCREENSHOT,
                MediaImageQualityProbe.inspect(phoneScreenshot("dark.png", 0x000000, 0xFFFFFF)));
    }

    @Test
    void phoneScreenshotOnWhite_sentAsJpeg_isAScreenshot() throws Exception {
        assertEquals(MediaImageQualityProbe.QualityIssue.SCREENSHOT,
                MediaImageQualityProbe.inspect(phoneScreenshot("light.jpg", 0xFFFFFF, 0x000000)));
    }

    @Test
    void photoWithAClippedWhiteSkyOverAQuarterOfIt_isNotAScreenshot() throws Exception {
        // an overexposed sky is one colour edge to edge too — it must stay under the threshold
        int w = 1024;
        int h = 768;
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                img.setRGB(x, y, y < h / 4 ? 0xFFFFFF : photoPixel(x, y));
            }
        }
        Path file = tempDir.resolve("sky.png");
        ImageIO.write(img, "png", file.toFile());
        assertNull(MediaImageQualityProbe.inspect(file));
    }

    @Test
    void uniformLineShare_countsOnlyLinesOfOneColourEdgeToEdge() {
        int w = 100;
        int h = 50;
        int[] flat = new int[w * h];
        assertEquals(2.0, MediaImageQualityProbe.uniformLineShare(flat, w, h), 1e-9);

        int[] grain = new int[w * h];
        for (int i = 0; i < grain.length; i++) {
            int v = 200 + (i * 7919 % 9) - 4; // ±4 around 200, never one colour along a line
            grain[i] = (v << 16) | (v << 8) | v;
        }
        assertEquals(0.0, MediaImageQualityProbe.uniformLineShare(grain, w, h), 1e-9);

        int[] halfBar = new int[w * h];
        for (int i = w * 10; i < grain.length; i++) {
            halfBar[i] = grain[i];
        }
        assertEquals(10.0 / h, MediaImageQualityProbe.uniformLineShare(halfBar, w, h), 1e-9);
    }
}
