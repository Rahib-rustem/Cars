package com.cars.auth;

import com.cars.auth.dto.*;
import com.cars.common.ApiErrors;
import com.cars.common.ClientIp;
import com.cars.common.ErrorCode;
import com.cars.notification.WsTicketStore;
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
    private final RefreshTokenService refreshTokenService;
    private final WsTicketStore wsTicketStore;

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
        AuthSession session = authService.login(request, ClientIp.from(httpRequest));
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

    /** Every session of this user on every device — web and app — ends, this browser included. */
    @PostMapping("/logout-all")
    public ResponseEntity<Map<String, String>> logoutAll(
            @AuthenticationPrincipal User user,
            HttpServletResponse response
    ) {
        if (user == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        authService.logoutAll(user.getId());
        authCookieService.clearSessionCookies(response);
        return ResponseEntity.ok(Map.of("message", "All sessions logged out"));
    }

    @GetMapping("/me")
    public ResponseEntity<AuthResponse> me(
            @AuthenticationPrincipal User user,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        if (user == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        AuthSession session = authService.me(user);
        // A fresh access JWT only for a live session: without this check an access cookie alone
        // (stolen, or left over after logout) renewed itself on every /me and never expired.
        if (refreshTokenService.isActiveForUser(authCookieService.readRefreshToken(request), user.getId())) {
            authCookieService.setAccessToken(response, session.accessToken());
        }
        return ResponseEntity.ok(session.body());
    }

    /**
     * Short-lived ticket for the WebSocket handshake when it arrives on a different origin than
     * the page (CloudFront in front of the backend for WS — see WsHandshakeInterceptor). Issued
     * over the existing same-origin, cookie-authenticated /api proxy; the ticket itself carries
     * no long-lived power (single use, ~30s) so leaking it is low-risk unlike a raw token.
     */
    @PostMapping("/ws-ticket")
    public ResponseEntity<Map<String, String>> wsTicket(@AuthenticationPrincipal User user) {
        if (user == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        String ticket = wsTicketStore.issue(user.getId(), user.getEmail());
        return ResponseEntity.ok(Map.of("ticket", ticket));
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
        return ResponseEntity.ok(otpService.sendOtp(request.getPhone(), ClientIp.from(httpRequest)));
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
}
