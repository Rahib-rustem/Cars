package com.cars.car;

import com.cars.common.ratelimit.RateLimitStore;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Caps view-count inflation on the client-fired beacon ({@code POST /cars/{id}/view}) — dedupes
 * by (IP, listing) pair rather than a flat per-IP budget, so a script looping one listing's
 * beacon is blocked while a real visitor browsing many different listings back-to-back never
 * trips it.
 */
@Component
@RequiredArgsConstructor
public class ViewCountRateLimiter {

    private static final String KEY_PREFIX = "rl:car-view:";

    private final RateLimitStore store;

    @Value("${app.car-view.dedupe-window-minutes:15}")
    private int windowMinutes;

    /** True if this IP has already had a counted view of this listing within the window. */
    public boolean isDuplicate(Long carId, String clientIp) {
        return store.getCount(key(carId, clientIp), window()) > 0;
    }

    public void recordViewed(Long carId, String clientIp) {
        store.increment(key(carId, clientIp), window());
    }

    private Duration window() {
        return Duration.ofMinutes(windowMinutes);
    }

    private static String key(Long carId, String clientIp) {
        String ip = clientIp == null ? "" : clientIp.trim();
        return KEY_PREFIX + carId + ":" + ip;
    }
}
