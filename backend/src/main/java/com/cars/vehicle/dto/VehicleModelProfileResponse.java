package com.cars.vehicle.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class VehicleModelProfileResponse {
    private String makeId;
    private String modelId;
    private List<Integer> years;
    private List<Integer> seats;
    private List<Integer> doors;
    private List<VehicleGenerationResponse> generations;
    private List<VehicleOptionResponse> categories;
    private List<VehicleFuelTypeResponse> fuelTypes;
    private List<VehicleOptionResponse> gears;
    private List<VehicleOptionResponse> transmissions;
    private List<VehicleModificationResponse> modifications;
    private List<VehicleVariantResponse> variants;
}
