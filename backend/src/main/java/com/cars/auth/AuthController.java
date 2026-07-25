package com.cars.auth;

import com.cars.auth.dto.*;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.user.User;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final OtpService otpService;
    private final AuthCookieService authCookieService;

    @GetMapping("/csrf")
    public ResponseEntity<Map<String, String>> csrf(CsrfToken csrfToken) {
        return ResponseEntity.ok(Map.of(
                "headerName", csrfToken.getHeaderName(),
                "parameterName", csrfToken.getParameterName(),
                "token", csrfToken.getToken()
        ));
    }

    @GetMapping("/admin/setup-status")
    public ResponseEntity<AdminSetupStatusResponse> adminSetupStatus() {
        return ResponseEntity.ok(authService.adminSetupStatus());
    }

    @PostMapping("/admin/register")
    public ResponseEntity<AuthResponse> adminRegister(
            @Valid @RequestBody AdminRegisterRequest request,
            HttpServletResponse response
    ) {
        AuthSession session = authService.adminRegister(request);
        writeSessionCookies(response, session);
        return ResponseEntity.status(201).body(session.body());
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse response
    ) {
        AuthSession session = authService.login(request, clientIp(httpRequest));
        writeSessionCookies(response, session);
        return ResponseEntity.ok(session.body());
    }

    @PostMapping("/refresh")
    public ResponseEntity<Map<String, String>> refresh(
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        AuthSession session = authService.refresh(authCookieService.readRefreshToken(request));
        writeSessionCookies(response, session);
        return ResponseEntity.ok(Map.of("message", "Refreshed"));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        authService.logout(authCookieService.readRefreshToken(request));
        authCookieService.clearSessionCookies(response);
        return ResponseEntity.ok(Map.of("message", "Logged out"));
    }

    @GetMapping("/me")
    public ResponseEntity<AuthResponse> me(
            @AuthenticationPrincipal User user,
            HttpServletResponse response
    ) {
        if (user == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        AuthSession session = authService.me(user);
        authCookieService.setAccessToken(response, session.accessToken());
        return ResponseEntity.ok(session.body());
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ForgotPasswordResponse> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        return ResponseEntity.ok(authService.forgotPassword(request.getEmail(), request.getClientApp()));
    }

    @GetMapping("/reset-password/validate")
    public ResponseEntity<ResetTokenValidationResponse> validateResetToken(@RequestParam String token) {
        return ResponseEntity.ok(authService.validateResetToken(token));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully"));
    }

    @PostMapping("/otp/send")
    public ResponseEntity<OtpSendResponse> sendOtp(
            @Valid @RequestBody OtpRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(otpService.sendOtp(request.getPhone(), clientIp(httpRequest)));
    }

    @PostMapping("/otp/verify")
    public ResponseEntity<AuthResponse> verifyOtp(
            @Valid @RequestBody OtpVerifyRequest request,
            HttpServletResponse response
    ) {
        AuthSession session = otpService.verifyOtp(request.getPhone(), request.getCode());
        writeSessionCookies(response, session);
        return ResponseEntity.ok(session.body());
    }

    private void writeSessionCookies(HttpServletResponse response, AuthSession session) {
        if (session.refreshToken() != null) {
            authCookieService.setSessionCookies(response, session.accessToken(), session.refreshToken());
        } else {
            authCookieService.setAccessToken(response, session.accessToken());
        }
    }

    private static String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
