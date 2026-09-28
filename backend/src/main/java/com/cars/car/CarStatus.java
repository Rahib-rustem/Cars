package com.cars.car;

public enum CarStatus {
    PENDING_REVIEW,
    ACTIVE,
    SOLD,
    REJECTED,
    ARCHIVED,
    /** Auto-set by {@code CarService#expireStaleListings} 30 days after the listing's
     * effective recency (last bump, or creation if never bumped). Owner reactivates by
     * bumping it — same action, same 24h-cooldown rule, see CarService#bumpListing. */
    EXPIRED
}
