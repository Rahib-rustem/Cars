package com.cars.account.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class EmailVerifyCodeRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(min = 6, max = 6, message = ValidationMessages.PATTERN)
    private String code;
}
