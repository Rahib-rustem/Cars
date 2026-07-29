package com.cars.vehicle.catalog.dto;

import com.cars.vehicle.catalog.VehicleGeneration;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VehicleGenerationAdminResponse {
    private Long id;
    private String legacySourceId;
    private Long modelId;
    private String modelName;
    private String name;
    private String yearsLabel;
    private Integer yearFrom;
    private Integer yearTo;
    private String photoUrl;
    private String thumbnailUrl;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static VehicleGenerationAdminResponse from(VehicleGeneration generation) {
        return VehicleGenerationAdminResponse.builder()
                .id(generation.getId())
                .legacySourceId(generation.getLegacySourceId())
                .modelId(generation.getModel().getId())
                .modelName(generation.getModel().getName())
                .name(generation.getName())
                .yearsLabel(generation.getYearsLabel())
                .yearFrom(generation.getYearFrom())
                .yearTo(generation.getYearTo())
                .photoUrl(generation.getPhotoUrl())
                .thumbnailUrl(generation.getThumbnailUrl())
                .createdAt(generation.getCreatedAt())
                .updatedAt(generation.getUpdatedAt())
                .build();
    }
}
