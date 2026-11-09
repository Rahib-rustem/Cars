package com.cars.listingimport;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Why one cell of one row cannot become a listing. {@code code} is translated by the client
 * (az/en/ru); {@code value} is what the dealer typed, {@code suggestion} the closest catalog name.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ImportRowError(String column, String code, String value, String suggestion) {

    static ImportRowError of(ImportColumn column, String code, String value) {
        return new ImportRowError(column.header, code, value, null);
    }
}
