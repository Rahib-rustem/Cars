package com.cars.content.dto;

import com.cars.content.PlatformSetting;
import lombok.Builder;

import java.time.LocalDateTime;

@Builder
public record PlatformSettingResponse(
        String key,
        String value,
        String description,
        LocalDateTime updatedAt,
        Long updatedById,
        String updatedByEmail
) {
    public static PlatformSettingResponse from(PlatformSetting setting) {
        return PlatformSettingResponse.builder()
                .key(setting.getKey())
                .value(setting.getValue())
                .description(setting.getDescription())
                .updatedAt(setting.getUpdatedAt())
                .updatedById(setting.getUpdatedBy() != null ? setting.getUpdatedBy().getId() : null)
                .updatedByEmail(setting.getUpdatedBy() != null ? setting.getUpdatedBy().getEmail() : null)
                .build();
    }
}
