package com.cars.mobile;

import com.cars.car.CarResponse;
import com.cars.car.PriceCurrency;

import java.math.BigDecimal;
import java.time.LocalDateTime;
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
        Integer doors,
        Integer seats,
        String drivetrain,
        String marketId,
        String marketName,
        List<String> extras,
        Boolean hasHit,
        Boolean painted,
        Boolean forParts,
        Boolean vinVerified,
        Boolean availableByOrder,
        Boolean customsIncluded,
        Boolean creditAvailable,
        Boolean barterPossible,
        String sellerType,
        Integer viewCount,
        LocalDateTime createdAt,
        String location,
        String description,
        String dealerName,
        String dealerSlug,
        Boolean dealerVerified,
        Boolean isOfficial,
        String contactName,
        String ownerName,
        String slug,
        String status,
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
                source.getDoors(),
                source.getSeats(),
                source.getDrivetrain(),
                source.getMarketId(),
                source.getMarketName(),
                source.getExtras(),
                source.getHasHit(),
                source.getPainted(),
                source.getForParts(),
                source.getVinVerified(),
                source.getAvailableByOrder(),
                source.getCustomsIncluded(),
                source.getCreditAvailable(),
                source.getBarterPossible(),
                source.getDealerId() != null ? "dealer" : "private",
                source.getViewCount(),
                source.getCreatedAt(),
                source.getLocation(),
                source.getDescription(),
                source.getDealerName(),
                source.getDealerSlug(),
                source.getDealerVerified(),
                source.getIsOfficial(),
                source.getContactName(),
                source.getOwnerName(),
                source.getSlug(),
                source.getStatus() == null ? null : source.getStatus().name(),
                source.getMedia() == null
                        ? List.of()
                        : source.getMedia().stream().map(MobileCatalogMediaResponse::from).toList()
        );
    }
}
