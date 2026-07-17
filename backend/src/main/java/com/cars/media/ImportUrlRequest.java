package com.cars.media;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ImportUrlRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(max = 2000, message = ValidationMessages.SIZE_MAX)
    private String url;
}
