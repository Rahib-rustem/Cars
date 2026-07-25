package com.cars.auth;

import com.cars.auth.dto.AuthResponse;

public record AuthSession(AuthResponse body, String accessToken, String refreshToken) {}
