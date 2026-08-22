package com.cars.vehicle;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.util.List;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleCatalogFile {
    private int version;
    private String source;
    private String fetchedAt;
    private List<String> popularMakeIds;
    private List<VehicleMakeEntry> makes;
    private List<VehicleOptionEntry> categories;
    private List<VehicleColorEntry> colors;
    private List<Integer> years;
    private List<Integer> engineVolumes;
    private List<VehicleFuelTypeEntry> fuelTypes;
    private List<VehicleOptionEntry> transmissions;
    private List<VehicleOptionEntry> gears;
    private List<VehicleOptionEntry> markets;
    private List<VehicleOptionEntry> extras;
    private List<VehicleOptionEntry> seats;
}

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleFuelTypeEntry {
    private String id;
    private String name;
    private List<String> dependentFields;
}

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleMakeEntry {
    private String id;
    private String name;
    private String logoUrl;
    private int adCount;
    private List<VehicleModelEntry> models;
    private List<VehicleModelGroupEntry> modelGroups;
}

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleModelGroupEntry {
    private String id;
    private String name;
    private List<VehicleModelEntry> models;
    private boolean popular;
    private int sortOrder;
}

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleModelEntry {
    private String id;
    private String name;
    private boolean popular;
    private int sortOrder;
}

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleOptionEntry {
    private String id;
    private String name;
}

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleColorEntry {
    private String id;
    private String name;
    private String hex;
}
