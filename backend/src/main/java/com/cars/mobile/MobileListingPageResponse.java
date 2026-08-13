package com.cars.mobile;

import com.cars.car.CarResponse;
import org.springframework.data.domain.Page;

import java.util.List;

public record MobileListingPageResponse(
        List<CarResponse> items,
        int page,
        int size,
        long totalItems,
        int totalPages,
        boolean hasNextPage
) {
    public static MobileListingPageResponse from(Page<CarResponse> source) {
        return new MobileListingPageResponse(
                source.getContent(),
                source.getNumber(),
                source.getSize(),
                source.getTotalElements(),
                source.getTotalPages(),
                source.hasNext()
        );
    }
}
