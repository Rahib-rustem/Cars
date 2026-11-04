package com.cars.mobile;

import com.cars.car.CarResponse;
import com.cars.car.PriceCurrency;

import java.math.BigDecimal;
import java.time.LocalDateTime;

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
        /** By-order only: whether customs is in the price; when false the card shows ≈ price + customsDutyEstimate. */
        Boolean customsIncluded,
        /** By-order, customs not included: the server's customs estimate in AZN (null until computed). */
        BigDecimal customsDutyEstimate,
        Boolean dealerVerified,
        Boolean hasShowroom,
        Boolean isOfficial,
        String fuelType,
        String transmission,
        Boolean creditAvailable,
        Boolean barterPossible,
        Boolean vinVerified,
        String status,
        LocalDateTime createdAt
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
                source.getCustomsIncluded(),
                source.getCustomsDutyEstimate(),
                source.getDealerVerified(),
                source.getHasShowroom(),
                source.getIsOfficial(),
                source.getFuelType() == null ? null : source.getFuelType().name(),
                source.getTransmission() == null ? null : source.getTransmission().name(),
                source.getCreditAvailable(),
                source.getBarterPossible(),
                source.getVinVerified(),
                source.getStatus() == null ? null : source.getStatus().name(),
                source.getCreatedAt()
        );
    }
}
