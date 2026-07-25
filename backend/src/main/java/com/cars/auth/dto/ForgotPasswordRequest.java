package com.cars.auth.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ForgotPasswordRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Email(message = ValidationMessages.EMAIL)
    private String email;

    /** Optional: "admin" uses admin panel URL for reset link; default is public site. */
    private String clientApp;
}
