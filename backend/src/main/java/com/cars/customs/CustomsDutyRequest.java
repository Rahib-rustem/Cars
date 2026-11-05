package com.cars.customs;

import com.cars.car.FuelType;
import com.cars.car.PriceCurrency;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

/**
 * Inputs for both calculator endpoints — the same fields the create-listing wizard already
 * collects. engineSize is cc (the wizard converts its litres field on submit the same way);
 * optional only for electric cars. origin: the public calculator's "made in / shipped from" choice;
 * absent → OTHER (the wizard never sends it — a listing's origin is unknown).
 */
public record CustomsDutyRequest(
        @NotNull FuelType fuelType,
        @Min(0) @Max(10000) Integer engineSize,
        @NotNull @Min(1950) @Max(2100) Integer year,
        @NotNull @DecimalMin(value = "0", inclusive = false) @DecimalMax("100000000") BigDecimal price,
        PriceCurrency priceCurrency,
        CustomsOrigin origin) {}
