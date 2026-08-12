package com.cars.car;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(properties = "app.contact-reveal.ip-max=30")
class ContactRevealRateLimiterTest {

    @Autowired private ContactRevealRateLimiter limiter;

    private String freshIp() {
        String hex = UUID.randomUUID().toString().replace("-", "");
        return String.join(":",
                hex.substring(0, 4),
                hex.substring(4, 8),
                hex.substring(8, 12),
                hex.substring(12, 16),
                hex.substring(16, 20),
                hex.substring(20, 24),
                hex.substring(24, 28),
                hex.substring(28, 32));
    }

    @Test
    void freshIp_notBlocked() {
        assertFalse(limiter.isBlocked(freshIp()));
    }

    @Test
    void afterMaxReveals_sameIpIsBlocked() {
        String ip = freshIp();
        // Default app.contact-reveal.ip-max is 30 — drain it, then confirm the next one blocks.
        for (int i = 0; i < 30; i++) {
            assertFalse(limiter.isBlocked(ip), "should not be blocked before reaching the cap (attempt " + (i + 1) + ")");
            limiter.recordReveal(ip);
        }
        assertTrue(limiter.isBlocked(ip));
    }

    @Test
    void differentIps_haveIndependentBudgets() {
        String ipA = freshIp();
        String ipB = freshIp();
        for (int i = 0; i < 30; i++) {
            limiter.recordReveal(ipA);
        }
        assertTrue(limiter.isBlocked(ipA));
        assertFalse(limiter.isBlocked(ipB));
    }
}
