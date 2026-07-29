package com.cars.vehicle.catalog.dto;

import com.cars.vehicle.catalog.VehicleReferenceOption;
import com.cars.vehicle.catalog.VehicleReferenceOptionType;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VehicleReferenceOptionAdminResponse {
    private Long id;
    private String legacySourceId;
    private VehicleReferenceOptionType optionType;
    private String name;
    private String hex;
    private List<String> dependentFields;
    private Integer sortOrder;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static VehicleReferenceOptionAdminResponse from(VehicleReferenceOption option, ObjectMapper objectMapper) {
        List<String> dependentFields = List.of();
        if (StringUtils.hasText(option.getDependentFields())) {
            try {
                dependentFields = objectMapper.readValue(
                        option.getDependentFields(),
                        objectMapper.getTypeFactory().constructCollectionType(List.class, String.class)
                );
            } catch (Exception ignored) {
                dependentFields = List.of();
            }
        }
        return VehicleReferenceOptionAdminResponse.builder()
                .id(option.getId())
                .legacySourceId(option.getLegacySourceId())
                .optionType(option.getOptionType())
                .name(option.getName())
                .hex(option.getHex())
                .dependentFields(dependentFields)
                .sortOrder(option.getSortOrder())
                .createdAt(option.getCreatedAt())
                .updatedAt(option.getUpdatedAt())
                .build();
    }
}
