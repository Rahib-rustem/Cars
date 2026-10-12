package com.cars.media;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Deliberately reuses the default (shared, cached) Spring context instead of a distinct
 * {@code @SpringBootTest(properties = ...)} override: the full suite runs 700+ tests across
 * many classes, and each class that needs its own distinct property set forces Spring Test's
 * context cache to spin up a SEPARATE Testcontainers Postgres connection pool for it. Doing that
 * here hit Postgres's own connection ceiling ("sorry, too many clients already") during a full
 * `mvn test` run — a real, reproducible failure, not flakiness — so this overrides the limiter's
 * fields directly on the shared context's bean instead, same technique already used elsewhere in
 * this suite (e.g. MediaService.videoCompressEnabled in VideoCompressionIntegrationTest).
 */
@SpringBootTest
class MediaPresignRateLimiterTest {

    @Autowired private MediaPresignRateLimiter limiter;

    @BeforeEach
    void pinSmallQuota() {
        ReflectionTestUtils.setField(limiter, "max", 5);
        ReflectionTestUtils.setField(limiter, "windowMinutes", 60);
    }

    @AfterEach
    void restoreDefaults() {
        ReflectionTestUtils.setField(limiter, "max", 30);
        ReflectionTestUtils.setField(limiter, "windowMinutes", 60);
    }

    private Long freshUserId() {
        // Negative range keeps these well clear of any real/other-test user id.
        return -1_000_000L - ThreadLocalRandom.current().nextLong(1_000_000);
    }

    @Test
    void freshUser_notBlocked() {
        assertFalse(limiter.isBlocked(freshUserId()));
    }

    @Test
    void afterMaxPresigns_sameUserIsBlocked() {
        Long userId = freshUserId();
        for (int i = 0; i < 5; i++) {
            assertFalse(limiter.isBlocked(userId), "should not be blocked before reaching the cap (attempt " + (i + 1) + ")");
            limiter.recordPresign(userId);
        }
        assertTrue(limiter.isBlocked(userId));
    }

    @Test
    void differentUsers_haveIndependentBudgets() {
        Long userA = freshUserId();
        Long userB = freshUserId();
        for (int i = 0; i < 5; i++) {
            limiter.recordPresign(userA);
        }
        assertTrue(limiter.isBlocked(userA));
        assertFalse(limiter.isBlocked(userB));
    }
}
