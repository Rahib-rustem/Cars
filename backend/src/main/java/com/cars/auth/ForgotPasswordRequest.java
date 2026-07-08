package com.cars.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ForgotPasswordRequest {
    @NotBlank
    @Email
    private String email;

    /** Optional: "admin" uses admin panel URL for reset link; default is public site. */
    private String clientApp;
}
