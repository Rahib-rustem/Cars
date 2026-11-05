package com.cars.customs;

import com.cars.car.FuelType;
import com.cars.car.PriceCurrency;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

/**
 * Estimates Azerbaijan import duty for a car via the government calculator. Shared by the
 * dealer wizard preview, the public calculator page, server-side compute on listing save,
 * and the daily rate monitor — one code path so all four agree.
 *
 * <p>Absence ({@link Optional#empty()}) means "unknown" (missing input, unmapped fuel type,
 * government API down/rate-limited), never "zero duty".
 */
@Service
@Slf4j
public class CustomsDutyService {

    private final CustomsDutyGovApiClient client;
    private final boolean enabled;
    private final BigDecimal aznPerUsd;
    private final BigDecimal aznPerEur;
    private final Clock clock;

    @Autowired
    public CustomsDutyService(
            CustomsDutyGovApiClient client,
            @Value("${app.customs.enabled:false}") boolean enabled,
            // Same display rates the web uses (packages/shared/src/index.ts USD_AZN_RATE / EUR_AZN_RATE).
            @Value("${app.customs.azn-per-usd:1.7}") BigDecimal aznPerUsd,
            @Value("${app.customs.azn-per-eur:1.85}") BigDecimal aznPerEur) {
        this(client, enabled, aznPerUsd, aznPerEur, Clock.systemDefaultZone());
    }

    CustomsDutyService(CustomsDutyGovApiClient client, boolean enabled, BigDecimal aznPerUsd,
                       BigDecimal aznPerEur, Clock clock) {
        this.client = client;
        this.enabled = enabled;
        this.aznPerUsd = aznPerUsd;
        this.aznPerEur = aznPerEur;
        this.clock = clock;
    }

    public boolean isEnabled() {
        return enabled;
    }

    /**
     * The calculator endpoints' answer (web /api/customs/*, mobile /listings/customs-preview): the
     * estimate, or an error the caller can show — 503 when switched off or the government is down
     * (never a made-up number), 400 when a non-electric car has no engine size.
     */
    public CustomsDutyEstimate estimateOrFail(CustomsDutyRequest request) {
        if (!isEnabled()) {
            throw com.cars.common.ApiErrors.serviceUnavailable(com.cars.common.ErrorCode.CUSTOMS_CALCULATOR_DISABLED);
        }
        // Engine size is only optional for EVs — reject here so a missing field reads as the
        // caller's mistake (400), not as "government unavailable" (503).
        if (request.fuelType() != FuelType.ELECTRIC
                && (request.engineSize() == null || request.engineSize() <= 0)) {
            throw com.cars.common.ApiErrors.of(com.cars.common.ErrorCode.VALIDATION_REQUIRED,
                    org.springframework.http.HttpStatus.BAD_REQUEST, java.util.Map.of("field", "engineSize"));
        }
        return estimate(request.fuelType(), request.engineSize(), request.year(),
                        request.price(), request.priceCurrency(), request.origin())
                .orElseThrow(() -> com.cars.common.ApiErrors.serviceUnavailable(
                        com.cars.common.ErrorCode.CUSTOMS_CALCULATOR_UNAVAILABLE));
    }

    /** Listings: origin unknown → "other countries" (the import duty applies). */
    public Optional<CustomsDutyEstimate> estimate(FuelType fuelType, Integer engineSizeCc, Integer year,
                                                  BigDecimal price, PriceCurrency currency) {
        return estimate(fuelType, engineSizeCc, year, price, currency, CustomsOrigin.OTHER);
    }

    public Optional<CustomsDutyEstimate> estimate(FuelType fuelType, Integer engineSizeCc, Integer year,
                                                  BigDecimal price, PriceCurrency currency, CustomsOrigin origin) {
        if (!enabled) {
            return Optional.empty();
        }
        if (fuelType == null || year == null || price == null || price.signum() <= 0) {
            return Optional.empty();
        }
        // EVs have no displacement; the government form accepts 0 for them.
        int engineCc = engineSizeCc == null ? 0 : engineSizeCc;
        if (engineCc <= 0 && fuelType != FuelType.ELECTRIC) {
            return Optional.empty();
        }
        Optional<String> engineType = FuelTypeToEngineTypeMapper.map(fuelType);
        if (engineType.isEmpty()) {
            return Optional.empty();
        }
        LocalDate today = LocalDate.now(clock);
        String issueDate = IssueDateApproximator.approximate(year, today);
        BigDecimal priceUsd = toUsd(price, currency);
        return client.calculate(engineType.get(), engineCc, issueDate, priceUsd, CustomsOrigin.orDefault(origin))
                .map(gov -> new CustomsDutyEstimate(
                        gov.totalAzn(),
                        gov.customsValueAzn(),
                        gov.usdCourse(),
                        gov.lineItems(),
                        LocalDateTime.now(clock),
                        true));
    }

    BigDecimal toUsd(BigDecimal price, PriceCurrency currency) {
        PriceCurrency c = currency == null ? PriceCurrency.AZN : currency;
        return switch (c) {
            case USD -> price.setScale(2, RoundingMode.HALF_UP);
            case AZN -> price.divide(aznPerUsd, 2, RoundingMode.HALF_UP);
            case EUR -> price.multiply(aznPerEur).divide(aznPerUsd, 2, RoundingMode.HALF_UP);
        };
    }
}
