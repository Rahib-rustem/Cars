package com.cars.notification;

import com.cars.auth.RefreshTokenService;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.common.ratelimit.RateLimitStore;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
@RequiredArgsConstructor
public class MobileDeviceRateLimiter {

    private final RateLimitStore store;

    @Value("${app.mobile.device-rate.user-max:30}") private int userMax;
    @Value("${app.mobile.device-rate.device-max:10}") private int deviceMax;
    @Value("${app.mobile.device-rate.ip-max:60}") private int ipMax;
    @Value("${app.mobile.device-rate.window-minutes:10}") private int windowMinutes;

    public void checkAndRecord(Long userId, String deviceId, String clientIp) {
        Duration window = Duration.ofMinutes(windowMinutes);
        long userCount = store.increment("rl:mobile-device:user:" + userId, window);
        long deviceCount = store.increment("rl:mobile-device:device:" + hashKey(deviceId), window);
        long ipCount = store.increment("rl:mobile-device:ip:" + hashKey(clientIp), window);
        if (userCount > userMax || deviceCount > deviceMax || ipCount > ipMax) {
            throw ApiErrors.tooManyRequests(ErrorCode.MOBILE_DEVICE_RATE_LIMIT);
        }
    }

    private static String hashKey(String value) {
        return RefreshTokenService.hash(value == null ? "" : value.trim());
    }
}
