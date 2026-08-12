package com.cars.auth.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class MobileRefreshRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String refreshToken;
}
