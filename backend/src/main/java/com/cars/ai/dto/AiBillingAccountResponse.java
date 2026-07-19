package com.cars.ai.dto;

import com.cars.ai.AiBillingAccount;
import com.cars.ai.AiBillingStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class AiBillingAccountResponse {
    private String provider;
    private String displayName;
    private AiBillingStatus status;
    private LocalDateTime lastPaymentAt;
    private LocalDateTime nextPaymentAt;
    private String billingPortalUrl;
    private String notes;
    private LocalDateTime updatedAt;

    public static AiBillingAccountResponse from(AiBillingAccount a) {
        return AiBillingAccountResponse.builder()
                .provider(a.getProvider())
                .displayName(a.getDisplayName())
                .status(a.getStatus())
                .lastPaymentAt(a.getLastPaymentAt())
                .nextPaymentAt(a.getNextPaymentAt())
                .billingPortalUrl(a.getBillingPortalUrl())
                .notes(a.getNotes())
                .updatedAt(a.getUpdatedAt())
                .build();
    }
}
