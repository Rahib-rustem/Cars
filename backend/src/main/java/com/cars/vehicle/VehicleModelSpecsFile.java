package com.cars.vehicle;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleModelSpecsFile {
    private int version;
    private String source;
    private String fetchedAt;
    private int specCount;
    private Map<String, VehicleModelSpecEntry> specs;
}

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleModelSpecEntry {
    private String makeId;
    private String makeName;
    private String modelId;
    private String modelName;
    private Integer productionYearFrom;
    private Integer productionYearTo;
    private List<Integer> years;
    private List<Integer> seats;
    private List<Integer> doors;
    private List<VehicleVariantEntry> variants;
    private List<VehicleOptionEntry> categories;
}

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleVariantEntry {
    private String sourceFuelTypeId;
    private String sourceFuelTypeName;
    private String fuelType;
    private Integer engineVolume;
    private Integer power;
    private Double batteryCapacity;
    private String sourceTransmissionId;
    private String sourceTransmissionName;
    private String transmission;
}
