package com.cars.admin.dto;

import com.cars.car.*;
import com.cars.media.CarMedia;
import com.cars.media.MediaType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminCarResponse {
    private Long id;
    private String make;
    private String model;
    private Integer year;
    private BigDecimal price;
    private PriceCurrency priceCurrency;
    private Integer mileage;
    private MileageUnit mileageUnit;
    private String color;
    private FuelType fuelType;
    private Transmission transmission;
    private CarCondition condition;
    private String bodyType;
    private Integer engineSize;
    private Integer horsepower;
    private Integer doors;
    private Integer seats;
    private String generationId;
    private String modificationId;
    private String drivetrain;
    private String marketId;
    private List<String> extras;
    private String description;
    private CarStatus status;
    private String slug;
    private String vin;
    private String location;
    private String country;
    private String contactName;
    private String contactPhone;
    private String contactEmail;
    private Integer viewCount;
    private String rejectionReason;
    private String moderationDecision;
    private String moderationProvider;
    private BigDecimal moderationConfidence;
    private LocalDateTime moderationCheckedAt;
    private String moderationRawJson;
    private PriceBadge priceBadge;
    private BigDecimal estimatedFairPrice;

    // Listing badges
    private Boolean isOfficial;
    private Boolean hasShowroom;
    private Boolean vinVerified;
    private Boolean availableByOrder;
    private Boolean customsIncluded;
    private Boolean creditAvailable;
    private BigDecimal creditRate;
    private Boolean barterPossible;
    private Boolean hasHit;
    private Boolean painted;
    private Boolean forParts;

    // Dealer info (optional — private listings have no dealership)
    private Long dealerId;
    private String dealerName;
    private String dealerSlug;
    private String dealerEmail;
    private String dealerPhone;
    private Boolean dealerVerified;

    // Private seller (when dealer is absent)
    private Long ownerId;
    private String ownerName;
    private String ownerEmail;
    private String ownerPhone;

    private String primaryImageUrl;
    private List<MediaItem> media;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MediaItem {
        private Long id;
        private String url;
        private MediaType mediaType;
        private boolean isPrimary;
        private Integer displayOrder;
    }

    public static AdminCarResponse from(com.cars.car.Car car) {
        String primaryImage = car.getMedia().stream()
                .filter(CarMedia::isPrimary)
                .map(CarMedia::getUrl)
                .findFirst()
                .orElse(car.getMedia().isEmpty() ? null : car.getMedia().get(0).getUrl());

        List<MediaItem> mediaItems = car.getMedia().stream()
                .map(m -> MediaItem.builder()
                        .id(m.getId())
                        .url(m.getUrl())
                        .mediaType(m.getMediaType())
                        .isPrimary(m.isPrimary())
                        .displayOrder(m.getDisplayOrder())
                        .build())
                .toList();

        return AdminCarResponse.builder()
                .id(car.getId())
                .make(car.getMake())
                .model(car.getModel())
                .year(car.getYear())
                .price(car.getPrice())
                .priceCurrency(car.getPriceCurrency() != null ? car.getPriceCurrency() : PriceCurrency.AZN)
                .mileage(car.getMileage())
                .mileageUnit(car.getMileageUnit() != null ? car.getMileageUnit() : MileageUnit.km)
                .color(car.getColor())
                .fuelType(car.getFuelType())
                .transmission(car.getTransmission())
                .condition(car.getCondition())
                .bodyType(car.getBodyType())
                .engineSize(car.getEngineSize())
                .horsepower(car.getHorsepower())
                .doors(car.getDoors())
                .seats(car.getSeats())
                .generationId(car.getGenerationId())
                .modificationId(car.getModificationId())
                .drivetrain(car.getDrivetrain())
                .marketId(car.getMarketId())
                .extras(deserializeExtras(car.getExtras()))
                .description(car.getDescription())
                .status(car.getStatus())
                .slug(car.getSlug())
                .vin(car.getVin())
                .location(car.getLocation())
                .country(car.getCountry())
                .contactName(car.getContactName())
                .contactPhone(car.getContactPhone())
                .contactEmail(car.getContactEmail())
                .viewCount(car.getViewCount())
                .rejectionReason(car.getRejectionReason())
                .moderationDecision(car.getModerationDecision())
                .moderationProvider(car.getModerationProvider())
                .moderationConfidence(car.getModerationConfidence())
                .moderationCheckedAt(car.getModerationCheckedAt())
                .moderationRawJson(car.getModerationRawJson())
                .priceBadge(car.getPriceBadge())
                .estimatedFairPrice(car.getEstimatedFairPrice())
                .isOfficial(car.getIsOfficial())
                .hasShowroom(car.getHasShowroom())
                .vinVerified(car.getVinVerified())
                .availableByOrder(car.getAvailableByOrder())
                .customsIncluded(car.getCustomsIncluded())
                .creditAvailable(car.getCreditAvailable())
                .creditRate(car.getCreditRate())
                .barterPossible(car.getBarterPossible())
                .hasHit(Boolean.TRUE.equals(car.getHasHit()))
                .painted(Boolean.TRUE.equals(car.getPainted()))
                .forParts(Boolean.TRUE.equals(car.getForParts()))
                .dealerId(car.getDealer() != null ? car.getDealer().getId() : null)
                .dealerName(car.getDealer() != null ? car.getDealer().getCompanyName() : null)
                .dealerSlug(car.getDealer() != null ? car.getDealer().getSlug() : null)
                .dealerEmail(car.getDealer() != null ? car.getDealer().getUser().getEmail() : null)
                .dealerPhone(car.getDealer() != null ? car.getDealer().getPhone() : null)
                .dealerVerified(car.getDealer() != null ? car.getDealer().isSalonActive() : null)
                .ownerId(car.getOwner() != null ? car.getOwner().getId() : null)
                .ownerName(car.getOwner() != null
                        ? car.getOwner().getFirstName() + " " + car.getOwner().getLastName()
                        : null)
                .ownerEmail(car.getOwner() != null ? car.getOwner().getEmail() : null)
                .ownerPhone(car.getOwner() != null ? car.getOwner().getPhone() : null)
                .primaryImageUrl(primaryImage)
                .media(mediaItems)
                .createdAt(car.getCreatedAt())
                .updatedAt(car.getUpdatedAt())
                .build();
    }

    private static List<String> deserializeExtras(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        return Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }
}
