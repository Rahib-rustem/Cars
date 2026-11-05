package com.cars.auth;

import com.cars.common.ratelimit.InMemoryRateLimitStore;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** The two in-process limiters of the auth domain (FLOW.md §5) against the in-memory store. */
class AuthRateLimiterTest {

    private static OtpIpRateLimiter otpLimiter(int max) {
        OtpIpRateLimiter limiter = new OtpIpRateLimiter(new InMemoryRateLimitStore());
        ReflectionTestUtils.setField(limiter, "maxSends", max);
        ReflectionTestUtils.setField(limiter, "windowMinutes", 10);
        return limiter;
    }

    private static LoginRateLimiter loginLimiter(int max) {
        LoginRateLimiter limiter = new LoginRateLimiter(new InMemoryRateLimitStore());
        ReflectionTestUtils.setField(limiter, "maxFailures", max);
        ReflectionTestUtils.setField(limiter, "windowMinutes", 15);
        return limiter;
    }

    @Test
    void otpIp_blocksAtTheConfiguredCount_perIp() {
        OtpIpRateLimiter limiter = otpLimiter(3);
        for (int i = 0; i < 3; i++) {
            assertFalse(limiter.isBlocked("5.5.5.5"));
            limiter.recordSend("5.5.5.5");
        }
        assertTrue(limiter.isBlocked("5.5.5.5"));
        assertTrue(limiter.isBlocked(" 5.5.5.5 "), "key is trimmed");
        assertFalse(limiter.isBlocked("6.6.6.6"));
    }

    @Test
    void otpIp_unknownIp_sharesOneEmptyKeyBucket() {
        OtpIpRateLimiter limiter = otpLimiter(1);
        limiter.recordSend(null);
        assertTrue(limiter.isBlocked(""), "null and blank IP land in the same bucket");
    }

    @Test
    void login_blocksByEmail_caseInsensitive_orByIp() {
        LoginRateLimiter limiter = loginLimiter(2);
        limiter.recordFailure("Admin@Avtoline.az", "1.1.1.1");
        limiter.recordFailure("admin@avtoline.az", "2.2.2.2");
        assertTrue(limiter.isBlocked("ADMIN@avtoline.az", "3.3.3.3"), "email bucket ignores case");

        LoginRateLimiter byIp = loginLimiter(2);
        byIp.recordFailure("a@x.az", "9.9.9.9");
        byIp.recordFailure("b@x.az", "9.9.9.9");
        assertTrue(byIp.isBlocked("c@x.az", "9.9.9.9"), "password spraying from one IP is blocked");
        assertFalse(byIp.isBlocked("c@x.az", "8.8.8.8"));
    }

    @Test
    void login_successClearsTheEmailButNotTheIpCounter() {
        LoginRateLimiter limiter = loginLimiter(2);
        limiter.recordFailure("a@x.az", "9.9.9.9");
        limiter.recordFailure("b@x.az", "9.9.9.9");
        limiter.clear("a@x.az", "9.9.9.9");
        assertTrue(limiter.isBlocked("a@x.az", "9.9.9.9"), "IP counter survives one success");
        assertFalse(limiter.isBlocked("a@x.az", "7.7.7.7"));
    }
}
