package com.cars.vehicle.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class VehicleModificationResponse {
    private String id;
    private String label;
    private String optionName;
    private String generationId;
    private String generationName;
    private String categoryId;
    private String categoryName;
    private String fuelTypeId;
    private String fuelTypeName;
    private String fuelType;
    private String gearId;
    private String gearName;
    private String transmissionId;
    private String transmissionName;
    private String transmission;
    private Double engineCapacityLiters;
    private Integer engineVolumeCc;
    private Integer powerHp;
    private Integer seats;
    private Integer doors;
}
