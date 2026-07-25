package com.cars.media;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Iterator;

/** Reads image pixel dimensions without trusting client metadata. */
public final class MediaImageProbe {

    public record Dimensions(int width, int height) {
    }

    private MediaImageProbe() {
    }

    public static Dimensions readDimensions(Path path, String contentType) throws IOException {
        if ("image/webp".equals(contentType)) {
            return readWebpDimensions(Files.readAllBytes(path));
        }
        try (InputStream in = Files.newInputStream(path)) {
            return readWithImageIo(in);
        }
    }

    public static Dimensions readDimensions(byte[] bytes, String contentType) throws IOException {
        if ("image/webp".equals(contentType)) {
            return readWebpDimensions(bytes);
        }
        return readWithImageIo(new ByteArrayInputStream(bytes));
    }

    private static Dimensions readWithImageIo(InputStream in) throws IOException {
        ImageIO.setUseCache(false);
        try (ImageInputStream iis = ImageIO.createImageInputStream(in)) {
            if (iis == null) {
                throw new IOException("No image stream");
            }
            Iterator<ImageReader> readers = ImageIO.getImageReaders(iis);
            if (!readers.hasNext()) {
                throw new IOException("No image reader");
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(iis, true, true);
                return new Dimensions(reader.getWidth(0), reader.getHeight(0));
            } finally {
                reader.dispose();
            }
        }
    }

    /**
     * WebP is not always available via ImageIO — parse RIFF chunk headers.
     */
    static Dimensions readWebpDimensions(byte[] bytes) throws IOException {
        if (bytes.length < 30
                || bytes[0] != 'R' || bytes[1] != 'I' || bytes[2] != 'F' || bytes[3] != 'F'
                || bytes[8] != 'W' || bytes[9] != 'E' || bytes[10] != 'B' || bytes[11] != 'P') {
            throw new IOException("Not a WebP image");
        }

        int offset = 12;
        while (offset + 8 <= bytes.length) {
            String chunk = new String(bytes, offset, 4, java.nio.charset.StandardCharsets.US_ASCII);
            int chunkSize = ByteBuffer.wrap(bytes, offset + 4, 4).order(ByteOrder.LITTLE_ENDIAN).getInt();
            if (chunkSize < 0) {
                throw new IOException("Invalid WebP chunk");
            }
            int dataStart = offset + 8;
            int dataEnd = dataStart + chunkSize;
            if (dataEnd > bytes.length) {
                throw new IOException("Truncated WebP chunk");
            }

            if ("VP8X".equals(chunk) && chunkSize >= 10) {
                int w = 1 + ((bytes[dataStart + 4] & 0xFF)
                        | ((bytes[dataStart + 5] & 0xFF) << 8)
                        | ((bytes[dataStart + 6] & 0xFF) << 16));
                int h = 1 + ((bytes[dataStart + 7] & 0xFF)
                        | ((bytes[dataStart + 8] & 0xFF) << 8)
                        | ((bytes[dataStart + 9] & 0xFF) << 16));
                return new Dimensions(w, h);
            }
            if ("VP8 ".equals(chunk) && chunkSize >= 10) {
                // Lossy bitstream: sync code 0x9d 0x01 0x2a at data+3
                if ((bytes[dataStart + 3] & 0xFF) == 0x9d
                        && (bytes[dataStart + 4] & 0xFF) == 0x01
                        && (bytes[dataStart + 5] & 0xFF) == 0x2a) {
                    int rawW = (bytes[dataStart + 6] & 0xFF) | ((bytes[dataStart + 7] & 0xFF) << 8);
                    int rawH = (bytes[dataStart + 8] & 0xFF) | ((bytes[dataStart + 9] & 0xFF) << 8);
                    return new Dimensions(rawW & 0x3FFF, rawH & 0x3FFF);
                }
            }
            if ("VP8L".equals(chunk) && chunkSize >= 5) {
                // Signature 0x2f then 14-bit width-1 / height-1
                if ((bytes[dataStart] & 0xFF) == 0x2f) {
                    int b0 = bytes[dataStart + 1] & 0xFF;
                    int b1 = bytes[dataStart + 2] & 0xFF;
                    int b2 = bytes[dataStart + 3] & 0xFF;
                    int b3 = bytes[dataStart + 4] & 0xFF;
                    int w = 1 + (((b1 & 0x3F) << 8) | b0);
                    int h = 1 + (((b3 & 0x0F) << 10) | (b2 << 2) | ((b1 & 0xC0) >> 6));
                    return new Dimensions(w, h);
                }
            }

            offset = dataEnd + (chunkSize & 1); // pad to even
        }
        throw new IOException("WebP dimensions not found");
    }
}
