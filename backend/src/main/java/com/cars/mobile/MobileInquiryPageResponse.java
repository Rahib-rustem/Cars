package com.cars.mobile;

import com.cars.inquiry.InquiryResponse;
import org.springframework.data.domain.Page;

import java.util.List;

public record MobileInquiryPageResponse(
        List<InquiryResponse> items,
        int page,
        int size,
        long totalItems,
        int totalPages,
        boolean hasNextPage
) {
    public static MobileInquiryPageResponse from(Page<InquiryResponse> source) {
        return new MobileInquiryPageResponse(
                source.getContent(), source.getNumber(), source.getSize(),
                source.getTotalElements(), source.getTotalPages(), source.hasNext());
    }
}
