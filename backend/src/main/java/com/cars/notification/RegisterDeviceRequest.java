package com.cars.notification;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterDeviceRequest(
        @NotBlank(message = ValidationMessages.REQUIRED)
        @Size(min = 1, max = 128, message = ValidationMessages.PATTERN)
        String deviceId,

        @NotBlank(message = ValidationMessages.REQUIRED)
        @Pattern(regexp = "IOS|ANDROID", message = ValidationMessages.PATTERN)
        String platform,

        @NotBlank(message = ValidationMessages.REQUIRED)
        @Size(min = 20, max = 4096, message = ValidationMessages.PATTERN)
        String pushToken,

        @NotBlank(message = ValidationMessages.REQUIRED)
        @Pattern(regexp = "az|en|ru", message = ValidationMessages.PATTERN)
        String locale,

        @NotBlank(message = ValidationMessages.REQUIRED)
        @Size(min = 1, max = 32, message = ValidationMessages.PATTERN)
        String appVersion
) {}
