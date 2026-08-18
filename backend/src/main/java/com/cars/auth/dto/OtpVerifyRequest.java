package com.cars.auth.dto;

import com.cars.common.ValidationMessages;
import com.cars.common.ValidationPatterns;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class OtpVerifyRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Pattern(regexp = ValidationPatterns.AZ_MOBILE_PHONE, message = ValidationMessages.PHONE)
    private String phone;

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(min = 6, max = 6, message = ValidationMessages.PATTERN)
    private String code;
}
