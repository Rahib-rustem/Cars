package com.cars.listingimport;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;
import java.util.UUID;

public record ImportPreviewResponse(
        /** Confirm with this within 30 minutes; null when no row is usable. */
        UUID previewToken,
        int okCount,
        int errorCount,
        List<Row> rows
) {
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    public record Row(int row, boolean ok, String summary, List<ImportRowError> errors) {
    }
}
