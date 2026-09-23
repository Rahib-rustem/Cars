package com.cars.report;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ReportListingRequest {

    @NotNull(message = ValidationMessages.REQUIRED)
    private ListingReportReason reason;

    /** Required only when reason == OTHER — enforced in ListingReportService, not here,
     * since it depends on the sibling field. */
    @Size(max = 1000, message = ValidationMessages.SIZE_MAX)
    private String message;
}
