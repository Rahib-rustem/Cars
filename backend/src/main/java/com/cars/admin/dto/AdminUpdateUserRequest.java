package com.cars.admin.dto;

import com.cars.common.ValidationMessages;
import com.cars.user.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AdminUpdateUserRequest {

    @Size(max = 100, message = ValidationMessages.SIZE_MAX)
    private String firstName;

    @Size(max = 100, message = ValidationMessages.SIZE_MAX)
    private String lastName;

    @Email(message = ValidationMessages.EMAIL)
    private String email;

    @Size(max = 30, message = ValidationMessages.SIZE_MAX)
    private String phone;

    @Size(min = 8, message = ValidationMessages.PASSWORD_MIN)
    private String password;

    private Boolean enabled;
    private Role role;
}
