package com.cars.admin.dto;

import com.cars.admin.AdminRole;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class AdminRoleResponse {
    private Long id;
    private String name;
    private String description;
    private List<AdminPermissionResponse> permissions;
    private long assignedAdminCount;

    public static AdminRoleResponse from(AdminRole role) {
        return from(role, 0);
    }

    public static AdminRoleResponse from(AdminRole role, long assignedAdminCount) {
        List<AdminPermissionResponse> perms = role.getPermissions() == null
                ? List.of()
                : role.getPermissions().stream()
                        .map(AdminPermissionResponse::from)
                        .sorted((a, b) -> a.getKey().compareTo(b.getKey()))
                        .toList();
        return AdminRoleResponse.builder()
                .id(role.getId())
                .name(role.getName())
                .description(role.getDescription())
                .permissions(perms)
                .assignedAdminCount(assignedAdminCount)
                .build();
    }
}
