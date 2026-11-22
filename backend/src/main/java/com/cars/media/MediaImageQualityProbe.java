package com.cars.media;

import javax.imageio.ImageIO;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Path;

/**
 * Heuristic quality gates for listing photos (no ML):
 * blur, heavy decorative frames, screenshot-like letterboxing/UI chrome.
 */
public final class MediaImageQualityProbe {

    /** Laplacian variance below this → too blurry for a marketplace listing. */
    static final double MIN_SHARPNESS = 55.0;
    /** A screenshot bar is one solid colour: at least this share of its pixels within ±4 of the median. */
    static final double BAR_FLAT_SHARE = 0.85;
    /** Border strip as fraction of the short edge. */
    private static final double BORDER_FRAC = 0.045;
    private static final int ANALYSIS_MAX_EDGE = 320;
    /**
     * Screen pixels (2026-11-22). A camera adds sensor noise to every pixel; a screen draws bars and
     * backgrounds as exactly one colour. Pixel rows + columns that are one colour edge to edge, as
     * shares of height and width, summed: real screenshots with bars ≥ 0.36, real photos ≤ 0.25
     * (≤ 0.28 darkened to night exposure). Measured on 798 real listing photos and 168 real
     * screenshots — docs/flows/media/FLOW.md «Screenshot check». Same rule in imageQuality.ts.
     */
    static final double SCREEN_LINE_SHARE = 0.33;
    /** Screen-pixel analysis samples (never smooths) the image down to this long edge. */
    private static final int SCREEN_ANALYSIS_MAX_EDGE = 2048;

    public enum QualityIssue {
        BLURRY,
        FRAMED,
        SCREENSHOT
    }

    private MediaImageQualityProbe() {
    }

    public static QualityIssue inspect(Path path) throws IOException {
        BufferedImage src = ImageIO.read(path.toFile());
        if (src == null) {
            throw new IOException("Unreadable image");
        }
        BufferedImage rgb = toRgb(src);
        BufferedImage small = downscale(rgb, ANALYSIS_MAX_EDGE);
        int[][] gray = toGray(small);

        if (laplacianVariance(gray) < MIN_SHARPNESS) {
            return QualityIssue.BLURRY;
        }
        if (hasHeavyFrame(gray)) {
            return QualityIssue.FRAMED;
        }
        if (looksLikeScreenshot(gray, small.getWidth(), small.getHeight()) || hasScreenPixels(rgb)) {
            return QualityIssue.SCREENSHOT;
        }
        return null;
    }

    private static BufferedImage toRgb(BufferedImage src) {
        if (src.getType() == BufferedImage.TYPE_INT_RGB) {
            return src;
        }
        BufferedImage rgb = new BufferedImage(src.getWidth(), src.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = rgb.createGraphics();
        g.drawImage(src, 0, 0, null);
        g.dispose();
        return rgb;
    }

    private static BufferedImage downscale(BufferedImage src, int maxEdge) {
        int w = src.getWidth();
        int h = src.getHeight();
        int longEdge = Math.max(w, h);
        if (longEdge <= maxEdge) {
            return src;
        }
        double scale = (double) maxEdge / longEdge;
        int nw = Math.max(8, (int) Math.round(w * scale));
        int nh = Math.max(8, (int) Math.round(h * scale));
        BufferedImage out = new BufferedImage(nw, nh, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(src, 0, 0, nw, nh, null);
        g.dispose();
        return out;
    }

    private static int[][] toGray(BufferedImage img) {
        int w = img.getWidth();
        int h = img.getHeight();
        int[][] gray = new int[h][w];
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int rgb = img.getRGB(x, y);
                int r = (rgb >> 16) & 0xFF;
                int g = (rgb >> 8) & 0xFF;
                int b = rgb & 0xFF;
                gray[y][x] = (r * 30 + g * 59 + b * 11) / 100;
            }
        }
        return gray;
    }

