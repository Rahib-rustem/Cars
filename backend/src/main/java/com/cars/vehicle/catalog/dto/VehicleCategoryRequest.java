package com.cars.vehicle.catalog.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class VehicleCategoryRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String name;

    private String iconUrl;
}
