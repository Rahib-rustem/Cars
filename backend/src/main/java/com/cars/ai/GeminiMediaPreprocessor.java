package com.cars.ai;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Graphics2D;
import java.awt.Color;
import java.awt.Font;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.Iterator;
import java.util.List;

/** Creates a small, predictable JPEG specifically for multimodal moderation. */
final class GeminiMediaPreprocessor {

    static final int MAX_LONG_EDGE_PX = 1_280;
    static final int MAX_OUTPUT_BYTES = 1_300_000;
    private static final int CONTACT_COLUMNS = 5;
    private static final int CONTACT_TILE_WIDTH = 240;
    private static final int CONTACT_TILE_HEIGHT = 180;

    private GeminiMediaPreprocessor() {
    }

    static PreparedImage prepareImage(byte[] source) {
        try {
            BufferedImage decoded = ImageIO.read(new ByteArrayInputStream(source));
            if (decoded == null || decoded.getWidth() <= 0 || decoded.getHeight() <= 0) {
                return null;
            }

            BufferedImage image = resize(decoded, MAX_LONG_EDGE_PX);
            for (float quality : new float[]{0.82f, 0.70f, 0.58f}) {
                byte[] encoded = encodeJpeg(image, quality);
                if (encoded.length <= MAX_OUTPUT_BYTES) {
                    return new PreparedImage(encoded, "image/jpeg");
                }
            }

            // Very noisy photos can remain large even after lowering JPEG quality. Reduce
            // dimensions once more rather than silently dropping a valid listing photo.
            image = resize(image, 960);
            byte[] encoded = encodeJpeg(image, 0.58f);
            return encoded.length <= MAX_OUTPUT_BYTES
                    ? new PreparedImage(encoded, "image/jpeg")
                    : null;
        } catch (Exception ignored) {
            return null;
        }
    }

    /**
     * Packs every listing photo into one bounded image. Gemini can therefore inspect photo
     * 9 (or 25) without receiving 25 full-resolution multimodal attachments.
     */
    static PreparedImage prepareContactSheet(List<PreparedImage> images) {
        if (images == null || images.isEmpty()) {
            return null;
        }
        try {
            int rows = (images.size() + CONTACT_COLUMNS - 1) / CONTACT_COLUMNS;
            BufferedImage sheet = new BufferedImage(
                    CONTACT_COLUMNS * CONTACT_TILE_WIDTH,
                    rows * CONTACT_TILE_HEIGHT,
                    BufferedImage.TYPE_INT_RGB
            );
            Graphics2D graphics = sheet.createGraphics();
            try {
                graphics.setColor(new Color(24, 24, 24));
                graphics.fillRect(0, 0, sheet.getWidth(), sheet.getHeight());
                graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION,
                        RenderingHints.VALUE_INTERPOLATION_BILINEAR);
                graphics.setFont(new Font(Font.SANS_SERIF, Font.BOLD, 18));

                for (int index = 0; index < images.size(); index++) {
                    BufferedImage source = ImageIO.read(
                            new ByteArrayInputStream(images.get(index).bytes()));
                    if (source == null) {
                        return null;
                    }
                    int x = (index % CONTACT_COLUMNS) * CONTACT_TILE_WIDTH;
                    int y = (index / CONTACT_COLUMNS) * CONTACT_TILE_HEIGHT;
                    int labelHeight = 26;
                    double scale = Math.min(
                            (double) CONTACT_TILE_WIDTH / source.getWidth(),
                            (double) (CONTACT_TILE_HEIGHT - labelHeight) / source.getHeight());
                    int width = Math.max(1, (int) Math.round(source.getWidth() * scale));
                    int height = Math.max(1, (int) Math.round(source.getHeight() * scale));
                    int imageX = x + (CONTACT_TILE_WIDTH - width) / 2;
                    int imageY = y + labelHeight + (CONTACT_TILE_HEIGHT - labelHeight - height) / 2;
                    graphics.drawImage(source, imageX, imageY, width, height, null);
                    graphics.setColor(Color.WHITE);
                    graphics.drawString("#" + (index + 1), x + 8, y + 20);
                }
            } finally {
                graphics.dispose();
            }

            for (float quality : new float[]{0.76f, 0.64f, 0.52f}) {
                byte[] encoded = encodeJpeg(sheet, quality);
                if (encoded.length <= MAX_OUTPUT_BYTES) {
                    return new PreparedImage(encoded, "image/jpeg");
                }
            }
            return null;
        } catch (Exception ignored) {
            return null;
        }
    }

    private static BufferedImage resize(BufferedImage source, int maxLongEdge) {
        int width = source.getWidth();
        int height = source.getHeight();
        double scale = Math.min(1.0, (double) maxLongEdge / Math.max(width, height));
        int targetWidth = Math.max(1, (int) Math.round(width * scale));
        int targetHeight = Math.max(1, (int) Math.round(height * scale));

        BufferedImage target = new BufferedImage(targetWidth, targetHeight, BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = target.createGraphics();
        try {
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            graphics.drawImage(source, 0, 0, targetWidth, targetHeight, null);
        } finally {
            graphics.dispose();
        }
        return target;
    }

    private static byte[] encodeJpeg(BufferedImage image, float quality) throws Exception {
        Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpeg");
        if (!writers.hasNext()) {
            throw new IllegalStateException("JPEG writer is unavailable");
        }
        ImageWriter writer = writers.next();
        try (ByteArrayOutputStream output = new ByteArrayOutputStream();
             ImageOutputStream imageOutput = ImageIO.createImageOutputStream(output)) {
            ImageWriteParam params = writer.getDefaultWriteParam();
            params.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            params.setCompressionQuality(quality);
            writer.setOutput(imageOutput);
            writer.write(null, new IIOImage(image, null, null), params);
            imageOutput.flush();
            return output.toByteArray();
        } finally {
            writer.dispose();
        }
    }

    record PreparedImage(byte[] bytes, String mimeType) {
    }
}
