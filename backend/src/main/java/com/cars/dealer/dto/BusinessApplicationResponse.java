package com.cars.dealer.dto;

import com.cars.dealer.DealerBusinessType;
import com.cars.dealer.BusinessApplication;
import com.cars.dealer.BusinessApplicationStatus;
import com.cars.user.User;

import java.time.LocalDateTime;
import java.util.List;

public record BusinessApplicationResponse(
        Long id,
        Long dealerId,
        String companyName,
        String taxId,
        String businessRegNo,
        String city,
        String address,
        String website,
        String tagline,
        String contactPersonName,
        String notes,
        /** Always SHOWROOM now — kept for older admin/mobile clients. */
        DealerBusinessType businessType,
        List<String> makes,
        boolean officialRequested,
        boolean operatesSalon,
        List<String> documents,
        BusinessApplicationStatus status,
        String reviewNote,
        LocalDateTime reviewedAt,
        LocalDateTime createdAt,
        String applicantName,
        String applicantPhone,
        String applicantEmail,
        String whatsapp
) {
    public static BusinessApplicationResponse from(BusinessApplication application) {
        User applicant = application.getUser();
        String applicantName = applicant == null
                ? null
                : ((applicant.getFirstName() == null ? "" : applicant.getFirstName()) + " "
                        + (applicant.getLastName() == null ? "" : applicant.getLastName())).trim();
        return new BusinessApplicationResponse(
                application.getId(),
                application.getDealer() == null ? null : application.getDealer().getId(),
                application.getCompanyName(),
                application.getTaxId(),
                application.getBusinessRegNo(),
                application.getCity(),
                application.getAddress(),
                application.getWebsite(),
                application.getTagline(),
                application.getContactPersonName(),
                application.getNotes(),
                application.getBusinessType(),
                application.getMakes(),
                application.isOfficialRequested(),
                application.isOperatesSalon(),
                application.getDocuments(),
                application.getStatus(),
                application.getReviewNote(),
                application.getReviewedAt(),
                application.getCreatedAt(),
                applicantName == null || applicantName.isEmpty() ? null : applicantName,
                applicant == null ? null : applicant.getPhone(),
                applicant == null ? null : applicant.getEmail(),
                application.getWhatsapp()
        );
    }

    public BusinessApplicationResponse withDocuments(List<String> readableDocuments) {
        return new BusinessApplicationResponse(
                id,
                dealerId,
                companyName,
                taxId,
                businessRegNo,
                city,
                address,
                website,
                tagline,
                contactPersonName,
                notes,
                businessType,
                makes,
                officialRequested,
                operatesSalon,
                readableDocuments,
                status,
                reviewNote,
                reviewedAt,
                createdAt,
                applicantName,
                applicantPhone,
                applicantEmail,
                whatsapp
        );
    }
}
