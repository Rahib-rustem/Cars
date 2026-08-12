package com.cars.auth;

import com.cars.auth.dto.AuthResponse;
import com.cars.auth.dto.MobileRefreshRequest;
import com.cars.auth.dto.MobileTokenResponse;
import com.cars.auth.dto.OtpRequest;
import com.cars.auth.dto.OtpSendResponse;
import com.cars.auth.dto.MobileOtpVerifyRequest;
import com.cars.common.ApiErrors;
import com.cars.common.ClientIp;
import com.cars.common.ErrorCode;
import com.cars.config.MobileOpenApiConfig;
import com.cars.user.User;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Native session boundary. It deliberately never writes auth cookies and never accepts a
 * refresh token from a cookie. Web auth remains isolated in {@link AuthController}.
 */
@RestController
@RequestMapping("/api/mobile/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Mobile auth", description = "Native OTP and Bearer-token session lifecycle")
public class MobileAuthController {

    private final AuthService authService;
    private final OtpService otpService;

    @Value("${app.jwt.expiration-ms:900000}")
    private long accessTokenExpirationMs;

    @PostMapping("/otp/send")
    public ResponseEntity<OtpSendResponse> sendOtp(
            @Valid @RequestBody OtpRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(otpService.sendOtp(request.getPhone(), ClientIp.from(httpRequest)));
    }

    @PostMapping("/otp/verify")
    public ResponseEntity<MobileTokenResponse> verifyOtp(@Valid @RequestBody MobileOtpVerifyRequest request) {
        RefreshTokenContext context = RefreshTokenContext.mobile(
                request.getDeviceId(), request.getPlatform(), request.getAppVersion());
        return ResponseEntity.ok(toTokenResponse(
                otpService.verifyOtp(request.getPhone(), request.getCode(), context)));
    }

    @PostMapping("/refresh")
    public ResponseEntity<MobileTokenResponse> refresh(@Valid @RequestBody MobileRefreshRequest request) {
        return ResponseEntity.ok(toTokenResponse(authService.refresh(request.getRefreshToken())));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(@Valid @RequestBody MobileRefreshRequest request) {
        authService.logout(request.getRefreshToken());
        return ResponseEntity.ok(Map.of("message", "Logged out"));
    }

    @PostMapping("/logout-all")
    @SecurityRequirement(name = MobileOpenApiConfig.BEARER_SCHEME)
    public ResponseEntity<Map<String, String>> logoutAll(@AuthenticationPrincipal User user) {
        User authenticated = requireUser(user);
        authService.logoutAll(authenticated.getId());
        return ResponseEntity.ok(Map.of("message", "All sessions logged out"));
    }

    @GetMapping("/me")
    @SecurityRequirement(name = MobileOpenApiConfig.BEARER_SCHEME)
    public ResponseEntity<AuthResponse> me(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(authService.me(requireUser(user)).body());
    }

    private MobileTokenResponse toTokenResponse(AuthSession session) {
        return MobileTokenResponse.builder()
                .tokenType("Bearer")
                .accessToken(session.accessToken())
                .accessTokenExpiresInSeconds(accessTokenExpirationMs / 1000)
                .refreshToken(session.refreshToken())
                .user(session.body())
                .build();
    }

    private static User requireUser(User user) {
        if (user == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        return user;
    }
}
