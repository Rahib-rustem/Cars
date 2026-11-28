package com.cars.media;

import com.cars.common.ApiErrors;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.io.ByteArrayInputStream;
import java.util.Set;

/** Validates untrusted cover bytes before storage/publication; never trusts filename or HTTP MIME. */
public final class CoverImageValidator {
    public static final int MIN_WIDTH = 1010;
    public static final int MIN_HEIGHT = 323;
    public static final long MAX_PIXELS = ListingMediaLimits.MAX_IMAGE_PIXELS;
    private CoverImageValidator() {}

    public static MediaImageProbe.Dimensions validate(byte[] bytes) {
        if (bytes == null || bytes.length == 0) throw ApiErrors.badRequest(ErrorCode.MEDIA_DECODE_FAILED);
        if (bytes.length > ListingMediaLimits.MAX_IMAGE_BYTES) throw ApiErrors.badRequest(ErrorCode.MEDIA_IMAGE_TOO_LARGE);
        String type = MediaMagicBytes.sniffImageContentType(bytes);
        if (!Set.of("image/jpeg", "image/png", "image/webp").contains(type))
            throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw ApiErrors.badRequest(ErrorCode.MEDIA_DECODE_FAILED);
            ImageReader reader = readers.next();
            try {
                reader.setInput(input, false, true);
                int width = reader.getWidth(0), height = reader.getHeight(0);
                // an EXIF rotation of 90/270 swaps the displayed sides — judge the cover as it is shown
                int orientation = ExifOrientation.read(bytes);
                if (orientation >= 5 && orientation <= 8) {
                    int swap = width; width = height; height = swap;
                }
                if (width < MIN_WIDTH || height < MIN_HEIGHT
                        || width > ListingMediaLimits.MAX_IMAGE_EDGE_PX || height > ListingMediaLimits.MAX_IMAGE_EDGE_PX
                        || (long) width * height > MAX_PIXELS)
                    throw ApiErrors.badRequest(ErrorCode.MEDIA_COVER_DIMENSIONS);
                if (!DealerImageStandard.coverRatioOk(width, height))
                    throw ApiErrors.badRequest(ErrorCode.MEDIA_COVER_RATIO);
                // Decoder warnings include truncated JPEG streams that ImageIO otherwise tolerates.
                boolean[] warning = {false};
                reader.addIIOReadWarningListener((source, message) -> warning[0] = true);
                var image = reader.read(0);
                if (image == null || warning[0]) throw ApiErrors.badRequest(ErrorCode.MEDIA_DECODE_FAILED);
                image.flush();
                return new MediaImageProbe.Dimensions(width, height);
            } finally { reader.dispose(); }
        } catch (ApiException e) { throw e; }
        catch (Exception e) { throw ApiErrors.badRequest(ErrorCode.MEDIA_DECODE_FAILED); }
    }
}
