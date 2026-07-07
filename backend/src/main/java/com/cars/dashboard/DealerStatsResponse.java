package com.cars.dashboard;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class DealerStatsResponse {
    private long activeListings;
    private long pendingListings;
    private long totalViews;
    private long inquiriesThisMonth;
}
