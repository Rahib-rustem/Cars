package com.cars.auth;

import com.cars.common.ratelimit.RateLimitStore;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Caps OTP send attempts per client IP (phone DB limit remains in OtpService).
 */
@Component
@RequiredArgsConstructor
public class OtpIpRateLimiter {

    private static final String KEY_PREFIX = "rl:otp-ip:";

    private final RateLimitStore store;

    @Value("${app.otp.ip-max-sends:10}")
    private int maxSends;

    @Value("${app.otp.ip-window-minutes:10}")
    private int windowMinutes;

    public boolean isBlocked(String clientIp) {
        return store.getCount(key(clientIp), window()) >= maxSends;
    }

    public void recordSend(String clientIp) {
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
