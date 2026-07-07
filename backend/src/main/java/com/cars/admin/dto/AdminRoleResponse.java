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

    public static AdminRoleResponse from(AdminRole role) {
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
                .build();
    }
}
