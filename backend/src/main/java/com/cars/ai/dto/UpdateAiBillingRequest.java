package com.cars.ai.dto;

import com.cars.ai.AiBillingStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class UpdateAiBillingRequest {
    @NotNull
    private AiBillingStatus status;
    private LocalDateTime lastPaymentAt;
    private LocalDateTime nextPaymentAt;
    private String billingPortalUrl;
    private String notes;
}
