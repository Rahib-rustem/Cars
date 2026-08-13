package com.cars.mobile;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class MobileAccountDeleteRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Pattern(regexp = "^[0-9]{6}$", message = ValidationMessages.PATTERN)
    private String code;
}
