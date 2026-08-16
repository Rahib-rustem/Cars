package com.cars.mobile;

import com.cars.car.CarResponse;
import com.cars.car.CarStatus;
import com.cars.car.MileageUnit;
import com.cars.car.PriceCurrency;

import java.math.BigDecimal;

/** Slim mirror of the handful of {@link CarResponse} fields the web dashboard's recent-listings row renders. */
public record MobileDashboardListingResponse(
        Long id,
        String make,
        String model,
        Integer year,
        BigDecimal price,
        PriceCurrency priceCurrency,
        Integer mileage,
        MileageUnit mileageUnit,
        CarStatus status,
        String primaryImageUrl
) {
    public static MobileDashboardListingResponse from(CarResponse source) {
        return new MobileDashboardListingResponse(
                source.getId(),
                source.getMake(),
                source.getModel(),
                source.getYear(),
                source.getPrice(),
                source.getPriceCurrency(),
                source.getMileage(),
                source.getMileageUnit(),
                source.getStatus(),
                source.getPrimaryImageUrl()
        );
    }
}
