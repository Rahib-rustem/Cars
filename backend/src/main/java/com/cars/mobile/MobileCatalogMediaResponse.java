package com.cars.mobile;

import com.cars.car.CarResponse;
import com.cars.media.MediaType;

public record MobileCatalogMediaResponse(
        Long id,
        String url,
        MediaType type,
        boolean primary,
        Integer displayOrder,
        Integer width,
        Integer height
) {
    public static MobileCatalogMediaResponse from(CarResponse.MediaItem source) {
        return new MobileCatalogMediaResponse(
                source.getId(),
                source.getUrl(),
                source.getMediaType(),
                source.isPrimary(),
                source.getDisplayOrder(),
                source.getWidth(),
                source.getHeight()
        );
    }
}
