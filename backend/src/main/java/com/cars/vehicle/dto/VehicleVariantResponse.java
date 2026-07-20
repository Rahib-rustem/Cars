package com.cars.vehicle.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class VehicleVariantResponse {
    private String sourceFuelTypeId;
    private String sourceFuelTypeName;
    private String fuelType;
    private Integer engineVolume;
    private Integer power;
    private Double batteryCapacity;
    private String sourceTransmissionId;
    private String sourceTransmissionName;
    private String transmission;
}
