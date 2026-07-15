package com.cars.content.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SaveContentPageRequest(
        @NotBlank @Size(max = 50) String pageId,
        @NotBlank @Pattern(regexp = "^(az|en|ru)$") String locale,
        @NotNull JsonNode content,
        String revisionNote
) {}
