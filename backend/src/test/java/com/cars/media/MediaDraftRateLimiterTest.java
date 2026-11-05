package com.cars.media;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Same shared-context technique as MediaPresignRateLimiterTest — see its class comment. */
@SpringBootTest
class MediaDraftRateLimiterTest {

    @Autowired private MediaDraftRateLimiter limiter;

    @BeforeEach
    void pinSmallQuota() {
        ReflectionTestUtils.setField(limiter, "max", 5);
        ReflectionTestUtils.setField(limiter, "windowMinutes", 60);
    }

    @AfterEach
    void restoreDefaults() {
        ReflectionTestUtils.setField(limiter, "max", 60);
        ReflectionTestUtils.setField(limiter, "windowMinutes", 60);
    }

    private String freshIp() {
        // A real dotted-quad would collide across runs; a UUID-ish token is fine since the
        // limiter just treats the client IP as an opaque key.
        return "203.0.113." + (int) (Math.random() * 250) + "-" + UUID.randomUUID();
    }

    @Test
    void freshIp_notBlocked() {
        assertFalse(limiter.isBlocked(freshIp()));
    }

    @Test
    void afterMaxActivity_sameIpIsBlocked() {
        String ip = freshIp();
        for (int i = 0; i < 5; i++) {
            assertFalse(limiter.isBlocked(ip), "should not be blocked before reaching the cap (attempt " + (i + 1) + ")");
            limiter.recordActivity(ip);
        }
        assertTrue(limiter.isBlocked(ip));
    }

    @Test
    void differentIps_haveIndependentBudgets() {
        String ipA = freshIp();
        String ipB = freshIp();
        for (int i = 0; i < 5; i++) {
            limiter.recordActivity(ipA);
        }
        assertTrue(limiter.isBlocked(ipA));
        assertFalse(limiter.isBlocked(ipB));
    }
}
