package com.cars.auth;

import com.cars.common.ratelimit.RateLimitStore;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Failed-login throttle keyed by email + client IP.
 * Backed by Redis when enabled, otherwise in-memory.
 */
@Component
@RequiredArgsConstructor
public class LoginRateLimiter {

    private static final String KEY_PREFIX = "rl:login:";

    private final RateLimitStore store;

    @Value("${app.login.max-failures:10}")
    private int maxFailures;

    @Value("${app.login.window-minutes:15}")
    private int windowMinutes;

    public boolean isBlocked(String email, String clientIp) {
        return store.getCount(key(email, clientIp), window()) >= maxFailures;
    }

    public void recordFailure(String email, String clientIp) {
        store.increment(key(email, clientIp), window());
    }

    public void clear(String email, String clientIp) {
        store.clear(key(email, clientIp));
    }

    private Duration window() {
        return Duration.ofMinutes(windowMinutes);
    }

    private static String key(String email, String clientIp) {
        String e = email == null ? "" : email.trim().toLowerCase();
        String ip = clientIp == null ? "" : clientIp.trim();
        return KEY_PREFIX + e + "|" + ip;
    }
}
