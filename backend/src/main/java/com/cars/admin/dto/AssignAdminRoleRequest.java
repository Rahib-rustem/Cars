package com.cars.admin.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.Positive;
import lombok.Data;

@Data
public class AssignAdminRoleRequest {

    /** Null removes the role assignment (non–super-admin only). */
    @Positive(message = ValidationMessages.POSITIVE)
    private Long roleId;
}
