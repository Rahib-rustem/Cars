package com.cars.auth.dto;

import com.cars.common.ValidationMessages;
import com.cars.common.ValidationPatterns;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class OtpRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Pattern(regexp = ValidationPatterns.AZ_MOBILE_PHONE, message = ValidationMessages.PHONE)
    private String phone;
}
