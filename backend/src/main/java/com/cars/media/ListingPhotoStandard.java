package com.cars.media;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;

/**
 * The one size and encoding every listing photo is stored in — docs/flows/media/LISTING-PHOTO-STANDARD.md.
 *
 * Measured on the market's leading classifieds site (2026-10-30, 30+ photos): its full-size listing
 * photo fits a 1024×768 box with the aspect kept and nothing cropped (4:3 → 1024×768, 16:9 → 1024×576,
 * portrait → 576×768), baseline JPEG at quality ≈ 87, 4:2:0, no EXIF, 74–211 KB (avg 153). A photo is
 * shrunk only (never enlarged) and encoded once at one fixed quality — no byte target, no quality
 * ladder, so the same photo always comes out the same.
 *
 * Every value here is pinned by ListingPhotoStandardTest; changing one is a product decision
 * recorded in the document above, never a side effect of other work.
 */
public final class ListingPhotoStandard {

    public static final int MAX_WIDTH_PX = 1024;
    public static final int MAX_HEIGHT_PX = 768;
    public static final float JPEG_QUALITY = 0.87f;

    private ListingPhotoStandard() {}

    public record Encoded(byte[] bytes, int width, int height) {}

    /** The stored size of a {@code width}×{@code height} photo: fitted into the box, never enlarged. */
    public static int[] fit(int width, int height) {
        double scale = Math.min(1.0, Math.min((double) MAX_WIDTH_PX / width, (double) MAX_HEIGHT_PX / height));
        if (scale >= 1.0) {
            return new int[] {width, height};
        }
        return new int[] {
                Math.max(1, (int) Math.round(width * scale)),
                Math.max(1, (int) Math.round(height * scale))
        };
    }

    /** The photo fitted into the box (the same object when it already fits). */
    public static BufferedImage resize(BufferedImage source) {
        int[] size = fit(source.getWidth(), source.getHeight());
        if (size[0] == source.getWidth() && size[1] == source.getHeight()) {
            return source;
        }
        BufferedImage resized = new BufferedImage(size[0], size[1], BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = resized.createGraphics();
        try {
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            graphics.drawImage(source, 0, 0, size[0], size[1], null);
        } finally {
            graphics.dispose();
        }
        return resized;
    }

    /** Baseline JPEG at {@link #JPEG_QUALITY}, no metadata carried over (EXIF/GPS are dropped). */
    public static byte[] writeJpeg(BufferedImage image) throws IOException {
        return writeJpeg(image, JPEG_QUALITY);
    }

    /** Same writer at another quality — only for the one documented exception (a rotated dealer cover). */
    static byte[] writeJpeg(BufferedImage image, float quality) throws IOException {
        BufferedImage rgb = image;
        if (image.getType() != BufferedImage.TYPE_INT_RGB) {
            rgb = new BufferedImage(image.getWidth(), image.getHeight(), BufferedImage.TYPE_INT_RGB);
            Graphics2D graphics = rgb.createGraphics();
            try {
                graphics.drawImage(image, 0, 0, null);
            } finally {
                graphics.dispose();
            }
        }
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpg");
        if (!writers.hasNext()) {
            throw new IOException("No JPEG writer available");
        }
        ImageWriter writer = writers.next();
        try {
            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality(quality);
            try (ImageOutputStream ios = ImageIO.createImageOutputStream(out)) {
                writer.setOutput(ios);
                writer.write(null, new IIOImage(rgb, null, null), param);
            }
        } finally {
            writer.dispose();
        }
        return out.toByteArray();
    }
}
