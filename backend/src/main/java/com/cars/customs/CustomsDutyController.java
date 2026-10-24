package com.cars.customs;

import com.cars.common.ApiErrors;
import com.cars.common.ClientIp;
import com.cars.common.ErrorCode;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Two doors to the same estimate:
 * <ul>
 *   <li>{@code /preview} — dealers filling in a by-order listing (auth enforced in SecurityConfig).
 *       Display-only: the figure saved on the listing is recomputed server-side after commit,
 *       never taken from this response.</li>
 *   <li>{@code /calculate} — the public calculator page, anonymous, per-IP throttled.</li>
 * </ul>
 * Both answer 503 rather than a made-up number when the government API can't be reached.
 */
@RestController
@RequestMapping("/api/customs")
@RequiredArgsConstructor
public class CustomsDutyController {

    private final CustomsDutyService customsDutyService;
    private final CustomsCalculatorRateLimiter rateLimiter;

    @PostMapping("/preview")
    public CustomsDutyEstimate preview(@Valid @RequestBody CustomsDutyRequest request) {
        return estimateOrFail(request);
    }

    @PostMapping("/calculate")
    public CustomsDutyEstimate calculate(@Valid @RequestBody CustomsDutyRequest request,
                                         HttpServletRequest httpRequest) {
        String clientIp = ClientIp.from(httpRequest);
        if (rateLimiter.isBlocked(clientIp)) {
            throw ApiErrors.tooManyRequests(ErrorCode.CUSTOMS_CALCULATOR_RATE_LIMIT);
        }
        rateLimiter.record(clientIp);
        return estimateOrFail(request);
    }

    private CustomsDutyEstimate estimateOrFail(CustomsDutyRequest request) {
        if (!customsDutyService.isEnabled()) {
            throw ApiErrors.serviceUnavailable(ErrorCode.CUSTOMS_CALCULATOR_DISABLED);
        }
        // Engine size is only optional for EVs — reject here so a missing field reads as the
        // caller's mistake (400), not as "government unavailable" (503).
        if (request.fuelType() != com.cars.car.FuelType.ELECTRIC
                && (request.engineSize() == null || request.engineSize() <= 0)) {
            throw ApiErrors.of(ErrorCode.VALIDATION_REQUIRED, org.springframework.http.HttpStatus.BAD_REQUEST,
                    java.util.Map.of("field", "engineSize"));
        }
        return customsDutyService.estimate(request.fuelType(), request.engineSize(), request.year(),
                        request.price(), request.priceCurrency(), request.origin())
                .orElseThrow(() -> ApiErrors.serviceUnavailable(ErrorCode.CUSTOMS_CALCULATOR_UNAVAILABLE));
    }
}
