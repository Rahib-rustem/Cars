package com.cars.ai.dto;

import com.cars.ai.AiModerationEvent;
import com.cars.ai.ModerationDecision;
import com.cars.ai.ModerationStage;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class AiModerationEventResponse {
    private Long id;
    private Long carId;
    private Long userId;
    private ModerationStage stage;
    private ModerationDecision decision;
    private String provider;
    private Integer tokensIn;
    private Integer tokensOut;
    private BigDecimal costUsd;
    private Integer latencyMs;
    private String reasonCodes;
    private String message;
    private String rawJson;
    private LocalDateTime createdAt;

    public static AiModerationEventResponse from(AiModerationEvent e) {
        return AiModerationEventResponse.builder()
                .id(e.getId())
                .carId(e.getCarId())
                .userId(e.getUserId())
                .stage(e.getStage())
                .decision(e.getDecision())
                .provider(e.getProvider())
                .tokensIn(e.getTokensIn())
                .tokensOut(e.getTokensOut())
                .costUsd(e.getCostUsd())
                .latencyMs(e.getLatencyMs())
                .reasonCodes(e.getReasonCodes())
                .message(e.getMessage())
                .rawJson(e.getRawJson())
                .createdAt(e.getCreatedAt())
                .build();
    }
}
