package com.cars.notification;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.common.ratelimit.RateLimitStore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MobileDeviceRateLimiterTest {

    @Mock private RateLimitStore store;
    private MobileDeviceRateLimiter limiter;

    @BeforeEach
    void setUp() {
        limiter = new MobileDeviceRateLimiter(store);
        ReflectionTestUtils.setField(limiter, "userMax", 3);
        ReflectionTestUtils.setField(limiter, "deviceMax", 2);
        ReflectionTestUtils.setField(limiter, "ipMax", 4);
        ReflectionTestUtils.setField(limiter, "windowMinutes", 10);
    }

    @Test
    void blocksWhenDeviceDimensionExceedsLimit() {
        when(store.increment(argThat(key -> key != null && key.startsWith("rl:mobile-device:user:")), any())).thenReturn(1L);
        when(store.increment(argThat(key -> key != null && key.startsWith("rl:mobile-device:device:")), any())).thenReturn(3L);
        when(store.increment(argThat(key -> key != null && key.startsWith("rl:mobile-device:ip:")), any())).thenReturn(1L);

        ApiException error = assertThrows(ApiException.class,
                () -> limiter.checkAndRecord(7L, "device-a", "192.0.2.10"));
        assertEquals(ErrorCode.MOBILE_DEVICE_RATE_LIMIT, error.getErrorCode());
    }

    @Test
    void blocksWhenUserOrIpDimensionExceedsLimit() {
        when(store.increment(argThat(key -> key != null && key.startsWith("rl:mobile-device:user:")), any())).thenReturn(4L);
        when(store.increment(argThat(key -> key != null && key.startsWith("rl:mobile-device:device:")), any())).thenReturn(1L);
        when(store.increment(argThat(key -> key != null && key.startsWith("rl:mobile-device:ip:")), any())).thenReturn(5L);

        assertThrows(ApiException.class,
                () -> limiter.checkAndRecord(7L, "device-a", "192.0.2.10"));
    }
}
