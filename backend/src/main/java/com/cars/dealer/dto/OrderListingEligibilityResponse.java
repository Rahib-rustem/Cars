package com.cars.dealer.dto;

import java.util.List;

/**
 * A Showroom (active salon) can freely mark any listing as Sifarişlə — Salon vs. Sifarişlə is
 * the dealer's own per-listing choice, exactly like turbo.az, with no per-brand admin gate
 * (that gate only makes sense for an Importer, who is legitimately restricted to the specific
 * brands it's approved to import). {@code allMakesEligible} carries that distinction; {@code
 * makes} is only meaningful for an Importer, whose eligibility is still per-brand.
 */
public record OrderListingEligibilityResponse(boolean allMakesEligible, List<String> makes) {

    public static OrderListingEligibilityResponse allMakes() {
        return new OrderListingEligibilityResponse(true, List.of());
    }

    public static OrderListingEligibilityResponse none() {
        return new OrderListingEligibilityResponse(false, List.of());
    }

    public static OrderListingEligibilityResponse restrictedTo(List<String> makes) {
        return new OrderListingEligibilityResponse(false, makes);
    }
}
