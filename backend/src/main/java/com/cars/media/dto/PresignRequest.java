package com.cars.media.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import lombok.Data;

@Data
public class PresignRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String filename;

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String contentType;

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Pattern(regexp = "^(?i)(IMAGE|VIDEO|DOCUMENT|LOGO)$", message = ValidationMessages.PATTERN)
    private String mediaType;

    @NotNull(message = ValidationMessages.REQUIRED)
    @Positive(message = ValidationMessages.POSITIVE)
    private Long fileSize;
}
