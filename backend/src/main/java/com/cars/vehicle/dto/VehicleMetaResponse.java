package com.cars.vehicle.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class VehicleMetaResponse {
    private List<VehicleOptionResponse> categories;
    private List<VehicleColorResponse> colors;
    private List<Integer> years;
    private List<Integer> engineVolumes;
    private List<VehicleFuelTypeResponse> fuelTypes;
    private List<VehicleOptionResponse> transmissions;
    private List<VehicleOptionResponse> gears;
    private List<VehicleOptionResponse> markets;
    private List<VehicleOptionResponse> extras;
    private List<VehicleOptionResponse> seats;
    private String source;
    private String fetchedAt;
}
