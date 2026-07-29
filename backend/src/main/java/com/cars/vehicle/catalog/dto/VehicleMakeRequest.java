package com.cars.vehicle.catalog.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class VehicleMakeRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String name;

    private String slug;
    private String logoUrl;
    private Integer adCount;
    private Boolean popular;
    private Integer sortOrder;
}
