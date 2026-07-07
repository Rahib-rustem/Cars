package com.cars.admin.dto;

import com.cars.dealer.DealerVerificationRequest;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class AdminVerificationRequestResponse {
    private Long id;
    private Long dealerId;
    private String companyName;
    private String email;
    private String status;
    private String businessRegNo;
    private String taxId;
    private String showroomAddress;
    private List<String> documents;
    private String rejectionReason;
    private LocalDateTime createdAt;

    public static AdminVerificationRequestResponse from(DealerVerificationRequest req) {
        return AdminVerificationRequestResponse.builder()
                .id(req.getId())
                .dealerId(req.getDealer().getId())
                .companyName(req.getDealer().getCompanyName())
                .email(req.getDealer().getUser().getEmail())
                .status(req.getStatus())
                .businessRegNo(req.getBusinessRegNo())
                .taxId(req.getTaxId())
                .showroomAddress(req.getShowroomAddress())
                .documents(req.getDocuments())
                .rejectionReason(req.getRejectionReason())
                .createdAt(req.getCreatedAt())
                .build();
    }
}
