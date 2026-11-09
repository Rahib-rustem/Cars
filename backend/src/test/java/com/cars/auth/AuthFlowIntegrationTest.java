package com.cars.auth;

import com.cars.admin.AdminPermissionService;
import com.cars.auth.dto.AdminRegisterRequest;
import com.cars.auth.dto.LoginRequest;
import com.cars.auth.dto.OtpSendResponse;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Integration coverage for the real auth flows against a live database. Deliberately NOT
 * @Transactional: the refresh-token reuse path commits its revoke-all in a REQUIRES_NEW
 * transaction, which a test-managed rollback transaction would break — so each test commits
 * for real and {@link #cleanUp()} deletes exactly the rows it created.
 *
 * The OTP happy path doubles as the regression test for the V54 bug (otp_codes.code was
 * VARCHAR(6) while storing a 64-char SHA-256 hash, so every OTP send failed at INSERT).
 */
@SpringBootTest(properties = "app.otp.expose-code-in-response=true")
class AuthFlowIntegrationTest {

    @Autowired private OtpService otpService;
    @Autowired private AuthService authService;
    @Autowired private RefreshTokenService refreshTokenService;
    @Autowired private AdminPermissionService adminPermissionService;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JdbcTemplate jdbcTemplate;

    private static final AtomicInteger IP_COUNTER = new AtomicInteger(1);

    private final List<String> createdPhones = new ArrayList<>();
    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update("DELETE FROM refresh_tokens WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM admin_profiles WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        for (String phone : createdPhones) {
            jdbcTemplate.update("DELETE FROM otp_codes WHERE phone = ?", phone);
        }
        createdUserIds.clear();
        createdPhones.clear();
    }

    /** Unique per test so the per-phone rate limit and cleanup never cross test boundaries. */
    private String newPhone() {
        String phone = "+99470" + (1000000 + ThreadLocalRandom.current().nextInt(9000000));
        createdPhones.add(phone);
        return phone;
    }

    /** Unique per call so the per-IP limiter never interferes with per-phone assertions. */
    private static String newIp() {
        return "10.99." + (IP_COUNTER.incrementAndGet() % 250) + "." + ThreadLocalRandom.current().nextInt(1, 250);
    }

    private void trackUserByPhone(String phone) {
        userRepository.findByPhone(phone).ifPresent(u -> createdUserIds.add(u.getId()));
    }

    private User createUser(String password, boolean enabled) {
        User user = userRepository.save(User.builder()
                .email("authtest-" + System.nanoTime() + "@example.com")
                .password(passwordEncoder.encode(password))
                .firstName("Auth")
                .lastName("Test")
                .phone(newPhone())
                .role(Role.BUYER)
                .enabled(enabled)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    // ─── OTP ────────────────────────────────────────────────────────────────

    @Test
    void otpFullFlow_createsBuyerAndIssuesSession() {
        String phone = newPhone();

        OtpSendResponse sent = otpService.sendOtp(phone, newIp());
        assertNotNull(sent.getCode(), "expose-code-in-response must echo the code in tests");

        AuthSession session = otpService.verifyOtp(phone, sent.getCode());
        trackUserByPhone(phone);

        assertNotNull(session.accessToken());
        assertNotNull(session.refreshToken());
        User user = userRepository.findByPhone(phone).orElseThrow();
        assertEquals(Role.BUYER, user.getRole());
        assertTrue(Boolean.TRUE.equals(user.getPhoneVerified()));
    }

    @Test
    void otpVerify_wrongCode_invalidThenLimitExceeded() {
        String phone = newPhone();
        otpService.sendOtp(phone, newIp());

        for (int i = 0; i < 3; i++) {
            ApiException ex = assertThrows(ApiException.class, () -> otpService.verifyOtp(phone, "000000"));
            assertEquals(ErrorCode.AUTH_OTP_INVALID, ex.getErrorCode());
        }
        ApiException ex = assertThrows(ApiException.class, () -> otpService.verifyOtp(phone, "000000"));
        assertEquals(ErrorCode.AUTH_OTP_LIMIT_EXCEEDED, ex.getErrorCode());
    }

    @Test
    void otpVerify_usedCode_cannotBeReplayed() {
        String phone = newPhone();
        String code = otpService.sendOtp(phone, newIp()).getCode();
        otpService.verifyOtp(phone, code);
        trackUserByPhone(phone);

        ApiException ex = assertThrows(ApiException.class, () -> otpService.verifyOtp(phone, code));
        assertEquals(ErrorCode.AUTH_OTP_EXPIRED, ex.getErrorCode());
    }

    @Test
    void otpSend_perPhoneRateLimit_blocksFourthSend() {
        String phone = newPhone();
        for (int i = 0; i < 3; i++) {
            otpService.sendOtp(phone, newIp());
        }
        ApiException ex = assertThrows(ApiException.class, () -> otpService.sendOtp(phone, newIp()));
        assertEquals(ErrorCode.AUTH_OTP_RATE_LIMIT, ex.getErrorCode());
    }

    // ─── Password login ─────────────────────────────────────────────────────

    @Test
    void login_correctPassword_issuesSession_wrongPassword_rejected() {
        // Password sign-in is the admin panel's only (2026-11-05) — see AuthHttpIntegrationTest for
        // the dealer/buyer refusal.
        User user = createUser("Str0ngPass!", true);
        user.setRole(Role.ADMIN);
        userRepository.save(user);

        LoginRequest good = new LoginRequest();
        good.setEmail(user.getEmail());
        good.setPassword("Str0ngPass!");
        AuthSession session = authService.login(good, newIp());
        assertNotNull(session.accessToken());
        assertNotNull(session.refreshToken());

        LoginRequest bad = new LoginRequest();
        bad.setEmail(user.getEmail());
        bad.setPassword("wrong-password");
        ApiException ex = assertThrows(ApiException.class, () -> authService.login(bad, newIp()));
        assertEquals(ErrorCode.AUTH_INVALID_CREDENTIALS, ex.getErrorCode());
    }

    @Test
    void login_disabledAccount_rejected() {
        User user = createUser("Str0ngPass!", false);

        LoginRequest request = new LoginRequest();
        request.setEmail(user.getEmail());
        request.setPassword("Str0ngPass!");
        ApiException ex = assertThrows(ApiException.class, () -> authService.login(request, newIp()));
        assertEquals(ErrorCode.AUTH_ACCOUNT_DISABLED, ex.getErrorCode());
    }

    // ─── Refresh token rotation ─────────────────────────────────────────────

    @Test
    void refresh_rotatesToken_and_reuseRevokesOnlyCompromisedSessionFamily() {
        User user = createUser("Str0ngPass!", true);
        String first = refreshTokenService.issue(user);
        String otherDevice = refreshTokenService.issue(user);

        AuthSession rotated = refreshTokenService.rotate(first);
        String second = rotated.refreshToken();
        assertNotNull(second);
        assertNotEquals(first, second);

        // Replaying the already-rotated token is a theft signal: reject it and kill the
        // compromised device family, while preserving the user's other device session.
        ApiException reuse = assertThrows(ApiException.class, () -> refreshTokenService.rotate(first));
        assertEquals(ErrorCode.AUTH_REFRESH_REUSED, reuse.getErrorCode());

        ApiException collateral = assertThrows(ApiException.class, () -> refreshTokenService.rotate(second));
        assertEquals(ErrorCode.AUTH_REFRESH_REUSED, collateral.getErrorCode());

        assertNotNull(refreshTokenService.rotate(otherDevice).refreshToken());
    }

    @Test
    void refresh_disabledAccount_revokesAllDeviceSessions() {
        User user = createUser("Str0ngPass!", true);
        String firstDevice = refreshTokenService.issue(user);
        String secondDevice = refreshTokenService.issue(user);

        user.setEnabled(false);
        userRepository.saveAndFlush(user);

        ApiException disabled = assertThrows(ApiException.class,
                () -> refreshTokenService.rotate(firstDevice));
        assertEquals(ErrorCode.AUTH_ACCOUNT_DISABLED, disabled.getErrorCode());

        ApiException revoked = assertThrows(ApiException.class,
                () -> refreshTokenService.rotate(secondDevice));
        assertEquals(ErrorCode.AUTH_REFRESH_REUSED, revoked.getErrorCode());
    }

    @Test
    void mobileReLogin_replacesExistingSessionForSameDevice_only() {
        User user = createUser("Str0ngPass!", true);
        String oldSession = refreshTokenService.issue(user,
                RefreshTokenContext.mobile("ios-device-a", "IOS", "1.0.0"));
        String otherDevice = refreshTokenService.issue(user,
                RefreshTokenContext.mobile("android-device-b", "ANDROID", "1.0.0"));
        String replacement = refreshTokenService.issue(user,
                RefreshTokenContext.mobile("ios-device-a", "IOS", "1.1.0"));

        ApiException replaced = assertThrows(ApiException.class,
                () -> refreshTokenService.rotate(oldSession));
        assertEquals(ErrorCode.AUTH_REFRESH_REUSED, replaced.getErrorCode());
        assertNotNull(refreshTokenService.rotate(replacement).refreshToken());
        assertNotNull(refreshTokenService.rotate(otherDevice).refreshToken());
    }

    @Test
    void logoutWithRotatedToken_revokesItsWholeSessionFamily() {
        User user = createUser("Str0ngPass!", true);
        String first = refreshTokenService.issue(user);
        String current = refreshTokenService.rotate(first).refreshToken();

        refreshTokenService.revoke(first);

        ApiException revoked = assertThrows(ApiException.class,
                () -> refreshTokenService.rotate(current));
        assertEquals(ErrorCode.AUTH_REFRESH_REUSED, revoked.getErrorCode());
    }

    @Test
    void logoutAll_revokesEveryDeviceSession() {
        User user = createUser("Str0ngPass!", true);
        String ios = refreshTokenService.issue(user,
                RefreshTokenContext.mobile("ios-device", "IOS", "1.0.0"));
        String android = refreshTokenService.issue(user,
                RefreshTokenContext.mobile("android-device", "ANDROID", "1.0.0"));

        refreshTokenService.revokeAllForUser(user.getId());

        assertEquals(ErrorCode.AUTH_REFRESH_REUSED,
                assertThrows(ApiException.class, () -> refreshTokenService.rotate(ios)).getErrorCode());
        assertEquals(ErrorCode.AUTH_REFRESH_REUSED,
                assertThrows(ApiException.class, () -> refreshTokenService.rotate(android)).getErrorCode());
    }

    @Test
    void refresh_garbageToken_rejected() {
        ApiException ex = assertThrows(ApiException.class, () -> refreshTokenService.rotate("not-a-real-token"));
        assertEquals(ErrorCode.AUTH_REFRESH_INVALID, ex.getErrorCode());
    }

    @Test
    void refresh_expiredToken_rejected() {
        User user = createUser("Str0ngPass!", true);
        String refreshToken = refreshTokenService.issue(user);
        jdbcTemplate.update(
                "UPDATE refresh_tokens SET expires_at = CURRENT_TIMESTAMP - INTERVAL '1 second' WHERE token_hash = ?",
                RefreshTokenService.hash(refreshToken));

        ApiException expired = assertThrows(ApiException.class,
                () -> refreshTokenService.rotate(refreshToken));
        assertEquals(ErrorCode.AUTH_REFRESH_EXPIRED, expired.getErrorCode());
    }

    // ─── Admin bootstrap gate ───────────────────────────────────────────────

    @Test
    void adminBootstrap_closedOnceAnAdminExists() {
        if (!adminPermissionService.hasAnyAdmin()) {
            AuthSession session = authService.adminRegister(bootstrapRequest());
            createdUserIds.add(session.body().getUserId());
            assertEquals(Role.ADMIN, session.body().getRole());
        }

        ApiException ex = assertThrows(ApiException.class, () -> authService.adminRegister(bootstrapRequest()));
        assertEquals(ErrorCode.AUTH_ADMIN_BOOTSTRAP_CLOSED, ex.getErrorCode());
    }

    private AdminRegisterRequest bootstrapRequest() {
        AdminRegisterRequest request = new AdminRegisterRequest();
        request.setFirstName("Boot");
        request.setLastName("Strap");
        request.setEmail("authtest-bootstrap-" + System.nanoTime() + "@example.com");
        request.setPassword("Str0ngPass!123");
        request.setPhone("+994701112233");
        return request;
    }
}
