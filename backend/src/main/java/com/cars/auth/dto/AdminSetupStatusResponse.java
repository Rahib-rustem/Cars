package com.cars.auth.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AdminSetupStatusResponse {
    /** True when no admin profile exists yet — first super admin can register */
    private boolean registrationAllowed;
}
