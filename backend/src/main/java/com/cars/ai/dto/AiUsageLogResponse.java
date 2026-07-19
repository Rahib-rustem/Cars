package com.cars.ai.dto;

import com.cars.ai.AiUsageLog;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class AiUsageLogResponse {
    private Long id;
    private String service;
    private String feature;
    private Long userId;
    private Integer tokensUsed;
    private BigDecimal costUsd;
    private boolean success;
    private LocalDateTime createdAt;

    public static AiUsageLogResponse from(AiUsageLog u) {
        return AiUsageLogResponse.builder()
                .id(u.getId())
                .service(u.getService())
                .feature(u.getFeature())
                .userId(u.getUserId())
                .tokensUsed(u.getTokensUsed())
                .costUsd(u.getCostUsd())
                .success(u.isSuccess())
                .createdAt(u.getCreatedAt())
                .build();
    }
}
