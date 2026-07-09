package com.cars.common;

import java.time.LocalDateTime;
import java.util.Map;

public record ValidationErrorResponse(
        int status,
        String code,
        Map<String, String> errors,
        LocalDateTime timestamp
) {
    public ValidationErrorResponse(int status, String code, Map<String, String> errors) {
        this(status, code, errors, LocalDateTime.now());
    }
}
