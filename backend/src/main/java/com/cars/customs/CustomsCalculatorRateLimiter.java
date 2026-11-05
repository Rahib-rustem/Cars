package com.cars.customs;

import com.cars.common.ratelimit.RateLimitStore;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Per-IP cap on the anonymous calculator. Each call is a request to the government's own
 * rate-limited endpoint, so a looping script against us would get our server address
 * throttled for everyone (including dealers' listing estimates). Generous for a human
 * trying a handful of scenarios.
 */
@Component
@RequiredArgsConstructor
public class CustomsCalculatorRateLimiter {

    private static final String KEY_PREFIX = "rl:customs-calc-ip:";

    private final RateLimitStore store;

    @Value("${app.customs.public-rate.ip-max:20}")
    private int max;

    @Value("${app.customs.public-rate.ip-window-minutes:10}")
    private int windowMinutes;

    public boolean isBlocked(String clientIp) {
        return store.getCount(key(clientIp), window()) >= max;
    }

    public void record(String clientIp) {
        store.increment(key(clientIp), window());
    }

    private Duration window() {
        return Duration.ofMinutes(windowMinutes);
    }

    private static String key(String clientIp) {
        return KEY_PREFIX + (clientIp == null ? "" : clientIp.trim());
    }
}
