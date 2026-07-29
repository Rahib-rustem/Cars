package com.cars.vehicle.catalog.dto;

import com.cars.common.ValidationMessages;
import com.cars.vehicle.catalog.VehicleReferenceOptionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class VehicleReferenceOptionRequest {

    @NotNull(message = ValidationMessages.REQUIRED)
    private VehicleReferenceOptionType optionType;

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String name;

    private String hex;
    private List<String> dependentFields;
    private Integer sortOrder;
}
