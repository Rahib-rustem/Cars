package com.cars.notification;

import java.util.Map;

public record MobilePushEvent(
        Long userId,
        String title,
        String body,
        Map<String, String> data
) {}

