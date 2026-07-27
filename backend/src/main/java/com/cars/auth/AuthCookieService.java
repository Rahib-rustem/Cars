package com.cars.auth;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

import java.time.Duration;

@Service
public class AuthCookieService {

    public static final String ACCESS_TOKEN_COOKIE = "ACCESS_TOKEN";
    public static final String REFRESH_TOKEN_COOKIE = "REFRESH_TOKEN";

    @Value("${app.cookie.domain:}")
    private String cookieDomain;

    @Value("${app.cookie.secure:false}")
    private boolean cookieSecure;

    @Value("${app.cookie.same-site:Lax}")
    private String cookieSameSite;

    @Value("${app.jwt.expiration-ms:900000}")
    private long jwtExpirationMs;

    @Value("${app.jwt.refresh-expiration-ms:2592000000}")
    private long refreshExpirationMs;

    public void setSessionCookies(HttpServletResponse response, String accessToken, String refreshToken) {
        setAccessToken(response, accessToken);
        setRefreshToken(response, refreshToken);
    }

    public void setAccessToken(HttpServletResponse response, String token) {
        response.addHeader("Set-Cookie",
                buildCookie(ACCESS_TOKEN_COOKIE, token, Duration.ofMillis(jwtExpirationMs), "/").toString());
    }

    public void setRefreshToken(HttpServletResponse response, String token) {
        // Narrow path — only auth endpoints need the refresh cookie.
        response.addHeader("Set-Cookie",
                buildCookie(REFRESH_TOKEN_COOKIE, token, Duration.ofMillis(refreshExpirationMs), "/api/auth").toString());
    }

    public void clearSessionCookies(HttpServletResponse response) {
        clearAccessToken(response);
        clearRefreshToken(response);
    }

    public void clearAccessToken(HttpServletResponse response) {
        response.addHeader("Set-Cookie",
                buildCookie(ACCESS_TOKEN_COOKIE, "", Duration.ZERO, "/").toString());
    }

    public void clearRefreshToken(HttpServletResponse response) {
        response.addHeader("Set-Cookie",
                buildCookie(REFRESH_TOKEN_COOKIE, "", Duration.ZERO, "/api/auth").toString());
    }

    public String readAccessToken(HttpServletRequest request) {
        return readCookie(request, ACCESS_TOKEN_COOKIE);
    }

    public String readRefreshToken(HttpServletRequest request) {
        return readCookie(request, REFRESH_TOKEN_COOKIE);
    }

    private String readCookie(HttpServletRequest request, String name) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;
        for (Cookie cookie : cookies) {
            if (name.equals(cookie.getName())) {
                String value = cookie.getValue();
                return (value == null || value.isBlank()) ? null : value;
            }
        }
        return null;
    }

    private ResponseCookie buildCookie(String name, String value, Duration maxAge, String path) {
        ResponseCookie.ResponseCookieBuilder builder = ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(cookieSecure)
                .path(path)
                .maxAge(maxAge)
                .sameSite(normalizeSameSite(cookieSameSite, cookieSecure));

        if (cookieDomain != null && !cookieDomain.isBlank()) {
            builder.domain(cookieDomain.trim());
        }
        return builder.build();
    }

    private static String normalizeSameSite(String sameSite, boolean secure) {
        if (sameSite == null || sameSite.isBlank()) return "Lax";
        String s = sameSite.trim();
        if ("none".equalsIgnoreCase(s)) {
            return secure ? "None" : "Lax";
        }
        if ("strict".equalsIgnoreCase(s)) return "Strict";
        return "Lax";
    }
}
