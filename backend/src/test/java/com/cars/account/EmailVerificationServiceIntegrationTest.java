package com.cars.account;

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

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Full coverage for {@link EmailVerificationService} against a live database — the flow that
 * fills the gap docs/NOTIFICATIONS.md §4.1 flagged: {@code User.emailVerified} existed with no
 * code path that ever set it {@code true}.
 */
@SpringBootTest
class EmailVerificationServiceIntegrationTest {

    @Autowired private EmailVerificationService emailVerificationService;
    @Autowired private EmailVerificationRepository emailVerificationRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            User user = userRepository.findById(userId).orElse(null);
            if (user != null && user.getEmail() != null) {
                jdbcTemplate.update("DELETE FROM email_verification_codes WHERE email = ?", user.getEmail());
            }
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newUserWithRealEmail() {
        User user = userRepository.save(User.builder()
                .email("emailverify-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Verify")
                .lastName("Tester")
                .phone("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .emailVerified(false)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private User newUserWithPlaceholderEmail() {
        User user = userRepository.save(User.builder()
                .email("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)) + "@otp.placeholder")
                .password("")
                .firstName("Placeholder")
                .lastName("Tester")
                .phone("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    // ─── sendCode ───────────────────────────────────────────────────────────

    @Test
    void sendCode_realUnverifiedEmail_persistsHashedCode() {
        User user = newUserWithRealEmail();

        emailVerificationService.sendCode(user);

        long count = emailVerificationRepository.countRecentByEmail(user.getEmail(), LocalDateTime.now().minusMinutes(1));
        assertEquals(1, count);
    }

    @Test
    void sendCode_placeholderEmail_throwsNoEmail() {
        User user = newUserWithPlaceholderEmail();

        ApiException ex = assertThrows(ApiException.class, () -> emailVerificationService.sendCode(user));

        assertEquals(ErrorCode.EMAIL_VERIFICATION_NO_EMAIL, ex.getErrorCode());
    }

    @Test
    void sendCode_alreadyVerifiedEmail_throwsAlreadyVerified() {
        User user = newUserWithRealEmail();
        user.setEmailVerified(true);
        userRepository.save(user);

        ApiException ex = assertThrows(ApiException.class, () -> emailVerificationService.sendCode(user));

        assertEquals(ErrorCode.EMAIL_VERIFICATION_ALREADY_VERIFIED, ex.getErrorCode());
    }

    @Test
    void sendCode_fourthRequestWithinTenMinutes_throwsRateLimit() {
        User user = newUserWithRealEmail();
        emailVerificationService.sendCode(user);
        emailVerificationService.sendCode(user);
        emailVerificationService.sendCode(user);

        ApiException ex = assertThrows(ApiException.class, () -> emailVerificationService.sendCode(user));

        assertEquals(ErrorCode.EMAIL_VERIFICATION_RATE_LIMIT, ex.getErrorCode());
    }

    // ─── verifyCode ─────────────────────────────────────────────────────────

    @Test
    void verifyCode_correctCode_marksVerifiedAndReturnsFreshUser() {
        User user = newUserWithRealEmail();
        String rawCode = insertKnownCode(user.getEmail());

        User updated = emailVerificationService.verifyCode(user, rawCode);

        assertTrue(updated.getEmailVerified());
        assertTrue(userRepository.findById(user.getId()).orElseThrow().getEmailVerified());
    }

    @Test
    void verifyCode_wrongCode_throwsInvalidAndDoesNotVerify() {
        User user = newUserWithRealEmail();
        insertKnownCode(user.getEmail());

        ApiException ex = assertThrows(ApiException.class,
                () -> emailVerificationService.verifyCode(user, "000000"));

        assertEquals(ErrorCode.EMAIL_VERIFICATION_INVALID, ex.getErrorCode());
        assertFalse(userRepository.findById(user.getId()).orElseThrow().getEmailVerified());
    }

    @Test
    void verifyCode_noCodeEverSent_throwsExpired() {
        User user = newUserWithRealEmail();

        ApiException ex = assertThrows(ApiException.class,
                () -> emailVerificationService.verifyCode(user, "123456"));

        assertEquals(ErrorCode.EMAIL_VERIFICATION_EXPIRED, ex.getErrorCode());
    }

    @Test
    void verifyCode_expiredCode_throwsExpired() {
        User user = newUserWithRealEmail();
        String rawCode = insertKnownCode(user.getEmail());
        jdbcTemplate.update("UPDATE email_verification_codes SET expires_at = ? WHERE email = ?",
                LocalDateTime.now().minusMinutes(1), user.getEmail());

        ApiException ex = assertThrows(ApiException.class,
                () -> emailVerificationService.verifyCode(user, rawCode));

        assertEquals(ErrorCode.EMAIL_VERIFICATION_EXPIRED, ex.getErrorCode());
    }

    @Test
    void verifyCode_placeholderEmail_throwsNoEmail() {
        User user = newUserWithPlaceholderEmail();

        ApiException ex = assertThrows(ApiException.class,
                () -> emailVerificationService.verifyCode(user, "123456"));

        assertEquals(ErrorCode.EMAIL_VERIFICATION_NO_EMAIL, ex.getErrorCode());
    }

    @Test
    void verifyCode_alreadyVerified_throwsAlreadyVerified() {
        User user = newUserWithRealEmail();
        user.setEmailVerified(true);
        userRepository.save(user);

        ApiException ex = assertThrows(ApiException.class,
                () -> emailVerificationService.verifyCode(user, "123456"));

        assertEquals(ErrorCode.EMAIL_VERIFICATION_ALREADY_VERIFIED, ex.getErrorCode());
    }

    @Test
    void verifyCode_repeatedWrongAttempts_eventuallyThrowsLimitExceeded() {
        User user = newUserWithRealEmail();
        insertKnownCode(user.getEmail());

        // app.email-verification.max-attempts default is 5.
        for (int i = 0; i < 5; i++) {
            assertThrows(ApiException.class, () -> emailVerificationService.verifyCode(user, "000000"));
        }

        ApiException ex = assertThrows(ApiException.class,
                () -> emailVerificationService.verifyCode(user, "000000"));
        assertEquals(ErrorCode.EMAIL_VERIFICATION_LIMIT_EXCEEDED, ex.getErrorCode());
    }

    /** Inserts a code row directly (bypassing sendCode's rate limit) with a known raw code, by
     * hashing it the same way the service does. Returns the raw code so the test can "type" it. */
    private String insertKnownCode(String email) {
        String rawCode = "482913";
        String hashed = com.cars.auth.RefreshTokenService.hash(rawCode);
        jdbcTemplate.update(
                "INSERT INTO email_verification_codes (email, code, expires_at, attempts, used, created_at) "
                        + "VALUES (?, ?, ?, 0, false, ?)",
                email, hashed, LocalDateTime.now().plusMinutes(15), LocalDateTime.now());
        return rawCode;
    }
}
