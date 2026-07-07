package com.cars.admin.dto;

import com.cars.car.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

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
    private Integer mileage;
    private String color;
    private FuelType fuelType;
    private Transmission transmission;
    private CarCondition condition;
    private String bodyType;
    private String description;
    private CarStatus status;
    private String slug;
    private String vin;
    private String location;
    private Integer viewCount;
    private String rejectionReason;
    private PriceBadge priceBadge;

    // Listing badges
    private Boolean isOfficial;
    private Boolean hasShowroom;
    private Boolean vinVerified;
    private Boolean availableByOrder;
    private Boolean creditAvailable;
    private BigDecimal creditRate;
    private Boolean barterPossible;

    // Dealer info
    private Long dealerId;
    private String dealerName;
    private String dealerEmail;
    private Boolean dealerVerified;

    private String primaryImageUrl;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static AdminCarResponse from(com.cars.car.Car car) {
        String primaryImage = car.getMedia().stream()
                .filter(m -> m.isPrimary())
                .map(m -> m.getUrl())
                .findFirst()
                .orElse(car.getMedia().isEmpty() ? null : car.getMedia().get(0).getUrl());

        return AdminCarResponse.builder()
                .id(car.getId())
                .make(car.getMake())
                .model(car.getModel())
                .year(car.getYear())
                .price(car.getPrice())
                .mileage(car.getMileage())
                .color(car.getColor())
                .fuelType(car.getFuelType())
                .transmission(car.getTransmission())
                .condition(car.getCondition())
                .bodyType(car.getBodyType())
                .description(car.getDescription())
                .status(car.getStatus())
                .slug(car.getSlug())
                .vin(car.getVin())
                .location(car.getLocation())
                .viewCount(car.getViewCount())
                .rejectionReason(car.getRejectionReason())
                .priceBadge(car.getPriceBadge())
                .isOfficial(car.getIsOfficial())
                .hasShowroom(car.getHasShowroom())
                .vinVerified(car.getVinVerified())
                .availableByOrder(car.getAvailableByOrder())
                .creditAvailable(car.getCreditAvailable())
                .creditRate(car.getCreditRate())
                .barterPossible(car.getBarterPossible())
                .dealerId(car.getDealer().getId())
                .dealerName(car.getDealer().getCompanyName())
                .dealerEmail(car.getDealer().getUser().getEmail())
                .dealerVerified(car.getDealer().isVerified())
                .primaryImageUrl(primaryImage)
                .createdAt(car.getCreatedAt())
                .updatedAt(car.getUpdatedAt())
                .build();
    }
}
