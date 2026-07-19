package com.cars.ai;

import java.math.BigDecimal;
import java.util.List;

public record PolicyModerationResult(
        ModerationDecision decision,
        BigDecimal confidence,
        String provider,
        String userMessageAz,
        List<String> reasonCodes,
        String rawJson,
        Integer tokensIn,
        Integer tokensOut,
        BigDecimal costUsd,
        Integer latencyMs,
        boolean available
) {
    public static PolicyModerationResult unavailable(String provider, String message) {
        return new PolicyModerationResult(
                ModerationDecision.FAILED,
                null,
                provider,
                message,
                List.of("PROVIDER_UNAVAILABLE"),
                null,
                0,
                0,
                BigDecimal.ZERO,
                0,
                false
        );
    }
}
