package com.cars.media.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ImportUrlRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(max = 2000, message = ValidationMessages.SIZE_MAX)
    private String url;

    /** IMAGE (default), LOGO or COVER — any other kind is refused before a download (INV-004). */
    private String mediaType;
}
