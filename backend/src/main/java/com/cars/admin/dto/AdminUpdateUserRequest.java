package com.cars.admin.dto;

import com.cars.user.Role;
import jakarta.validation.constraints.Email;
import lombok.Data;

@Data
public class AdminUpdateUserRequest {

    private String firstName;
    private String lastName;

    @Email
    private String email;

    private String phone;
    private String password;
    private Boolean enabled;
    private Role role;
}
