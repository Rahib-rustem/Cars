package com.cars.media;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Set;

/**
 * How a dealer's logo and cover photos are stored — docs/flows/media/LISTING-PHOTO-STANDARD.md §7.
 *
 * Measured on the market's leading classifieds site (2026-10-30, 7 dealers): the logo is served as a
 * fixed 352×352 JPEG (quality ≈ 87); the cover is served as uploaded (≈ 2020×646, ratio ≈ 3.13:1),
 * not re-encoded. So here:
 * - logo → the whole logo fitted into 352×352 on white (never cropped, never enlarged, transparency
 *   flattened onto white), JPEG 87, no metadata;
 * - cover → pixels untouched; only its metadata is removed (EXIF/GPS/XMP/IPTC/text chunks), losslessly.
 *   A JPEG carrying an EXIF rotation is the one exception: it is turned upright and re-encoded, since
 *   dropping the tag would otherwise show it sideways. Its ratio must be the source's 2020:646 ± 5 %.
 */
public final class DealerImageStandard {

    public static final int LOGO_SIZE_PX = 352;
    public static final double COVER_RATIO = 2020.0 / 646.0;
    public static final double COVER_RATIO_TOLERANCE = 0.05;
    /** Only for the rare rotated JPEG cover that has to be re-encoded — visually lossless. */
    static final float ROTATED_COVER_JPEG_QUALITY = 0.92f;

    private DealerImageStandard() {}

    public record Encoded(byte[] bytes, String contentType, int width, int height) {}

    /** Whether a cover of this (upright) size has the standard ratio. */
    public static boolean coverRatioOk(int width, int height) {
        double ratio = (double) width / height;
        return Math.abs(ratio - COVER_RATIO) <= COVER_RATIO * COVER_RATIO_TOLERANCE;
    }

    /** The logo, upright, fitted into 352×352 on white, JPEG 87. */
    public static Encoded encodeLogo(byte[] original) throws IOException {
        BufferedImage source = ImageIO.read(new ByteArrayInputStream(original));
        if (source == null) {
            throw new IOException("Logo cannot be decoded");
        }
        source = ExifOrientation.apply(source, ExifOrientation.read(original));
        double scale = Math.min(1.0, Math.min(
                (double) LOGO_SIZE_PX / source.getWidth(), (double) LOGO_SIZE_PX / source.getHeight()));
        int w = Math.max(1, (int) Math.round(source.getWidth() * scale));
        int h = Math.max(1, (int) Math.round(source.getHeight() * scale));
        BufferedImage canvas = new BufferedImage(LOGO_SIZE_PX, LOGO_SIZE_PX, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = canvas.createGraphics();
        try {
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, LOGO_SIZE_PX, LOGO_SIZE_PX);
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.drawImage(source, (LOGO_SIZE_PX - w) / 2, (LOGO_SIZE_PX - h) / 2, w, h, null);
        } finally {
            g.dispose();
        }
        return new Encoded(ListingPhotoStandard.writeJpeg(canvas), "image/jpeg", LOGO_SIZE_PX, LOGO_SIZE_PX);
    }

    /**
     * The cover with its metadata removed and its pixels as uploaded. {@code width}/{@code height}
     * are the upright size.
     */
    public static Encoded cleanCover(byte[] original, String contentType, int width, int height) throws IOException {
        return switch (contentType) {
            case "image/jpeg" -> {
                int orientation = ExifOrientation.read(original);
                if (orientation > 1 && orientation <= 8) {
                    BufferedImage source = ImageIO.read(new ByteArrayInputStream(original));
                    if (source == null) {
                        throw new IOException("Cover cannot be decoded");
                    }
                    BufferedImage upright = ExifOrientation.apply(source, orientation);
                    yield new Encoded(ListingPhotoStandard.writeJpeg(upright, ROTATED_COVER_JPEG_QUALITY),
                            contentType, upright.getWidth(), upright.getHeight());
                }
                yield new Encoded(stripJpegMetadata(original), contentType, width, height);
            }
            case "image/png" -> new Encoded(stripPngMetadata(original), contentType, width, height);
            case "image/webp" -> new Encoded(stripWebpMetadata(original), contentType, width, height);
            default -> throw new IOException("Unsupported cover type " + contentType);
        };
    }

