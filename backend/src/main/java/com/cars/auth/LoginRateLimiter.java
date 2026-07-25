package com.cars.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory failed-login throttle keyed by email + client IP.
 */
@Component
public class LoginRateLimiter {

    private final Map<String, Deque<Instant>> failures = new ConcurrentHashMap<>();

    @Value("${app.login.max-failures:10}")
    private int maxFailures;

    @Value("${app.login.window-minutes:15}")
    private int windowMinutes;

    public boolean isBlocked(String email, String clientIp) {
        String key = key(email, clientIp);
        Deque<Instant> q = failures.get(key);
        if (q == null) return false;
        prune(q);
        return q.size() >= maxFailures;
    }

    public void recordFailure(String email, String clientIp) {
        String key = key(email, clientIp);
        Deque<Instant> q = failures.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            prune(q);
            q.addLast(Instant.now());
        }
    }

    public void clear(String email, String clientIp) {
        failures.remove(key(email, clientIp));
    }

    private void prune(Deque<Instant> q) {
        Instant cutoff = Instant.now().minusSeconds(windowMinutes * 60L);
        synchronized (q) {
            Iterator<Instant> it = q.iterator();
            while (it.hasNext()) {
                if (it.next().isBefore(cutoff)) it.remove();
                else break;
            }
        }
    }

    private static String key(String email, String clientIp) {
        String e = email == null ? "" : email.trim().toLowerCase();
        String ip = clientIp == null ? "" : clientIp.trim();
        return e + "|" + ip;
    }
}
