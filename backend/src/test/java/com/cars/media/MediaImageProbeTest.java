package com.cars.media;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class MediaImageProbeTest {

    @TempDir
    Path tempDir;

    @Test
    void readsJpegDimensions() throws Exception {
        Path jpeg = tempDir.resolve("car.jpg");
        BufferedImage image = new BufferedImage(800, 600, BufferedImage.TYPE_INT_RGB);
        ImageIO.write(image, "jpg", jpeg.toFile());

        MediaImageProbe.Dimensions dim = MediaImageProbe.readDimensions(jpeg, "image/jpeg");
        assertEquals(800, dim.width());
        assertEquals(600, dim.height());
    }

    @Test
    void readsPngDimensions() throws Exception {
        Path png = tempDir.resolve("car.png");
        BufferedImage image = new BufferedImage(1024, 768, BufferedImage.TYPE_INT_ARGB);
        ImageIO.write(image, "png", png.toFile());

        MediaImageProbe.Dimensions dim = MediaImageProbe.readDimensions(png, "image/png");
        assertEquals(1024, dim.width());
        assertEquals(768, dim.height());
    }

    @Test
    void readsWebpVp8xDimensions() throws Exception {
        // RIFF + WEBP + VP8X chunk with canvas 1280x720
        byte[] bytes = new byte[30];
        bytes[0] = 'R'; bytes[1] = 'I'; bytes[2] = 'F'; bytes[3] = 'F';
        bytes[8] = 'W'; bytes[9] = 'E'; bytes[10] = 'B'; bytes[11] = 'P';
        bytes[12] = 'V'; bytes[13] = 'P'; bytes[14] = '8'; bytes[15] = 'X';
        bytes[16] = 10; // chunk size
        int wMinus1 = 1279;
        int hMinus1 = 719;
        bytes[20] = 0; // flags
        bytes[24] = (byte) (wMinus1 & 0xFF);
        bytes[25] = (byte) ((wMinus1 >> 8) & 0xFF);
        bytes[26] = (byte) ((wMinus1 >> 16) & 0xFF);
        bytes[27] = (byte) (hMinus1 & 0xFF);
        bytes[28] = (byte) ((hMinus1 >> 8) & 0xFF);
        bytes[29] = (byte) ((hMinus1 >> 16) & 0xFF);

        MediaImageProbe.Dimensions dim = MediaImageProbe.readWebpDimensions(bytes);
        assertEquals(1280, dim.width());
        assertEquals(720, dim.height());
    }

    @Test
    void rejectsInvalidWebp() {
        assertThrows(Exception.class, () -> MediaImageProbe.readWebpDimensions(new byte[] {1, 2, 3}));
    }
}
