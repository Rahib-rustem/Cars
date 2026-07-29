package com.cars.vehicle.catalog.dto;

import com.cars.vehicle.catalog.VehicleModification;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.function.UnaryOperator;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VehicleModificationAdminResponse {
    private Long id;
    private String legacySourceId;
    private Long generationId;
    private String generationName;
    private Long categoryId;
    private String categoryName;
    private String optionName;
    private Long fuelTypeOptionId;
    private String fuelTypeName;
    private Long gearOptionId;
    private String gearName;
    private Long transmissionOptionId;
    private String transmissionName;
    private BigDecimal engineCapacityLiters;
    private Integer engineVolumeCc;
    private Integer powerHp;
    private Integer seats;
    private Integer doors;
    private String photoUrl;
    private String thumbnailUrl;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static VehicleModificationAdminResponse from(VehicleModification mod, UnaryOperator<String> mediaUrl) {
        return VehicleModificationAdminResponse.builder()
                .id(mod.getId())
                .legacySourceId(mod.getLegacySourceId())
                .generationId(mod.getGeneration().getId())
                .generationName(mod.getGeneration().getName())
                .categoryId(mod.getCategory() != null ? mod.getCategory().getId() : null)
                .categoryName(mod.getCategory() != null ? mod.getCategory().getName() : null)
                .optionName(mod.getOptionName())
                .fuelTypeOptionId(mod.getFuelTypeOption() != null ? mod.getFuelTypeOption().getId() : null)
                .fuelTypeName(mod.getFuelTypeOption() != null ? mod.getFuelTypeOption().getName() : null)
                .gearOptionId(mod.getGearOption() != null ? mod.getGearOption().getId() : null)
                .gearName(mod.getGearOption() != null ? mod.getGearOption().getName() : null)
                .transmissionOptionId(mod.getTransmissionOption() != null ? mod.getTransmissionOption().getId() : null)
                .transmissionName(mod.getTransmissionOption() != null ? mod.getTransmissionOption().getName() : null)
                .engineCapacityLiters(mod.getEngineCapacityLiters())
                .engineVolumeCc(mod.getEngineVolumeCc())
                .powerHp(mod.getPowerHp())
                .seats(mod.getSeats())
                .doors(mod.getDoors())
                .photoUrl(mediaUrl.apply(mod.getPhotoUrl()))
                .thumbnailUrl(mediaUrl.apply(mod.getThumbnailUrl()))
                .createdAt(mod.getCreatedAt())
                .updatedAt(mod.getUpdatedAt())
                .build();
    }
}
