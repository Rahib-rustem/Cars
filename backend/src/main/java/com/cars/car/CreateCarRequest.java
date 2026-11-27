package com.cars.car;

import com.cars.common.ValidationMessages;
import com.cars.common.ValidationPatterns;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class CreateCarRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String make;

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String model;

    @NotNull(message = ValidationMessages.REQUIRED)
    @Min(value = 1900, message = ValidationMessages.MIN)
    @Max(value = 2030, message = ValidationMessages.MAX)
    private Integer year;

    @NotNull(message = ValidationMessages.REQUIRED)
    @DecimalMin(value = "0.01", message = ValidationMessages.MIN)
    private BigDecimal price;

    private PriceCurrency priceCurrency;

    @NotNull(message = ValidationMessages.REQUIRED)
    @Min(value = 0, message = ValidationMessages.MIN)
    private Integer mileage;

    /** Display preference; defaults to km when omitted. */
    private MileageUnit mileageUnit;

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String color;

    @NotNull(message = ValidationMessages.REQUIRED)
    private FuelType fuelType;

    @NotNull(message = ValidationMessages.REQUIRED)
    private Transmission transmission;

    @NotNull(message = ValidationMessages.REQUIRED)
    private CarCondition condition;

    private String bodyType;
    private Integer engineSize;
    private Integer horsepower;
    @DecimalMin(value = "0.0", message = ValidationMessages.MIN)
    private BigDecimal batteryCapacity;
    private Integer doors;
    private Integer seats;

    private String generationId;
    private String modificationId;
    private String drivetrain;
    private String marketId;
    private java.util.List<String> extras;

    @Size(max = 4000, message = ValidationMessages.SIZE_MAX)
    private String description;

    /** Optional; when present must be 17 ISO VIN characters (no I/O/Q). */
    @Pattern(regexp = "^$|^[A-HJ-NPR-Z0-9]{17}$", message = ValidationMessages.PATTERN)
    @Size(max = 17, message = ValidationMessages.SIZE_MAX)
    private String vin;
    private String location;
    private String country;

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(max = 120, message = ValidationMessages.SIZE_MAX)
    private String contactName;

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Pattern(regexp = ValidationPatterns.AZ_CONTACT_PHONE, message = ValidationMessages.PHONE)
    @Size(max = 40, message = ValidationMessages.SIZE_MAX)
    private String contactPhone;

    @Size(max = 255, message = ValidationMessages.SIZE_MAX)
    private String contactEmail;

    private Boolean isOfficial;
    private Boolean hasShowroom;
    private Boolean vinVerified;
    private Boolean availableByOrder;
    /**
     * By-order: customs duty is already included in the price (dealer checkbox). Older clients
     * meant "transport AND customs" by it — then it also sets transportIncluded when absent.
     */
    private Boolean customsIncluded;
    /** By-order: where the car is made in / shipped from — the customs estimate's origin; absent → OTHER. */
    private com.cars.customs.CustomsOrigin customsOrigin;
    /** Ignored since 2026-11-03 — a by-order price always includes shipping (older clients still send it). */
    private Boolean transportIncluded;
    /** By-order, customs included: the price delivered to Baku before customs. Optional; ignored otherwise. */
    @DecimalMin(value = "0.01", message = ValidationMessages.MIN)
    private BigDecimal bakuDeliveryPrice;
    private PriceCurrency bakuDeliveryPriceCurrency;
    private Boolean creditAvailable;

    @DecimalMin(value = "0.0", message = ValidationMessages.MIN)
    @DecimalMax(value = "100.0", message = ValidationMessages.MAX)
    private BigDecimal creditRate;

    private Boolean barterPossible;

    private Boolean hasHit;
    private Boolean painted;
    private Boolean forParts;

    @NotEmpty(message = ValidationMessages.PHOTOS_REQUIRED)
    @Size(
            min = com.cars.media.ListingMediaLimits.MIN_IMAGES,
            max = com.cars.media.ListingMediaLimits.MAX_IMAGES,
            message = ValidationMessages.PHOTOS_REQUIRED
    )
    private java.util.List<@NotBlank(message = ValidationMessages.REQUIRED) String> imageUrls;

    private String videoUrl;

    /** Optional — dimensions the frontend already has from each image's /media/confirm
     * response. When provided for a given URL, CarService.attachMedia skips re-fetching +
     * re-decoding that file just to learn its size. Callers that don't send this (admin/API
     * scripts) fall back to the old on-demand probe — this is purely a fast path. */
    private java.util.List<ImageDimension> imageDimensions;

    public record ImageDimension(String url, Integer width, Integer height) {}
}
