package com.cars.dashboard;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;

/** One action on many of the dealer's own listings. Ids beyond {@link BulkListingService#MAX_IDS} → 400. */
public record BulkListingRequest(
        @NotNull Action action,
        @NotEmpty List<Long> ids,
        @Valid BulkPriceChange price
) {
    public enum Action { MARK_SOLD, BUMP, CHANGE_PRICE, DELETE }

    public enum PriceMode { PERCENT, AMOUNT }

    /** PERCENT: -5 = 5% cheaper. AMOUNT: -500 = 500 less, in each listing's own currency. */
    public record BulkPriceChange(@NotNull PriceMode mode, @NotNull BigDecimal value) {
    }
}
