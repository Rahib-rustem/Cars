package com.cars.vehicle.dto;

import java.util.List;

/**
 * Human-readable catalog labels for a listing (IDs stay on the car row).
 */
public record ListingCatalogDisplay(
        String makeId,
        String modelId,
        String generationName,
        String modificationName,
        String marketName,
        List<String> extraNames
) {
    public static ListingCatalogDisplay empty() {
        return new ListingCatalogDisplay(null, null, null, null, null, List.of());
    }
}
