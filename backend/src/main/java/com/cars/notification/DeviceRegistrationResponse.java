package com.cars.notification;

import java.time.LocalDateTime;

public record DeviceRegistrationResponse(
        String deviceId,
        String platform,
        String locale,
        String appVersion,
        LocalDateTime registeredAt
) {}
