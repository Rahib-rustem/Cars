package com.cars.car;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(properties = "app.car-view.dedupe-window-minutes=15")
class ViewCountRateLimiterTest {

    @Autowired private ViewCountRateLimiter limiter;

    private static final AtomicLong CAR_ID_SEQ = new AtomicLong(1);

    private String freshIp() {
        String hex = UUID.randomUUID().toString().replace("-", "");
        return String.join(":",
                hex.substring(0, 4),
                hex.substring(4, 8),
                hex.substring(8, 12),
                hex.substring(12, 16),
                hex.substring(16, 20),
                hex.substring(20, 24),
                hex.substring(24, 28),
                hex.substring(28, 32));
    }

    private Long freshCarId() {
        return CAR_ID_SEQ.getAndIncrement();
    }

    @Test
    void freshIpAndCar_notDuplicate() {
        assertFalse(limiter.isDuplicate(freshCarId(), freshIp()));
    }

    @Test
    void afterRecording_sameIpSameCarIsDuplicate() {
        Long carId = freshCarId();
        String ip = freshIp();

        assertFalse(limiter.isDuplicate(carId, ip));
        limiter.recordViewed(carId, ip);

        assertTrue(limiter.isDuplicate(carId, ip));
    }

    @Test
    void sameIp_differentCars_haveIndependentBudgets() {
        String ip = freshIp();
        Long carA = freshCarId();
        Long carB = freshCarId();

        limiter.recordViewed(carA, ip);

        assertTrue(limiter.isDuplicate(carA, ip));
        assertFalse(limiter.isDuplicate(carB, ip), "a view of a different listing must not be deduped");
    }

    @Test
    void differentIps_sameCar_haveIndependentBudgets() {
        Long carId = freshCarId();
        String ipA = freshIp();
        String ipB = freshIp();

        limiter.recordViewed(carId, ipA);

        assertTrue(limiter.isDuplicate(carId, ipA));
        assertFalse(limiter.isDuplicate(carId, ipB), "a second visitor's view of the same listing must not be deduped");
    }
}
