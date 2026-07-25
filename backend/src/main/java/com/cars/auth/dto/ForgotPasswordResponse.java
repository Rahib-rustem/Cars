package com.cars.auth.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Value;

@Value
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ForgotPasswordResponse {
    String message;
    /** Present only when email is disabled (local dev) — never returned in production email mode. */
    String devResetUrl;
}
