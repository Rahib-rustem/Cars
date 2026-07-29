package com.cars.vehicle.catalog.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class VehicleModificationRequest {

    @NotNull(message = ValidationMessages.REQUIRED)
    private Long generationId;

    private Long categoryId;
    private String optionName;
    private Long fuelTypeOptionId;
    private Long gearOptionId;
    private Long transmissionOptionId;
    private BigDecimal engineCapacityLiters;
    private Integer engineVolumeCc;
    private Integer powerHp;
    private Integer seats;
    private Integer doors;
    private String photoUrl;
    private String thumbnailUrl;
}
