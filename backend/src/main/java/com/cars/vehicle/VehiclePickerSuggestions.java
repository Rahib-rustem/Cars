package com.cars.vehicle;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Component
@Slf4j
public class VehiclePickerSuggestions {

    private static final List<String> MERCEDES_FALLBACK = List.of(
            "E-Class", "C-Class", "Vito", "S-Class", "190", "ML-Class", "GL-Class",
            "Viano", "G-Class AMG", "B-Class", "GLS-Class", "GLE-Class", "A-Class",
            "V-Class", "CLA-Class", "G-Class", "CLS-Class", "GLC-Class",
            "GLC-Class Coupe", "AMG GT"
    );

    private final ObjectMapper objectMapper;
    private Map<String, List<String>> byMakeId = Map.of();

    VehiclePickerSuggestions(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @PostConstruct
    void load() {
        ClassPathResource resource = new ClassPathResource("data/vehicle-picker-suggestions.json");
        if (!resource.exists()) {
            log.info("vehicle-picker-suggestions.json not found — using runtime defaults");
            return;
        }
        try (InputStream in = resource.getInputStream()) {
            VehiclePickerSuggestionsFile file = objectMapper.readValue(in, VehiclePickerSuggestionsFile.class);
            if (file.getSuggestions() != null && !file.getSuggestions().isEmpty()) {
                byMakeId = file.getSuggestions();
                log.info("Loaded picker suggestions for {} makes", byMakeId.size());
            }
        } catch (Exception ex) {
            log.warn("Failed to load vehicle-picker-suggestions.json: {}", ex.getMessage());
        }
    }

    Set<String> suggestedNames(String makeId) {
        List<String> list = byMakeId.get(makeId);
        if (list == null || list.isEmpty()) {
            if ("4".equals(makeId)) {
                return new LinkedHashSet<>(MERCEDES_FALLBACK);
            }
            return Set.of();
        }
        return new LinkedHashSet<>(list);
    }
}
