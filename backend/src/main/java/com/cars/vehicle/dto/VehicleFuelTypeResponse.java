package com.cars.vehicle.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class VehicleFuelTypeResponse {
    private String id;
    private String name;
    private List<String> dependentFields;
}
