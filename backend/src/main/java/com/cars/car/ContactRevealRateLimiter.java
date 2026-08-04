package com.cars.car;

import com.cars.common.ratelimit.RateLimitStore;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Caps how many seller phone numbers a single IP can reveal in a window — the actual barrier
 * against bulk contact-harvesting scripts (masking the number in list/detail responses is what
 * stops a *passive* scrape; this stops someone looping the reveal endpoint itself). Generous
 * enough that no real person browsing listings would ever hit it.
 */
@Component
@RequiredArgsConstructor
public class ContactRevealRateLimiter {

    private static final String KEY_PREFIX = "rl:contact-reveal-ip:";

    private final RateLimitStore store;

    @Value("${app.contact-reveal.ip-max:30}")
    private int max;

    @Value("${app.contact-reveal.ip-window-minutes:10}")
    private int windowMinutes;

    public boolean isBlocked(String clientIp) {
        return store.getCount(key(clientIp), window()) >= max;
    }

    public void recordReveal(String clientIp) {
        store.increment(key(clientIp), window());
    }

    private Duration window() {
        return Duration.ofMinutes(windowMinutes);
    }

    private static String key(String clientIp) {
        String ip = clientIp == null ? "" : clientIp.trim();
        return KEY_PREFIX + ip;
    }
}
