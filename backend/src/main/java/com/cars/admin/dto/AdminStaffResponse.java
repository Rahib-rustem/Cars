package com.cars.admin.dto;

import com.cars.admin.AdminProfile;
import com.cars.user.User;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class AdminStaffResponse {
    private Long id;
    private String firstName;
    private String lastName;
    private String email;
    private String phone;
    private boolean enabled;
    private boolean superAdmin;
    private AdminRoleResponse role;
    private LocalDateTime createdAt;

    public static AdminStaffResponse from(AdminProfile profile) {
        User user = profile.getUser();
        return AdminStaffResponse.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .enabled(user.isEnabled())
                .superAdmin(profile.isSuperAdmin())
                .role(profile.getRole() != null ? AdminRoleResponse.from(profile.getRole()) : null)
                .createdAt(profile.getCreatedAt())
                .build();
    }
}
