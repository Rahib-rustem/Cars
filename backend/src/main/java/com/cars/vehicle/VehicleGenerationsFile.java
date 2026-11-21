package com.cars.vehicle;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.util.List;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleGenerationsFile {
    private int version;
    private String source;
    private String makeId;
    private String makeName;
    private String fetchedAt;
    private int modelCount;
    private List<VehicleModelGenerationsEntry> models;
}

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleModelGenerationsEntry {
    private String modelId;
    private String modelName;
    private List<VehicleGenerationEntry> generations;
}

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleGenerationEntry {
    private String id;
    private String name;
    private String yearsLabel;
    private Integer yearFrom;
    private Integer yearTo;
    /** Years the source's posting form lists this generation under; null → the production range. */
    private List<Integer> offeredYears;
    /** Label the source's form shows under a body when it differs from yearsLabel (V111). */
    private java.util.Map<String, String> yearsLabelByCategory;
    /** Name the source's form shows under a body when it differs from name (V112). */
    private java.util.Map<String, String> nameByCategory;
    /**
     * Modifications the source lists under this generation that live under a sibling with the same
     * source id (V121): the source shows them under both variants (Ford Granada id 32: «I» 1972–1977
     * and «I (US)» 1975–1980 share six engines). One row per modification, so each sibling's years are
     * kept here and the API shows the modification under this generation too.
     */
    private List<VehicleSharedModificationEntry> sharedModifications;
    private String photoUrl;
    private String thumbnailUrl;
    private List<VehicleGenerationCategoryEntry> categories;
}

/** A modification of a sibling generation the source also lists under this one, with its years here. */
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleSharedModificationEntry {
    private String id;
    private List<Integer> offeredYears;
}

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleGenerationCategoryEntry {
    private String id;
    private String name;
    private String icon;
    private List<VehicleModificationEntry> modifications;
}

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehicleModificationEntry {
    private String id;
    private String optionName;
    private String modelId;
    private String modelName;
    private String generationId;
    private String generationName;
    private String categoryId;
    private String categoryName;
    private String categoryIcon;
    private String fuelTypeId;
    private String fuelTypeName;
    private String gearId;
    private String gearName;
    private String transmissionId;
    private String transmissionName;
    private Double engineCapacityLiters;
    private Integer engineVolumeCc;
    private Integer powerHp;
    private Integer seats;
    /** Every seat count the source offers for this modification; null → just {@link #seats}. */
    private List<Integer> seatsOptions;
    /** Years the source's posting form offers this modification under; null → every year. */
    private List<Integer> offeredYears;
    private Integer doors;
    private String photoUrl;
    private String thumbnailUrl;
}
