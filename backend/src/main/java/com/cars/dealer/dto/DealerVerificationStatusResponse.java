package com.cars.dealer.dto;

import com.cars.dealer.DealerVerificationRequest;
import lombok.Builder;
import lombok.Value;

import java.time.LocalDateTime;
import java.util.List;

@Value
@Builder
public class DealerVerificationStatusResponse {
    Long id;
    String status;
    String showroomAddress;
    String businessRegNo;
    String taxId;
    List<String> documents;
    String rejectionReason;
    LocalDateTime createdAt;
    LocalDateTime reviewedAt;
    boolean dealerVerified;

    public static DealerVerificationStatusResponse from(DealerVerificationRequest req, boolean dealerVerified) {
        return DealerVerificationStatusResponse.builder()
                .id(req.getId())
                .status(req.getStatus())
                .showroomAddress(req.getShowroomAddress())
                .businessRegNo(req.getBusinessRegNo())
                .taxId(req.getTaxId())
                .documents(req.getDocuments())
                .rejectionReason(req.getRejectionReason())
                .createdAt(req.getCreatedAt())
                .reviewedAt(req.getReviewedAt())
                .dealerVerified(dealerVerified)
                .build();
    }
}
