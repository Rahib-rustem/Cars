package com.cars.car;

public enum CarStatus {
    /** Created by a dealer's bulk import (2026-11-05): owner-only, never public, never moderated.
     * Saving it through the normal edit form with photos publishes it (→ PENDING_REVIEW).
     * Untouched for 60 days → deleted (CarService#purgeStaleDrafts). */
    DRAFT,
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
