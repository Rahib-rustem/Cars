package com.cars.common;

import java.time.LocalDateTime;
import java.util.Map;

public record ErrorResponse(
        int status,
        String code,
        Map<String, Object> params,
        LocalDateTime timestamp
) {
    public ErrorResponse(int status, String code) {
        this(status, code, Map.of(), LocalDateTime.now());
    }

    public ErrorResponse(int status, String code, Map<String, Object> params) {
        this(status, code, params, LocalDateTime.now());
    }
}
