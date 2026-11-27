package com.cars.ai;

import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.car.PriceAssessmentRequest;
import com.cars.car.PriceCurrency;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
@RequiredArgsConstructor
public class PriceOutlierService {

    private static final long MIN_COMPARABLES = 5;
    private static final BigDecimal STANDARD_LOWER_RATIO = new BigDecimal("0.35");
    private static final BigDecimal DAMAGED_LOWER_RATIO = new BigDecimal("0.10");
    private static final BigDecimal UPPER_RATIO = new BigDecimal("3.00");

    private final CarRepository carRepository;

    public PriceOutlierAssessment assess(Car car) {
        if (car.getPrice() == null || car.getPrice().signum() <= 0
                || car.getMake() == null || car.getModel() == null
                || car.getYear() == null || car.getCondition() == null) {
            return PriceOutlierAssessment.notAvailable();
        }

        PriceCurrency currency = car.getPriceCurrency() == null ? PriceCurrency.AZN : car.getPriceCurrency();
        String condition = car.getCondition().name();
        long comparableCount = carRepository.countPriceComparables(
                car.getMake(), car.getModel(), car.getYear(), condition, currency.name(), car.getLocation(), car.getId()
        );
        // Regional data is preferred; a small market falls back to nationwide
        // comparisons rather than producing a misleading signal from too few listings.
        String location = car.getLocation();
        if (comparableCount < MIN_COMPARABLES) {
            location = null;
            comparableCount = carRepository.countPriceComparables(
                    car.getMake(), car.getModel(), car.getYear(), condition, currency.name(), null, car.getId()
            );
            if (comparableCount < MIN_COMPARABLES) {
                return PriceOutlierAssessment.notAvailable();
            }
        }

        BigDecimal median = carRepository.findMedianPrice(
                car.getMake(), car.getModel(), car.getYear(), condition, currency.name(), location, car.getId()
        ).orElse(null);
        if (median == null || median.signum() <= 0) {
            return PriceOutlierAssessment.notAvailable();
        }

        boolean damagedOrParts = Boolean.TRUE.equals(car.getHasHit())
                || Boolean.TRUE.equals(car.getPainted())
                || Boolean.TRUE.equals(car.getForParts());
        BigDecimal lowerRatio = damagedOrParts ? DAMAGED_LOWER_RATIO : STANDARD_LOWER_RATIO;
        BigDecimal lowerBound = median.multiply(lowerRatio).setScale(0, RoundingMode.HALF_UP);
        BigDecimal upperBound = median.multiply(UPPER_RATIO).setScale(0, RoundingMode.HALF_UP);
        boolean outlier = car.getPrice().compareTo(lowerBound) < 0 || car.getPrice().compareTo(upperBound) > 0;

        return new PriceOutlierAssessment(
                true, outlier, comparableCount, median, lowerBound, upperBound, currency, damagedOrParts
        );
    }

    public PriceOutlierAssessment assess(PriceAssessmentRequest request) {
        return assess(Car.builder()
                .make(request.make())
                .model(request.model())
                .year(request.year())
                .condition(request.condition())
                .price(request.price())
                .priceCurrency(request.priceCurrency() == null ? PriceCurrency.AZN : request.priceCurrency())
                .location(request.location())
                .hasHit(Boolean.TRUE.equals(request.hasHit()))
                .painted(Boolean.TRUE.equals(request.painted()))
                .forParts(Boolean.TRUE.equals(request.forParts()))
                .build());
    }

    public record PriceOutlierAssessment(
            boolean available,
            boolean outlier,
            long comparableCount,
            BigDecimal median,
            BigDecimal lowerBound,
            BigDecimal upperBound,
            PriceCurrency currency,
            boolean relaxedForCondition
    ) {
        static PriceOutlierAssessment notAvailable() {
            return new PriceOutlierAssessment(false, false, 0, null, null, null, null, false);
        }

        public String moderationNote() {
            return "PRICE_OUTLIER: median=" + medianSafe()
                    + ", expectedRange=" + lowerBound + "-" + upperBound + " " + currency
                    + ", comparables=" + comparableCount
                    + (relaxedForCondition ? ", conditionRelaxed=true" : "");
        }

        private String medianSafe() {
            return median == null ? "n/a" : median.toPlainString();
        }
    }
}
