package com.cars.auth.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ResetTokenValidationResponse {
    private boolean valid;
    /** Masked email hint, e.g. "d***@example.com" — only when valid */
    private String emailHint;
}
