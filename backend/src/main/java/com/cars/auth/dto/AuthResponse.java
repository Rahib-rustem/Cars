package com.cars.auth.dto;

import com.cars.user.Role;
import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class AuthResponse {
    /** @deprecated JWT is HttpOnly cookie only; never returned to browser clients. */
    private String token;
    private Long userId;
    private String email;
    private String firstName;
    private String lastName;
    private String phone;
    private Role role;
    private Long dealerId;
    /** Populated for ADMIN users only */
    private Boolean isSuperAdmin;
    private List<String> permissions;
}
