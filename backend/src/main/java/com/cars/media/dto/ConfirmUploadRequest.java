package com.cars.media.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ConfirmUploadRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(max = 2000, message = ValidationMessages.SIZE_MAX)
    private String publicUrl;

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Pattern(regexp = "^(?i)(IMAGE|VIDEO|DOCUMENT|LOGO|COVER)$", message = ValidationMessages.PATTERN)
    private String mediaType;
}