    /** APP1 (EXIF/XMP), APP13 (IPTC/Photoshop) and comments go; APP0, ICC (APP2) and Adobe (APP14) stay. */
    static byte[] stripJpegMetadata(byte[] d) throws IOException {
        if (d.length < 4 || (d[0] & 0xFF) != 0xFF || (d[1] & 0xFF) != 0xD8) {
            throw new IOException("Not a JPEG");
        }
        ByteArrayOutputStream out = new ByteArrayOutputStream(d.length);
        out.write(d, 0, 2);
        int i = 2;
        while (i + 4 <= d.length) {
            if ((d[i] & 0xFF) != 0xFF) {
                throw new IOException("Malformed JPEG marker at " + i);
            }
            int marker = d[i + 1] & 0xFF;
            if (marker == 0xDA) { // start of scan: the rest is image data
                out.write(d, i, d.length - i);
                return out.toByteArray();
            }
            int length = ((d[i + 2] & 0xFF) << 8) | (d[i + 3] & 0xFF);
            if (length < 2 || i + 2 + length > d.length) {
                throw new IOException("Truncated JPEG segment at " + i);
            }
            boolean drop = marker == 0xE1 || marker == 0xED || marker == 0xFE;
            if (!drop) {
                out.write(d, i, 2 + length);
            }
            i += 2 + length;
        }
        throw new IOException("JPEG without image data");
    }

    private static final Set<String> PNG_METADATA_CHUNKS = Set.of("eXIf", "tEXt", "zTXt", "iTXt", "tIME");

    /** Text, EXIF and time chunks go; every image chunk stays byte for byte. */
    static byte[] stripPngMetadata(byte[] d) throws IOException {
        if (d.length < 8 || (d[0] & 0xFF) != 0x89 || d[1] != 'P' || d[2] != 'N' || d[3] != 'G') {
            throw new IOException("Not a PNG");
        }
        ByteArrayOutputStream out = new ByteArrayOutputStream(d.length);
        out.write(d, 0, 8);
        int i = 8;
        while (i + 12 <= d.length) {
            long length = ((long) (d[i] & 0xFF) << 24) | ((d[i + 1] & 0xFF) << 16) | ((d[i + 2] & 0xFF) << 8) | (d[i + 3] & 0xFF);
            if (length > d.length - i - 12) {
                throw new IOException("Truncated PNG chunk at " + i);
            }
            String type = new String(d, i + 4, 4, StandardCharsets.US_ASCII);
            int total = (int) length + 12;
            if (!PNG_METADATA_CHUNKS.contains(type)) {
                out.write(d, i, total);
            }
            i += total;
            if ("IEND".equals(type)) {
                return out.toByteArray();
            }
        }
        throw new IOException("PNG without IEND");
    }

    /** EXIF and XMP chunks go (and their VP8X flags are cleared); image chunks stay byte for byte. */
    static byte[] stripWebpMetadata(byte[] d) throws IOException {
        if (d.length < 12 || !"RIFF".equals(new String(d, 0, 4, StandardCharsets.US_ASCII))
                || !"WEBP".equals(new String(d, 8, 4, StandardCharsets.US_ASCII))) {
            throw new IOException("Not a WebP");
        }
        ByteArrayOutputStream body = new ByteArrayOutputStream(d.length);
        int i = 12;
        while (i + 8 <= d.length) {
            String type = new String(d, i, 4, StandardCharsets.US_ASCII);
            long size = (d[i + 4] & 0xFFL) | ((d[i + 5] & 0xFFL) << 8) | ((d[i + 6] & 0xFFL) << 16) | ((d[i + 7] & 0xFFL) << 24);
            long padded = size + (size & 1);
            if (padded > d.length - i - 8) {
                throw new IOException("Truncated WebP chunk at " + i);
            }
            int total = (int) (8 + padded);
            if ("VP8X".equals(type)) {
                byte[] chunk = java.util.Arrays.copyOfRange(d, i, i + total);
                chunk[8] = (byte) (chunk[8] & ~0x0C); // EXIF (0x08) and XMP (0x04) flags
                body.write(chunk);
            } else if (!"EXIF".equals(type) && !"XMP ".equals(type)) {
                body.write(d, i, total);
            }
            i += total;
        }
        byte[] chunks = body.toByteArray();
        ByteArrayOutputStream out = new ByteArrayOutputStream(chunks.length + 12);
        int riffSize = chunks.length + 4;
        out.write(d, 0, 4);
        out.write(new byte[] {(byte) riffSize, (byte) (riffSize >> 8), (byte) (riffSize >> 16), (byte) (riffSize >> 24)});
        out.write(d, 8, 4);
        out.write(chunks);
        return out.toByteArray();
    }
}
