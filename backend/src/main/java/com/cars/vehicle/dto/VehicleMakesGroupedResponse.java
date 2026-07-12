package com.cars.vehicle.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class VehicleMakesGroupedResponse {
    private List<VehicleMakeResponse> popular;
    private List<VehicleMakeResponse> other;
    private int totalCount;
}
