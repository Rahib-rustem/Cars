package com.cars.common.ratelimit;

import java.time.Duration;

/**
 * Shared counter store for auth throttles.
 * Redis when {@code app.redis.enabled=true}, otherwise in-memory (single instance).
 */
public interface RateLimitStore {

    /** Events recorded in the current window. */
    long getCount(String key, Duration window);

    /** Record one event; returns count after recording. */
    long increment(String key, Duration window);

    void clear(String key);
}
