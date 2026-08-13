package com.cars.vehicle;

import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class VehicleProfileFilter {
    String modelName;
    Integer year;
    String generationId;
    String categoryId;
    String categoryName;
    String fuelTypeId;
    String gearId;
    String transmissionId;
}
