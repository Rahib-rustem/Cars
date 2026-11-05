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
        return customsDutyService.estimateOrFail(request);
    }

    @PostMapping("/calculate")
    public CustomsDutyEstimate calculate(@Valid @RequestBody CustomsDutyRequest request,
                                         HttpServletRequest httpRequest) {
        String clientIp = ClientIp.from(httpRequest);
        if (rateLimiter.isBlocked(clientIp)) {
            throw ApiErrors.tooManyRequests(ErrorCode.CUSTOMS_CALCULATOR_RATE_LIMIT);
        }
        rateLimiter.record(clientIp);
        return customsDutyService.estimateOrFail(request);
    }
}
