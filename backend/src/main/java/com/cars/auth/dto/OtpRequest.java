package com.cars.auth.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class OtpRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Pattern(regexp = "^\\+?[0-9]{7,15}$", message = ValidationMessages.PHONE)
    private String phone;
}
