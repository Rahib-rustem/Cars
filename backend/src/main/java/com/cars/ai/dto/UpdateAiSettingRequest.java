package com.cars.ai.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UpdateAiSettingRequest {
    @NotBlank
    private String value;
}
