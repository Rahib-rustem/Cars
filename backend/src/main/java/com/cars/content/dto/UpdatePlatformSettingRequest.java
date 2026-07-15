package com.cars.content.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdatePlatformSettingRequest(
        @NotBlank @Size(max = 1000) String value
) {}
