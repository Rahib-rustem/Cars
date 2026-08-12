package com.cars.config;

public record MobileAppConfigResponse(
        String platform,
        String minimumSupportedVersion,
        boolean updateRequired,
        boolean maintenance,
        String maintenanceMessage,
        String storeUrl
) {}
