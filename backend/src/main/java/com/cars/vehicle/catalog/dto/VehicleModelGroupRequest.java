package com.cars.vehicle.catalog.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class VehicleModelGroupRequest {

    @NotNull(message = ValidationMessages.REQUIRED)
    private Long makeId;

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String name;
}
