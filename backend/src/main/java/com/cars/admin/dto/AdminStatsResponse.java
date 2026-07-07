package com.cars.admin.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminStatsResponse {

    private long totalListings;
    private long pendingModeration;
    private long activeListings;
    private long totalDealers;
    private long verifiedDealers;
    private long totalUsers;

    private List<MonthlyCount> monthlyListings;
    private List<MonthlyCount> monthlyDealers;
    private Map<String, Long> fuelTypeDistribution;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MonthlyCount {
        private String month;
        private long count;
    }
}
