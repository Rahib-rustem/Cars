package com.cars.auth.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class LoginRequest {

    @Email(message = ValidationMessages.EMAIL)
    @NotBlank(message = ValidationMessages.REQUIRED)
    private String email;

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String password;
}
