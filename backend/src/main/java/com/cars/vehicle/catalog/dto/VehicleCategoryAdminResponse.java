package com.cars.vehicle.catalog.dto;

import com.cars.vehicle.catalog.VehicleCategory;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VehicleCategoryAdminResponse {
    private Long id;
    private String legacySourceId;
    private String name;
    private String iconUrl;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static VehicleCategoryAdminResponse from(VehicleCategory category) {
        return VehicleCategoryAdminResponse.builder()
                .id(category.getId())
                .legacySourceId(category.getLegacySourceId())
                .name(category.getName())
                .iconUrl(category.getIconUrl())
                .createdAt(category.getCreatedAt())
                .updatedAt(category.getUpdatedAt())
                .build();
    }
}
