package com.cars.media;

import com.cars.common.ratelimit.RateLimitStore;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Caps how many presigned upload URLs a single user can request per hour — bounds how FAST
 * storage can pile up from repeated max-size uploads that are never attached to a listing (the
 * orphan-cleanup sweep bounds how LONG an abandoned one sits around; this bounds the burst rate
 * in between sweeps). Generous enough that creating one real listing (up to 25 photos + 1 video
 * = 26 presigns) never comes close to the default limit.
 */
@Component
@RequiredArgsConstructor
public class MediaPresignRateLimiter {

    private static final String KEY_PREFIX = "rl:media-presign-user:";

    private final RateLimitStore store;

    @Value("${app.media.presign.user-max:30}")
    private int max;

    @Value("${app.media.presign.user-window-minutes:60}")
    private int windowMinutes;

    public boolean isBlocked(Long userId) {
        return store.getCount(key(userId), window()) >= max;
    }

    public void recordPresign(Long userId) {
        store.increment(key(userId), window());
    }

    private Duration window() {
        return Duration.ofMinutes(windowMinutes);
    }

    private static String key(Long userId) {
        return KEY_PREFIX + userId;
    }
}
