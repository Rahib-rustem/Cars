package com.cars.auth.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AdminRegisterRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String firstName;

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String lastName;

    @Email(message = ValidationMessages.EMAIL)
    @NotBlank(message = ValidationMessages.REQUIRED)
    private String email;

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(min = 8, message = ValidationMessages.PASSWORD_MIN)
    private String password;

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String phone;

    /** Required when ADMIN_BOOTSTRAP_SECRET is configured (always in prod). */
    private String bootstrapSecret;
}