    /** Variance of a simple Laplacian kernel — higher = sharper. */
    static double laplacianVariance(int[][] gray) {
        int h = gray.length;
        int w = gray[0].length;
        if (h < 3 || w < 3) {
            return 0;
        }
        double sum = 0;
        double sumSq = 0;
        int n = 0;
        for (int y = 1; y < h - 1; y++) {
            for (int x = 1; x < w - 1; x++) {
                int lap = gray[y - 1][x] + gray[y + 1][x] + gray[y][x - 1] + gray[y][x + 1]
                        - 4 * gray[y][x];
                sum += lap;
                sumSq += (double) lap * lap;
                n++;
            }
        }
        if (n == 0) {
            return 0;
        }
        double mean = sum / n;
        return (sumSq / n) - (mean * mean);
    }

    /**
     * Heavy frame: all four borders are very uniform and clearly darker/lighter than the center.
     */
    static boolean hasHeavyFrame(int[][] gray) {
        int h = gray.length;
        int w = gray[0].length;
        int border = Math.max(2, (int) Math.round(Math.min(w, h) * BORDER_FRAC));
        if (border * 2 >= Math.min(w, h)) {
            return false;
        }

        RegionStats top = stats(gray, 0, 0, w, border);
        RegionStats bottom = stats(gray, 0, h - border, w, border);
        RegionStats left = stats(gray, 0, 0, border, h);
        RegionStats right = stats(gray, w - border, 0, border, h);
        RegionStats center = stats(gray, border, border, w - 2 * border, h - 2 * border);

        boolean bordersFlat = top.variance < 180 && bottom.variance < 180
                && left.variance < 180 && right.variance < 180;
        if (!bordersFlat) {
            return false;
        }

        double borderMean = (top.mean + bottom.mean + left.mean + right.mean) / 4.0;
        double contrast = Math.abs(borderMean - center.mean);
        // Frame must stand out from the photo content.
        return contrast >= 45 && center.variance > 200;
    }

    /**
     * Screenshot-like: thick uniform letterbox bars top+bottom (or left+right)
     * with a flatter chrome strip and busier content band.
     */
    static boolean looksLikeScreenshot(int[][] gray, int w, int h) {
        int bar = Math.max(3, (int) Math.round(Math.min(w, h) * 0.08));
        if (bar * 2 >= Math.min(w, h)) {
            return false;
        }

        RegionStats top = stats(gray, 0, 0, w, bar);
        RegionStats bottom = stats(gray, 0, h - bar, w, bar);
        RegionStats mid = stats(gray, 0, bar, w, h - 2 * bar);

        boolean letterbox = top.variance < 120 && bottom.variance < 120
                && Math.abs(top.mean - bottom.mean) < 25
                && Math.abs(((top.mean + bottom.mean) / 2.0) - mid.mean) >= 40
                && mid.variance > 250
                && flatShare(gray, 0, 0, w, bar) >= BAR_FLAT_SHARE
                && flatShare(gray, 0, h - bar, w, bar) >= BAR_FLAT_SHARE;

        RegionStats left = stats(gray, 0, 0, bar, h);
        RegionStats right = stats(gray, w - bar, 0, bar, h);
        RegionStats midV = stats(gray, bar, 0, w - 2 * bar, h);
        boolean pillarbox = left.variance < 120 && right.variance < 120
                && Math.abs(left.mean - right.mean) < 25
                && Math.abs(((left.mean + right.mean) / 2.0) - midV.mean) >= 40
                && midV.variance > 250
                // before 2026-11-16 low variance alone counted: white showroom walls at both sides
                // of a car read as pillarbox bars and real salon photos were refused as screenshots
                && flatShare(gray, 0, 0, bar, h) >= BAR_FLAT_SHARE
                && flatShare(gray, w - bar, 0, bar, h) >= BAR_FLAT_SHARE;

        return letterbox || pillarbox;
    }

    /**
     * Share of a region's pixels within ±4 of its median. A screen's bar is one solid colour (≥ 0.89
     * measured, even with a watermark or status-bar text in it); a white showroom wall, ceiling or
     * floor is shaded and stays well below (0.43–0.67 on real salon photos).
     */
    static double flatShare(int[][] gray, int x0, int y0, int rw, int rh) {
        int h = gray.length;
        int w = gray[0].length;
        int x1 = Math.min(w, Math.max(0, x0));
        int y1 = Math.min(h, Math.max(0, y0));
        int x2 = Math.min(w, x1 + Math.max(0, rw));
        int y2 = Math.min(h, y1 + Math.max(0, rh));
        int n = (x2 - x1) * (y2 - y1);
        if (n <= 0) {
            return 0;
        }
        int[] values = new int[n];
        int i = 0;
        for (int y = y1; y < y2; y++) {
            for (int x = x1; x < x2; x++) {
                values[i++] = gray[y][x];
            }
        }
        java.util.Arrays.sort(values);
        int median = values[n >> 1];
        int flat = 0;
        for (int v : values) {
            if (Math.abs(v - median) <= 4) {
                flat++;
            }
        }
        return (double) flat / n;
    }

