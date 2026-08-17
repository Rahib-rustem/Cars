package com.cars.mobile;

import com.cars.dealer.dto.DealerPublicResponse;
import org.springframework.data.domain.Page;

import java.util.List;

public record MobileDealerSummaryPageResponse(
        List<MobileDealerSummaryResponse> items,
        int page,
        int size,
        long totalItems,
        int totalPages,
        boolean hasNextPage
) {
    public static MobileDealerSummaryPageResponse from(Page<DealerPublicResponse> source) {
        return new MobileDealerSummaryPageResponse(
                source.getContent().stream().map(MobileDealerSummaryResponse::from).toList(),
                source.getNumber(),
                source.getSize(),
                source.getTotalElements(),
                source.getTotalPages(),
                source.hasNext()
        );
    }
}
