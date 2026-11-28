package com.cars.media;

/**
 * Listing media rules — keep in sync with {@code LISTING_MEDIA} in packages/shared.
 */
public final class ListingMediaLimits {

    public static final int MIN_IMAGES = 3;
    /** A by-order (Sifarişlə) listing must show the car from more angles (web: LISTING_MEDIA.minImagesByOrder). */
    public static final int MIN_IMAGES_BY_ORDER = 7;
    public static final int MAX_IMAGES = 25;
    public static final int MAX_VIDEOS = 1;

    public static final long MAX_IMAGE_BYTES = 10L * 1024 * 1024;
    public static final long MAX_VIDEO_BYTES = 200L * 1024 * 1024;

    public static final int MIN_IMAGE_EDGE_PX = 640;
    public static final int MAX_IMAGE_EDGE_PX = 10_000;
    /** Independent of the per-edge cap above: a 10,000x10,000 image (100MP) would pass that
     * check alone but still fully decode into a ~400MB BufferedImage. Shared with
     * CoverImageValidator so both paths reject the same decompression-bomb-shaped input. */
    public static final long MAX_IMAGE_PIXELS = 40_000_000L;
    /** Business logos are legitimately small (brand marks, favicons) — don't hold them to listing-photo size. */
    public static final int MIN_LOGO_EDGE_PX = 120;
    /** Salon cover/banner photos are wide-format by design (e.g. 1500x500) — their short edge
     * is expected to be much smaller than a listing photo's, so they get their own floor. */
    public static final int MIN_COVER_EDGE_PX = 300;

    public static final int MIN_VIDEO_SECONDS = 5;
    public static final int MAX_VIDEO_SECONDS = 90;
    /** A SOURCE video longer than MAX_VIDEO_SECONDS but within this ceiling must be trimmed
     * (client sends trimStart/trimEnd, server cuts+compresses in one ffmpeg pass) to be
     * accepted. Longer than this isn't a realistic car-listing clip even with trimming. */
    public static final int MAX_RAW_VIDEO_SECONDS_BEFORE_TRIM = 600;

    private ListingMediaLimits() {
    }
}
