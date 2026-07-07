package com.cars.admin.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.List;

@Data
public class SaveAdminRoleRequest {
    @NotBlank
    private String name;
    private String description;
    /** Preferred — permission database IDs (realestate pattern) */
    private List<Long> permissionIds;
    /** Legacy — permission keys */
    private List<String> permissions;
}
