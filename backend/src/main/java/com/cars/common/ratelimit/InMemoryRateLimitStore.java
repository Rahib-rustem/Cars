package com.cars.common.ratelimit;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Process-local sliding window — default when Redis is not enabled.
 */
@Component
@ConditionalOnProperty(name = "app.redis.enabled", havingValue = "false", matchIfMissing = true)
public class InMemoryRateLimitStore implements RateLimitStore {

    private final Map<String, Deque<Instant>> windows = new ConcurrentHashMap<>();

    @Override
    public long getCount(String key, Duration window) {
        Deque<Instant> q = windows.get(key);
        if (q == null) return 0;
        synchronized (q) {
            prune(q, window);
            return q.size();
        }
    }

    @Override
    public long increment(String key, Duration window) {
        Deque<Instant> q = windows.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            prune(q, window);
            q.addLast(Instant.now());
            return q.size();
        }
    }

    @Override
    public void clear(String key) {
        windows.remove(key);
    }

    private static void prune(Deque<Instant> q, Duration window) {
        Instant cutoff = Instant.now().minus(window);
        Iterator<Instant> it = q.iterator();
        while (it.hasNext()) {
            if (it.next().isBefore(cutoff)) it.remove();
            else break;
        }
    }
}
