package com.cars.dashboard;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/** Per-listing outcome — one failure never undoes the others. */
public record BulkListingResponse(int okCount, int failedCount, List<BulkListingItem> results) {

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record BulkListingItem(Long id, boolean ok, String errorCode, Map<String, Object> params, BigDecimal newPrice) {
    }
}
