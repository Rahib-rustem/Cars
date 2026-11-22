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
    /** Set when a search found this group through one of its models: that model's name. */
    private String matchedModel;
    /** A group's own models, so a client that searches locally (mobile) finds «C 300» → C-Class too. */
    private java.util.List<String> memberModels;
}
