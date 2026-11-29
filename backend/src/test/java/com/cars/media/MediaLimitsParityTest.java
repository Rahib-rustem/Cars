package com.cars.media;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;

/**
 * The upload limits are written three times — server (this package), web/admin
 * (packages/shared/src/media) and the mobile app — because each checks a file before it is sent.
 * The server is the source; this test fails as soon as a web or app copy differs from it, so a
 * change made in one place cannot silently drift (docs/flows/media/FLOW.md §5, MEDIA-RULE-015).
 */
class MediaLimitsParityTest {

    private static final String WEB_LISTING = "packages/shared/src/media/constants.ts";
    private static final String WEB_DEALER = "packages/shared/src/media/validateDealerImageFile.ts";
    private static final String APP_LISTING = "apps/mobile/lib/src/features/listings/domain/listing_media_asset.dart";
    private static final String APP_DEALER = "apps/mobile/lib/src/core/media/dealer_image_file.dart";

    @Test
    void listingPhotoAndVideoLimits_webEqualsServer() throws IOException {
        String web = block(read(WEB_LISTING), "LISTING_MEDIA");
        assertEquals(ListingMediaLimits.MIN_IMAGES, value(web, "minImages", WEB_LISTING));
        assertEquals(ListingMediaLimits.MAX_IMAGES, value(web, "maxImages", WEB_LISTING));
        assertEquals(ListingMediaLimits.MAX_VIDEOS, value(web, "maxVideos", WEB_LISTING));
        assertEquals(ListingMediaLimits.MAX_IMAGE_BYTES, value(web, "maxImageBytes", WEB_LISTING));
        assertEquals(ListingMediaLimits.MAX_VIDEO_BYTES, value(web, "maxVideoBytes", WEB_LISTING));
        assertEquals(ListingMediaLimits.MIN_IMAGE_EDGE_PX, value(web, "minImageEdgePx", WEB_LISTING));
        assertEquals(ListingMediaLimits.MAX_IMAGE_EDGE_PX, value(web, "maxImageEdgePx", WEB_LISTING));
        assertEquals(ListingMediaLimits.MAX_IMAGE_PIXELS, value(web, "maxImagePixels", WEB_LISTING));
        assertEquals(ListingMediaLimits.MIN_VIDEO_SECONDS, value(web, "minVideoSeconds", WEB_LISTING));
        assertEquals(ListingMediaLimits.MAX_VIDEO_SECONDS, value(web, "maxVideoSeconds", WEB_LISTING));
        assertEquals(ListingMediaLimits.MAX_RAW_VIDEO_SECONDS_BEFORE_TRIM,
                value(web, "maxRawVideoSecondsBeforeTrim", WEB_LISTING));
    }

    @Test
    void listingPhotoAndVideoLimits_appEqualsServer() throws IOException {
        String app = read(APP_LISTING);
        assertEquals(ListingMediaLimits.MIN_IMAGES, value(app, "minimumImages", APP_LISTING));
        assertEquals(ListingMediaLimits.MAX_IMAGES, value(app, "maximumImages", APP_LISTING));
        assertEquals(ListingMediaLimits.MAX_VIDEOS, value(app, "maximumVideos", APP_LISTING));
        assertEquals(ListingMediaLimits.MAX_IMAGE_BYTES, value(app, "maximumImageBytes", APP_LISTING));
        assertEquals(ListingMediaLimits.MAX_VIDEO_BYTES, value(app, "maximumVideoBytes", APP_LISTING));
        assertEquals(ListingMediaLimits.MIN_VIDEO_SECONDS, value(app, "minVideoSeconds", APP_LISTING));
        assertEquals(ListingMediaLimits.MAX_VIDEO_SECONDS, value(app, "maxVideoSeconds", APP_LISTING));
        assertEquals(ListingMediaLimits.MAX_RAW_VIDEO_SECONDS_BEFORE_TRIM,
                value(app, "maxRawVideoSecondsBeforeTrim", APP_LISTING));
    }

