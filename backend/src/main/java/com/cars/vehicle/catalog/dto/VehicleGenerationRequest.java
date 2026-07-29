package com.cars.vehicle.catalog.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class VehicleGenerationRequest {

    @NotNull(message = ValidationMessages.REQUIRED)
    private Long modelId;

    private String name;
    private String yearsLabel;
    private Integer yearFrom;
    private Integer yearTo;
    private String photoUrl;
    private String thumbnailUrl;
}
