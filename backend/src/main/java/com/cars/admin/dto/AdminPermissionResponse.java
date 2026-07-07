package com.cars.admin.dto;

import com.cars.admin.AdminPermission;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AdminPermissionResponse {
    private Long id;
    private String key;
    private String description;

    public static AdminPermissionResponse from(AdminPermission p) {
        return AdminPermissionResponse.builder()
                .id(p.getId())
                .key(p.getKey())
                .description(p.getDescription())
                .build();
    }
}
