package com.cars.car;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ListingAbuseGuardTest {

    @Test
    void strikeWorthyOnlyForJunkListingContent() {
        assertTrue(ListingAbuseGuard.isStrikeWorthy(List.of("UNRELATED")));
        assertTrue(ListingAbuseGuard.isStrikeWorthy(List.of("SCREENSHOT", "MIN_IMAGES")));
        assertTrue(ListingAbuseGuard.isStrikeWorthy(List.of("NSFW")));
        assertTrue(ListingAbuseGuard.isStrikeWorthy(List.of("FAKE_PHOTOS")));
        assertTrue(ListingAbuseGuard.isStrikeWorthy(List.of("SCAM")));
    }

    @Test
    void honestMistakesNeverStrikeAccount() {
        assertFalse(ListingAbuseGuard.isStrikeWorthy(List.of()));
        assertFalse(ListingAbuseGuard.isStrikeWorthy(null));
        assertFalse(ListingAbuseGuard.isStrikeWorthy(List.of("MIN_IMAGES")));
        assertFalse(ListingAbuseGuard.isStrikeWorthy(List.of("PRICE_RANGE", "LOCATION_REQUIRED")));
        assertFalse(ListingAbuseGuard.isStrikeWorthy(List.of("BRAND_MISMATCH")));
        assertFalse(ListingAbuseGuard.isStrikeWorthy(List.of("DESCRIPTION_CONTACT")));
        assertFalse(ListingAbuseGuard.isStrikeWorthy(List.of("PRICE_DEPOSIT")));
        assertFalse(ListingAbuseGuard.isStrikeWorthy(List.of("POLICY_VIOLATION")));
    }
}
