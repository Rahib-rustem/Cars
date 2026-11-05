package com.cars.customs;

import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.car.FuelType;
import com.cars.car.PriceCurrency;
import com.cars.content.FrontendRevalidateService;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.util.Objects;
import java.util.Optional;

/**
 * Fills a by-order listing's customs-duty snapshot from the government calculator, off the
 * request thread and outside any DB transaction: the listing save never waits on (or fails
 * because of) a slow/down government API, and no DB connection is held during the HTTP call.
 *
 * <p>The car is read, the API is called, then the result is written in a fresh short
 * transaction only if the listing is still by-order with the same inputs — a dealer edit
 * that lands mid-call has already queued its own recalculation, so a stale result is dropped
 * instead of overwriting it.
 */
@Component
@Slf4j
public class CustomsDutyRecalculator {

    private final CarRepository carRepository;
    private final CustomsDutyService customsDutyService;
    private final FrontendRevalidateService frontendRevalidateService;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate tx;

    public CustomsDutyRecalculator(CarRepository carRepository,
                                   CustomsDutyService customsDutyService,
                                   FrontendRevalidateService frontendRevalidateService,
                                   ObjectMapper objectMapper,
                                   PlatformTransactionManager transactionManager) {
        this.carRepository = carRepository;
        this.customsDutyService = customsDutyService;
        this.frontendRevalidateService = frontendRevalidateService;
        this.objectMapper = objectMapper;
        this.tx = new TransactionTemplate(transactionManager);
    }

    @Async
    public void recalculateAsync(Long carId) {
        recalculate(carId);
    }

    /** @return true when a fresh estimate was stored. */
    public boolean recalculate(Long carId) {
        if (!customsDutyService.isEnabled()) {
            return false;
        }
        Optional<Inputs> inputs = tx.execute(status -> carRepository.findById(carId)
                .filter(c -> Boolean.TRUE.equals(c.getAvailableByOrder()))
                .map(Inputs::of));
        if (inputs == null || inputs.isEmpty()) {
            return false;
        }
        Inputs in = inputs.get();
        Optional<CustomsDutyEstimate> estimate = customsDutyService.estimate(
                in.fuelType(), in.engineSize(), in.year(), in.price(), in.currency(), in.origin());
        if (estimate.isEmpty()) {
            log.warn("Customs duty estimate unavailable for car {} (fuel={}, engine={}, year={}) — left empty for a later retry",
                    carId, in.fuelType(), in.engineSize(), in.year());
            return false;
        }
        CustomsDutyEstimate est = estimate.get();
        Boolean stored = tx.execute(status -> carRepository.findById(carId)
                .filter(c -> Boolean.TRUE.equals(c.getAvailableByOrder()) && in.equals(Inputs.of(c)))
                .map(c -> {
                    c.setCustomsDutyEstimate(est.totalAzn());
                    c.setCustomsDutyBreakdown(objectMapper.valueToTree(est.lineItems()));
                    c.setCustomsDutyUsdCourse(est.usdCourse());
                    c.setCustomsDutyCalculatedAt(est.calculatedAt());
                    Car saved = carRepository.save(c);
                    if (saved.getStatus() == CarStatus.ACTIVE) {
                        frontendRevalidateService.revalidateCarListing(saved);
                    }
                    return true;
                })
                .orElse(false));
        if (!Boolean.TRUE.equals(stored)) {
            log.info("Customs duty result for car {} dropped — listing changed during the calculation", carId);
            return false;
        }
        return true;
    }

    private record Inputs(FuelType fuelType, Integer engineSize, Integer year, BigDecimal price, PriceCurrency currency,
                          CustomsOrigin origin) {
        static Inputs of(Car c) {
            return new Inputs(c.getFuelType(), c.getEngineSize(), c.getYear(),
                    c.getPrice() == null ? null : c.getPrice().stripTrailingZeros(), c.getPriceCurrency(),
                    CustomsOrigin.orDefault(c.getCustomsOrigin()));
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Inputs other
                    && fuelType == other.fuelType
                    && Objects.equals(engineSize, other.engineSize)
                    && Objects.equals(year, other.year)
                    && (price == null ? other.price == null : other.price != null && price.compareTo(other.price) == 0)
                    && currency == other.currency
                    && origin == other.origin;
        }

        @Override
        public int hashCode() {
            return Objects.hash(fuelType, engineSize, year, currency, origin);
        }
    }
}
