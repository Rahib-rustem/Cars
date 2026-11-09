package com.cars.listingimport;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

/** What confirming a preview created — each usable row a draft, or the reason it could not be. */
public record ImportCommitResponse(int createdCount, int failedCount, List<Row> rows) {

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Row(int row, Long carId, String errorCode) {
    }
}
