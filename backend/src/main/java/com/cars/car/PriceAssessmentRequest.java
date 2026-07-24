package com.cars.car;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record PriceAssessmentRequest(
        @NotBlank String make,
        @NotBlank String model,
        @NotNull Integer year,
        @NotNull CarCondition condition,
        @NotNull @DecimalMin("0.01") BigDecimal price,
        PriceCurrency priceCurrency,
        String location,
        Boolean hasHit,
        Boolean painted,
        Boolean forParts
) {}
