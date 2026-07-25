package com.cars.auth.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ChangePasswordRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String currentPassword;

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(min = 8, message = ValidationMessages.PASSWORD_MIN)
    private String newPassword;
}
