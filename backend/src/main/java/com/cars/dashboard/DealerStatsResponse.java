package com.cars.dashboard;

import com.cars.analytics.ListingStatsService.StatsTotals;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class DealerStatsResponse {
    private long activeListings;
    private long pendingListings;
    private long totalViews;
    private long inquiriesThisMonth;
    /** "7d" or "30d" — the window {@link #current} covers (ending today, Baku time). */
    private String period;
    private StatsTotals current;
    /** The same-length window right before {@link #current}, for the % change. */
    private StatsTotals previous;
}
