package com.cars.car;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class CreateCarRequest {

    @NotBlank
    private String make;

    @NotBlank
    private String model;

    @NotNull
    @Min(1900)
    @Max(2030)
    private Integer year;

    @NotNull
    @DecimalMin("0.01")
    private BigDecimal price;

    @NotNull
    @Min(0)
    private Integer mileage;

    @NotBlank
    private String color;

    @NotNull
    private FuelType fuelType;

    @NotNull
    private Transmission transmission;

    @NotNull
    private CarCondition condition;

    private String bodyType;
    private Integer engineSize;
    private Integer horsepower;
    private Integer doors;
    private Integer seats;

    @Size(max = 4000)
    private String description;

    private String vin;
    private String location;
    private String country;

    // Listing condition badges
    private Boolean isOfficial;
    private Boolean hasShowroom;
    private Boolean vinVerified;
    private Boolean availableByOrder;
    private Boolean creditAvailable;
    @DecimalMin("0.0") @DecimalMax("100.0")
    private java.math.BigDecimal creditRate;
    private Boolean barterPossible;

    /** Pre-uploaded S3 URLs — attached as CarMedia rows on create/update */
    @NotEmpty(message = "At least one photo is required")
    private java.util.List<@NotBlank String> imageUrls;
    private String videoUrl;
}
