package com.cars.auth.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AdminSetupStatusResponse {
    /** True when first super-admin registration is open. */
    private boolean registrationAllowed;
    /** True when the register form must send bootstrapSecret. */
    private boolean requiresBootstrapSecret;
}
