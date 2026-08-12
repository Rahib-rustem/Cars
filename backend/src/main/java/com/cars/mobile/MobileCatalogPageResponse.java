package com.cars.mobile;

import org.springframework.data.domain.Page;

import java.util.List;

public record MobileCatalogPageResponse(
        List<MobileCatalogListingResponse> items,
        int page,
        int size,
        long totalItems,
        int totalPages,
        boolean hasNextPage
) {
    public static MobileCatalogPageResponse from(Page<com.cars.car.CarResponse> source) {
        return new MobileCatalogPageResponse(
                source.getContent().stream().map(MobileCatalogListingResponse::from).toList(),
                source.getNumber(),
                source.getSize(),
                source.getTotalElements(),
                source.getTotalPages(),
                source.hasNext()
        );
    }
}
