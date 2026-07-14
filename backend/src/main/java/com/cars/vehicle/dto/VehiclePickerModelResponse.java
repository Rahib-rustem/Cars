package com.cars.vehicle.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class VehiclePickerModelResponse {
    private String id;
    private String name;
    private boolean series;
    private boolean suggested;
}
