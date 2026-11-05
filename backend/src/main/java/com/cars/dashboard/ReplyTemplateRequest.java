package com.cars.dashboard;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ReplyTemplateRequest(
        @NotBlank @Size(max = 60) String title,
        @NotBlank @Size(max = 1000) String body,
        Integer sortOrder
) {
}