    /**
     * Screen pixels: enough one-colour lines edge to edge. Before 2026-11-22 only bars in a fixed
     * 8 % strip counted, so a phone's status bar inside that strip let the screenshot through — 67
     * of 84 real screenshots passed. A page with no bars (a screenshot of a web page) still passes:
     * its white surfaces are pixel-for-pixel what an overexposed or white-studio photo has.
     */
    static boolean hasScreenPixels(BufferedImage rgb) {
        int w = sampledEdge(rgb.getWidth(), rgb);
        int h = sampledEdge(rgb.getHeight(), rgb);
        int[] px = samplePixels(rgb, w, h);
        return uniformLineShare(px, w, h) >= SCREEN_LINE_SHARE;
    }

    private static int sampledEdge(int edge, BufferedImage img) {
        int longEdge = Math.max(img.getWidth(), img.getHeight());
        return longEdge <= SCREEN_ANALYSIS_MAX_EDGE ? edge : Math.max(8, (int) ((long) edge * SCREEN_ANALYSIS_MAX_EDGE / longEdge));
    }

    /** Nearest-neighbour sample: every kept pixel is a real pixel, so sensor noise survives. */
    private static int[] samplePixels(BufferedImage img, int w, int h) {
        int[] px = new int[w * h];
        int[] row = new int[img.getWidth()];
        for (int y = 0; y < h; y++) {
            int sy = (int) ((long) y * img.getHeight() / h);
            img.getRGB(0, sy, img.getWidth(), 1, row, 0, img.getWidth());
            for (int x = 0; x < w; x++) {
                px[y * w + x] = row[(int) ((long) x * img.getWidth() / w)];
            }
        }
        return px;
    }

    /** Rows/height + columns/width whose every pixel is within a range of 6 on each channel. */
    static double uniformLineShare(int[] px, int w, int h) {
        int rows = 0;
        for (int y = 0; y < h; y++) {
            if (uniform(px, y * w, 1, w)) {
                rows++;
            }
        }
        int cols = 0;
        for (int x = 0; x < w; x++) {
            if (uniform(px, x, w, h)) {
                cols++;
            }
        }
        return (double) rows / h + (double) cols / w;
    }

    private static boolean uniform(int[] px, int start, int step, int n) {
        int rl = 255, rh = 0, gl = 255, gh = 0, bl = 255, bh = 0;
        for (int i = 0; i < n; i++) {
            int p = px[start + i * step];
            int r = (p >> 16) & 0xFF;
            int g = (p >> 8) & 0xFF;
            int b = p & 0xFF;
            rl = Math.min(rl, r); rh = Math.max(rh, r);
            gl = Math.min(gl, g); gh = Math.max(gh, g);
            bl = Math.min(bl, b); bh = Math.max(bh, b);
            if (rh - rl > 6 || gh - gl > 6 || bh - bl > 6) {
                return false;
            }
        }
        return true;
    }

    private static RegionStats stats(int[][] gray, int x0, int y0, int rw, int rh) {
        int h = gray.length;
        int w = gray[0].length;
        int x1 = Math.min(w, Math.max(0, x0));
        int y1 = Math.min(h, Math.max(0, y0));
        int x2 = Math.min(w, x1 + Math.max(0, rw));
        int y2 = Math.min(h, y1 + Math.max(0, rh));
        double sum = 0;
        double sumSq = 0;
        int n = 0;
        for (int y = y1; y < y2; y++) {
            for (int x = x1; x < x2; x++) {
                int v = gray[y][x];
                sum += v;
                sumSq += (double) v * v;
                n++;
            }
        }
        if (n == 0) {
            return new RegionStats(0, 0);
        }
        double mean = sum / n;
        double variance = (sumSq / n) - (mean * mean);
        return new RegionStats(mean, variance);
    }

    private record RegionStats(double mean, double variance) {
    }
}
