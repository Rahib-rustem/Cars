package com.cars.vehicle.catalog.dto;

import com.cars.vehicle.catalog.VehicleModel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VehicleModelAdminResponse {
    private Long id;
    private String legacySourceId;
    private Long makeId;
    private String makeName;
    private Long modelGroupId;
    private String modelGroupName;
    private String name;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static VehicleModelAdminResponse from(VehicleModel model) {
        return VehicleModelAdminResponse.builder()
                .id(model.getId())
                .legacySourceId(model.getLegacySourceId())
                .makeId(model.getMake().getId())
                .makeName(model.getMake().getName())
                .modelGroupId(model.getModelGroup() != null ? model.getModelGroup().getId() : null)
                .modelGroupName(model.getModelGroup() != null ? model.getModelGroup().getName() : null)
                .name(model.getName())
                .createdAt(model.getCreatedAt())
                .updatedAt(model.getUpdatedAt())
                .build();
    }
}
