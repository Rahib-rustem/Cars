package com.cars.report;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ReportListingRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(max = 1000, message = ValidationMessages.SIZE_MAX)
    private String message;
}
