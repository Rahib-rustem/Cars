package com.cars.admin.dto;

import com.cars.user.Role;
import com.cars.user.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminUserResponse {
    private Long id;
    private String firstName;
    private String lastName;
    private String email;
    private String phone;
    private Role role;
    private boolean enabled;
    private Boolean phoneVerified;
    private Boolean emailVerified;
    private Long dealerId;
    private LocalDateTime createdAt;

    public static AdminUserResponse from(User user) {
        return AdminUserResponse.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .role(user.getRole())
                .enabled(user.isEnabled())
                .phoneVerified(user.getPhoneVerified())
                .emailVerified(user.getEmailVerified())
                .dealerId(user.getDealer() != null ? user.getDealer().getId() : null)
                .createdAt(user.getCreatedAt())
                .build();
    }
}
