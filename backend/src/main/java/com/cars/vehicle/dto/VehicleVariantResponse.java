package com.cars.vehicle.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class VehicleVariantResponse {
    private String turboFuelTypeId;
    private String turboFuelTypeName;
    private String fuelType;
    private Integer engineVolume;
    private Integer power;
    private Double batteryCapacity;
    private String turboTransmissionId;
    private String turboTransmissionName;
    private String transmission;
}
