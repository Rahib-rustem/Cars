package com.cars.auth;

import com.cars.common.ratelimit.RateLimitStore;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Failed-login throttle keyed by email (primary) and separately by IP.
 * Backed by Redis when enabled, otherwise in-memory.
 */
@Component
@RequiredArgsConstructor
public class LoginRateLimiter {

    private static final String KEY_PREFIX_EMAIL = "rl:login:email:";
    private static final String KEY_PREFIX_IP = "rl:login:ip:";

    private final RateLimitStore store;

    @Value("${app.login.max-failures:10}")
    private int maxFailures;

    @Value("${app.login.window-minutes:15}")
    private int windowMinutes;

    public boolean isBlocked(String email, String clientIp) {
        Duration window = window();
        return store.getCount(emailKey(email), window) >= maxFailures
                || store.getCount(ipKey(clientIp), window) >= maxFailures;
    }

    public void recordFailure(String email, String clientIp) {
        Duration window = window();
        store.increment(emailKey(email), window);
        store.increment(ipKey(clientIp), window);
    }

    public void clear(String email, String clientIp) {
        store.clear(emailKey(email));
        // Keep IP counter — clearing email alone is enough for the successful user.
    }

    private Duration window() {
        return Duration.ofMinutes(windowMinutes);
    }

    private static String emailKey(String email) {
        String e = email == null ? "" : email.trim().toLowerCase();
        return KEY_PREFIX_EMAIL + e;
    }

    private static String ipKey(String clientIp) {
        String ip = clientIp == null ? "" : clientIp.trim();
        return KEY_PREFIX_IP + ip;
    }
}
