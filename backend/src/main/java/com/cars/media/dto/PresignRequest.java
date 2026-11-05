package com.cars.media.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class PresignRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String filename;

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String contentType;

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Pattern(regexp = "^(?i)(IMAGE|VIDEO|DOCUMENT|LOGO|COVER)$", message = ValidationMessages.PATTERN)
    private String mediaType;

    @NotNull(message = ValidationMessages.REQUIRED)
    @Positive(message = ValidationMessages.POSITIVE)
    private Long fileSize;

    /** Optional client-stable key. Mobile retries reuse it so an interrupted upload overwrites
     * the same user-scoped object instead of creating duplicate orphan objects. */
    @Size(min = 32, max = 64, message = ValidationMessages.SIZE_MAX)
    @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = ValidationMessages.PATTERN)
    private String uploadKey;

    /** Required when the caller isn't signed in yet (a guest filling out create-listing before
     * the publish-time OTP step) — minted by POST /media/draft. Scopes the upload to
     * {@code draft-{draftId}/...} instead of {@code {userId}/...}; ignored when authenticated. */
    @Pattern(regexp = "^[0-9a-fA-F-]{36}$", message = ValidationMessages.PATTERN)
    private String draftId;
}
