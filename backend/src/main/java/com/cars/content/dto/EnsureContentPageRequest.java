package com.cars.content.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EnsureContentPageRequest(
        @NotBlank @Size(max = 50) String pageId,
        @NotBlank @Pattern(regexp = "^(az|en|ru)$") String locale
) {}
