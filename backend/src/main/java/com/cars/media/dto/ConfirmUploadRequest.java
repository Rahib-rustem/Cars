package com.cars.media.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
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

    /** Required only when the uploaded VIDEO exceeds MAX_VIDEO_SECONDS — the client-side trim
     * UI sends the user-selected [trimStartSeconds, trimEndSeconds) range, and the server cuts
     * and compresses it in the same ffmpeg pass. Ignored for every other media type. */
    @PositiveOrZero(message = ValidationMessages.POSITIVE)
    private Double trimStartSeconds;

    @PositiveOrZero(message = ValidationMessages.POSITIVE)
    private Double trimEndSeconds;

    /** Required when the caller isn't signed in yet — must match the draftId the upload was
     * presigned under. Ignored when authenticated. */
    @Pattern(regexp = "^[0-9a-fA-F-]{36}$", message = ValidationMessages.PATTERN)
    private String draftId;
}
