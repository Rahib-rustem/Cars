package com.cars.admin.dto;

import com.cars.dealer.DealerBrandAuthorization;
import com.cars.dealer.DealerBrandAuthorizationStatus;
import com.cars.dealer.DealerBrandAuthorizationType;
import lombok.Builder;

import java.time.LocalDateTime;

@Builder
public record DealerBrandAuthorizationResponse(
        Long id,
        String make,
        DealerBrandAuthorizationStatus status,
        DealerBrandAuthorizationType authorizationType,
        String documents,
        String notes,
        Long reviewedById,
        LocalDateTime reviewedAt,
        LocalDateTime createdAt
) {
    public static DealerBrandAuthorizationResponse from(DealerBrandAuthorization authorization) {
        return DealerBrandAuthorizationResponse.builder()
                .id(authorization.getId())
                .make(authorization.getMake())
                .status(authorization.getStatus())
                .authorizationType(authorization.getAuthorizationType())
                .documents(authorization.getDocuments())
                .notes(authorization.getNotes())
                .reviewedById(authorization.getReviewedBy() == null ? null : authorization.getReviewedBy().getId())
                .reviewedAt(authorization.getReviewedAt())
                .createdAt(authorization.getCreatedAt())
                .build();
    }
}
