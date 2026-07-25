package com.cars.auth.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ResetPasswordRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String token;

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(min = 8, message = ValidationMessages.PASSWORD_MIN)
    private String newPassword;
}
