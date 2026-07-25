package com.cars.ai.dto;

import com.cars.ai.AiSetting;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class AiSettingResponse {
    private String key;
    private String value;
    private String description;
    private LocalDateTime updatedAt;
    private Long updatedBy;

    public static AiSettingResponse from(AiSetting setting) {
        return AiSettingResponse.builder()
                .key(setting.getKey())
                .value(setting.getValue())
                .description(setting.getDescription())
                .updatedAt(setting.getUpdatedAt())
                .updatedBy(setting.getUpdatedBy())
                .build();
    }
}
