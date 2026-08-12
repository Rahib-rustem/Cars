package com.cars.auth;

import java.util.UUID;

public record RefreshTokenContext(
        UUID sessionId,
        ClientType clientType,
        String deviceId,
        String platform,
        String appVersion
) {
    public enum ClientType { WEB, MOBILE }

    public static RefreshTokenContext web() {
        return new RefreshTokenContext(UUID.randomUUID(), ClientType.WEB, null, null, null);
    }

    public static RefreshTokenContext mobile(String deviceId, String platform, String appVersion) {
        return new RefreshTokenContext(
                UUID.randomUUID(),
                ClientType.MOBILE,
                deviceId,
                platform,
                appVersion
        );
    }

    public RefreshTokenContext nextGeneration() {
        return new RefreshTokenContext(sessionId, clientType, deviceId, platform, appVersion);
    }
}
