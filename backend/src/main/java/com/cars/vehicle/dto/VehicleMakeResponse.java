package com.cars.vehicle.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class VehicleMakeResponse {
    private String id;
    private String name;
    private String logoUrl;
    private int modelCount;
    private boolean popular;
}
