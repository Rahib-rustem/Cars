package com.cars.admin.dto;

import lombok.Data;

@Data
public class AssignAdminRoleRequest {
    /** Null removes the role assignment (non–super-admin only). */
    private Long roleId;
}
