package com.cars.auth;

import com.cars.auth.dto.AuthResponse;

/** Authenticated session: JSON body (no JWT) + access token for HttpOnly cookie. */
public record AuthSession(AuthResponse body, String accessToken) {}
