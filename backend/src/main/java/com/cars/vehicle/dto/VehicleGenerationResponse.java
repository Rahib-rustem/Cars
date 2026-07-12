package com.cars.vehicle.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class VehicleGenerationResponse {
    private String id;
    private String name;
    private String yearsLabel;
    private Integer yearFrom;
    private Integer yearTo;
    private String photoUrl;
    private String thumbnailUrl;
}
