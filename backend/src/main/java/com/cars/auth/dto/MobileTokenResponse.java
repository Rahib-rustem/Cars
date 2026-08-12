package com.cars.auth.dto;

import lombok.Builder;

/** Native-only token envelope. Browser auth responses must remain cookie-only. */
@Builder
public record MobileTokenResponse(
        String tokenType,
        String accessToken,
        long accessTokenExpiresInSeconds,
        String refreshToken,
        AuthResponse user
) {}
