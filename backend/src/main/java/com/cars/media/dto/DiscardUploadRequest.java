package com.cars.media.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class DiscardUploadRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(max = 2000, message = ValidationMessages.SIZE_MAX)
    private String publicUrl;

    /** Web guest only — the draft that owns the upload (signed-in callers and mobile omit it). */
    @Size(max = 64, message = ValidationMessages.SIZE_MAX)
    private String draftId;
}
