package com.cars.common.ratelimit;

import org.springframework.data.redis.core.StringRedisTemplate;

import java.time.Duration;
import java.util.concurrent.TimeUnit;

/**
 * Fixed-window counters in Redis — shared across API instances.
 */
public class RedisRateLimitStore implements RateLimitStore {

    private final StringRedisTemplate redis;

    public RedisRateLimitStore(StringRedisTemplate redis) {
        this.redis = redis;
    }

    @Override
    public long getCount(String key, Duration window) {
        String raw = redis.opsForValue().get(key);
        if (raw == null || raw.isBlank()) return 0;
        try {
            return Long.parseLong(raw);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    @Override
    public long increment(String key, Duration window) {
        Long count = redis.opsForValue().increment(key);
        if (count != null && count == 1L) {
            redis.expire(key, window.toSeconds(), TimeUnit.SECONDS);
        }
        return count == null ? 0 : count;
    }

    @Override
    public void clear(String key) {
        redis.delete(key);
    }
}