    @Test
    void coverAndLogoLimits_webEqualsServer() throws IOException {
        String file = read(WEB_DEALER);
        String cover = block(file, "COVER_MEDIA");
        assertEquals(CoverImageValidator.MIN_WIDTH, value(cover, "minWidth", WEB_DEALER));
        assertEquals(CoverImageValidator.MIN_HEIGHT, value(cover, "minHeight", WEB_DEALER));
        assertEquals(ListingMediaLimits.MAX_IMAGE_BYTES, value(cover, "maxBytes", WEB_DEALER));
        assertEquals(ListingMediaLimits.MAX_IMAGE_EDGE_PX, value(cover, "maxEdge", WEB_DEALER));
        assertEquals(CoverImageValidator.MAX_PIXELS, value(cover, "maxPixels", WEB_DEALER));
        assertEquals(DealerImageStandard.COVER_RATIO, value(cover, "ratio", WEB_DEALER), 1e-9);
        assertEquals(DealerImageStandard.COVER_RATIO_TOLERANCE, value(cover, "ratioTolerance", WEB_DEALER), 1e-9);

        String logo = block(file, "LOGO_MEDIA");
        assertEquals(ListingMediaLimits.MIN_LOGO_EDGE_PX, value(logo, "minEdge", WEB_DEALER));
        assertEquals(ListingMediaLimits.MAX_IMAGE_BYTES, value(logo, "maxBytes", WEB_DEALER));
        assertEquals(ListingMediaLimits.MAX_IMAGE_EDGE_PX, value(logo, "maxEdge", WEB_DEALER));
        assertEquals(ListingMediaLimits.MAX_IMAGE_PIXELS, value(logo, "maxPixels", WEB_DEALER));
    }

    @Test
    void coverAndLogoLimits_appEqualsServer() throws IOException {
        String app = read(APP_DEALER);
        assertEquals(ListingMediaLimits.MAX_IMAGE_BYTES, value(app, "maxDealerImageBytes", APP_DEALER));
        assertEquals(ListingMediaLimits.MIN_LOGO_EDGE_PX, value(app, "minLogoEdgePx", APP_DEALER));
        assertEquals(CoverImageValidator.MIN_WIDTH, value(app, "minCoverWidthPx", APP_DEALER));
        assertEquals(CoverImageValidator.MIN_HEIGHT, value(app, "minCoverHeightPx", APP_DEALER));
        assertEquals(ListingMediaLimits.MAX_IMAGE_EDGE_PX, value(app, "maxImageEdgePx", APP_DEALER));
        assertEquals(ListingMediaLimits.MAX_IMAGE_PIXELS, value(app, "maxImagePixels", APP_DEALER));
        assertEquals(DealerImageStandard.COVER_RATIO, value(app, "coverRatio", APP_DEALER), 1e-9);
        assertEquals(DealerImageStandard.COVER_RATIO_TOLERANCE, value(app, "coverRatioTolerance", APP_DEALER), 1e-9);
    }

    @Test
    void theThreeKindsKeepTheirOwnRules() {
        // a cover is short by design, a logo is a small mark — neither is held to the listing photo floor
        assertTrue(CoverImageValidator.MIN_HEIGHT < ListingMediaLimits.MIN_IMAGE_EDGE_PX);
        assertTrue(ListingMediaLimits.MIN_LOGO_EDGE_PX < ListingMediaLimits.MIN_IMAGE_EDGE_PX);
        assertEquals(1024, ListingPhotoStandard.MAX_WIDTH_PX);
        assertEquals(768, ListingPhotoStandard.MAX_HEIGHT_PX);
        assertEquals(352, DealerImageStandard.LOGO_SIZE_PX);
    }

    /** The {@code NAME = { … }} object literal, so a key shared by two objects is read from the right one. */
    private static String block(String source, String name) {
        int start = source.indexOf(name + " = {");
        if (start < 0) fail(name + " not found");
        return source.substring(start, source.indexOf('}', start));
    }

    /** {@code name: 10 * 1024 * 1024,} (TS) or {@code const name = 2020 / 646;} (Dart), evaluated. */
    private static double value(String source, String name, String file) {
        Matcher m = Pattern.compile("\\b" + name + "\\s*[:=]\\s*([0-9_.\\s*/]+?)\\s*[,;\\n]").matcher(source);
        if (!m.find()) fail(name + " not found in " + file);
        Matcher term = Pattern.compile("([*/]?)([0-9.]+)").matcher(m.group(1).replaceAll("[_\\s]", ""));
        double result = 1;
        while (term.find()) {
            double operand = Double.parseDouble(term.group(2));
            result = term.group(1).equals("/") ? result / operand : result * operand;
        }
        return result;
    }

    private static String read(String repoPath) throws IOException {
        Path cwd = Path.of(System.getProperty("user.dir")).toAbsolutePath().normalize();
        Path fromRoot = cwd.resolve(repoPath);
        Path path = Files.isRegularFile(fromRoot) ? fromRoot : cwd.resolve("../" + repoPath).normalize();
        assertTrue(Files.isRegularFile(path), repoPath + " not found from " + cwd);
        return Files.readString(path);
    }
}
