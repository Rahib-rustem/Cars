package com.cars.car;

import com.cars.common.ApiErrors;
import com.cars.common.ClientIp;
import com.cars.common.ErrorCode;
import com.cars.user.User;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/** Applies the shared anti-harvesting policy before exposing a listing phone. */
@Service
@RequiredArgsConstructor
public class ContactPhoneRevealService {

    private final CarService carService;
    private final ContactRevealRateLimiter rateLimiter;

    public String reveal(Long listingId, User viewer, HttpServletRequest request) {
        String clientIp = ClientIp.from(request);
        if (rateLimiter.isBlocked(clientIp)) {
            throw ApiErrors.tooManyRequests(ErrorCode.CONTACT_REVEAL_RATE_LIMIT);
        }
        String phone = carService.revealContactPhone(listingId, viewer);
        rateLimiter.recordReveal(clientIp);
        return phone == null ? "" : phone;
    }
}
