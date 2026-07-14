package com.cars.vehicle;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
class VehiclePickerSuggestionsFile {
    private int version;
    private String source;
    private Map<String, List<String>> suggestions;
}
