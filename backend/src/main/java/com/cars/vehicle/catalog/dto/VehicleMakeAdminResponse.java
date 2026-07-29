package com.cars.vehicle.catalog.dto;

import com.cars.vehicle.catalog.VehicleMake;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VehicleMakeAdminResponse {
    private Long id;
    private String legacySourceId;
    private String name;
    private String slug;
    private String logoUrl;
    private Integer adCount;
    private Boolean popular;
    private Integer sortOrder;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static VehicleMakeAdminResponse from(VehicleMake make) {
        return VehicleMakeAdminResponse.builder()
                .id(make.getId())
                .legacySourceId(make.getLegacySourceId())
                .name(make.getName())
                .slug(make.getSlug())
                .logoUrl(make.getLogoUrl())
                .adCount(make.getAdCount())
                .popular(make.getPopular())
                .sortOrder(make.getSortOrder())
                .createdAt(make.getCreatedAt())
                .updatedAt(make.getUpdatedAt())
                .build();
    }
}
