package com.cars.mobile;

import com.cars.car.CarResponse;
import com.cars.car.PriceCurrency;

import java.math.BigDecimal;
import java.util.List;

public record MobileCatalogDetailResponse(
        Long id,
        String make,
        String model,
        Integer year,
        BigDecimal price,
        PriceCurrency priceCurrency,
        Integer mileage,
        String mileageUnit,
        String color,
        String fuelType,
        String transmission,
        String condition,
        String bodyType,
        Integer engineSize,
        Integer horsepower,
        String drivetrain,
        String location,
        String description,
        String dealerName,
        String dealerSlug,
        Boolean dealerVerified,
        String slug,
        List<MobileCatalogMediaResponse> media
) {
    public static MobileCatalogDetailResponse from(CarResponse source) {
        return new MobileCatalogDetailResponse(
                source.getId(),
                source.getMake(),
                source.getModel(),
                source.getYear(),
                source.getPrice(),
                source.getPriceCurrency(),
                source.getMileage(),
                source.getMileageUnit() == null ? null : source.getMileageUnit().name(),
                source.getColor(),
                source.getFuelType() == null ? null : source.getFuelType().name(),
                source.getTransmission() == null ? null : source.getTransmission().name(),
                source.getCondition() == null ? null : source.getCondition().name(),
                source.getBodyType(),
                source.getEngineSize(),
                source.getHorsepower(),
                source.getDrivetrain(),
                source.getLocation(),
                source.getDescription(),
                source.getDealerName(),
                source.getDealerSlug(),
                source.getDealerVerified(),
                source.getSlug(),
                source.getMedia() == null
                        ? List.of()
                        : source.getMedia().stream().map(MobileCatalogMediaResponse::from).toList()
        );
    }
}
