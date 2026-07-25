package com.cars.media;

/**
 * Listing media rules — keep in sync with {@code LISTING_MEDIA} in packages/shared.
 */
public final class ListingMediaLimits {

    public static final int MIN_IMAGES = 3;
    public static final int MAX_IMAGES = 25;
    public static final int MAX_VIDEOS = 1;

    public static final long MAX_IMAGE_BYTES = 10L * 1024 * 1024;
    public static final long MAX_VIDEO_BYTES = 200L * 1024 * 1024;

    public static final int MIN_IMAGE_EDGE_PX = 640;
    public static final int MAX_IMAGE_EDGE_PX = 10_000;

    public static final int MIN_VIDEO_SECONDS = 5;
    public static final int MAX_VIDEO_SECONDS = 90;

    private ListingMediaLimits() {
    }
}
