package com.cars.mobile;

import com.cars.car.CarResponse;
import com.cars.car.PriceCurrency;

import java.math.BigDecimal;

public record MobileCatalogListingResponse(
        Long id,
        String make,
        String model,
        Integer year,
        BigDecimal price,
        PriceCurrency priceCurrency,
        Integer mileage,
        String location,
        String primaryImageUrl,
        String dealerName,
        String slug,
        String description,
        Boolean forParts,
        Boolean availableByOrder,
        Boolean dealerVerified,
        Boolean hasShowroom,
        Boolean isOfficial,
        String status
) {
    public static MobileCatalogListingResponse from(CarResponse source) {
        return new MobileCatalogListingResponse(
                source.getId(),
                source.getMake(),
                source.getModel(),
                source.getYear(),
                source.getPrice(),
                source.getPriceCurrency(),
                source.getMileage(),
                source.getLocation(),
                source.getPrimaryImageUrl(),
                source.getDealerName(),
                source.getSlug(),
                source.getDescription(),
                source.getForParts(),
                source.getAvailableByOrder(),
                source.getDealerVerified(),
                source.getHasShowroom(),
                source.getIsOfficial(),
                source.getStatus() == null ? null : source.getStatus().name()
        );
    }
}
