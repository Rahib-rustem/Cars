package com.cars.vehicle.catalog.dto;

import com.cars.vehicle.catalog.VehicleModelGroup;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VehicleModelGroupAdminResponse {
    private Long id;
    private String legacySourceId;
    private Long makeId;
    private String makeName;
    private String name;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static VehicleModelGroupAdminResponse from(VehicleModelGroup group) {
        return VehicleModelGroupAdminResponse.builder()
                .id(group.getId())
                .legacySourceId(group.getLegacySourceId())
                .makeId(group.getMake().getId())
                .makeName(group.getMake().getName())
                .name(group.getName())
                .createdAt(group.getCreatedAt())
                .updatedAt(group.getUpdatedAt())
                .build();
    }
}
