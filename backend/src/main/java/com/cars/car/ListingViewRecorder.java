package com.cars.car;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * One rule for counting a listing view, shared by the web beacon (POST /api/cars/{id}/view) and the
 * mobile app (POST /api/mobile/v1/catalog/listings/{id}/view): a view counts once per (IP, listing)
 * within {@link ViewCountRateLimiter}'s window, and only for a publicly visible listing
 * ({@link CarService#recordView}). Before 2026-10-24 only the web counted — a listing opened in the
 * app never reached the dealer's view statistics.
 */
@Component
@RequiredArgsConstructor
public class ListingViewRecorder {

    private final CarService carService;
    private final ViewCountRateLimiter viewCountRateLimiter;

    public void record(Long carId, HttpServletRequest request) {
        String clientIp = com.cars.common.ClientIp.from(request);
        if (!viewCountRateLimiter.isDuplicate(carId, clientIp)) {
            carService.recordView(carId);
            viewCountRateLimiter.recordViewed(carId, clientIp);
        }
    }
}
