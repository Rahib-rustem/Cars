package com.cars.vehicle.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class VehicleModelGroupResponse {
    private String id;
    private String name;
    private List<VehicleModelResponse> models;
}
