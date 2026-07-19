package com.cars.ai.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Data
@Builder
public class AiDashboardResponse {
    private boolean moderationEnabled;
    private BigDecimal monthToDateSpendUsd;
    private double monthlyBudgetUsd;
    private double hardCapUsd;
    private boolean budgetWarning;
    private boolean hardCapReached;
    private List<ServiceHealth> services;
    private List<AiBillingAccountResponse> billingAccounts;
    private List<Map<String, Object>> usageByService;

    @Data
    @Builder
    public static class ServiceHealth {
        private String id;
        private String name;
        private String status; // ONLINE | OFFLINE | UNKNOWN
        private boolean configured;
        private long callsMtd;
        private BigDecimal costMtdUsd;
    }
}
