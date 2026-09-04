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
        List<String> addresses,
        String website,
        String contactEmail,
        String tagline,
        String contactPersonName,
        String phone,
        String notes,
        String workingHours,
        String logoUrl,
        List<String> coverPhotoUrls,
        boolean offersFinancing,
        boolean offersTradeIn,
        boolean offersWarranty,
        boolean offersTestDrive,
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
                application.getAddresses(),
                application.getWebsite(),
                application.getContactEmail(),
                application.getTagline(),
                application.getContactPersonName(),
                application.getPhone(),
                application.getNotes(),
                application.getWorkingHours(),
                application.getLogoUrl(),
                application.getCoverPhotoUrls(),
                application.isOffersFinancing(),
                application.isOffersTradeIn(),
                application.isOffersWarranty(),
                application.isOffersTestDrive(),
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
                addresses,
                website,
                contactEmail,
                tagline,
                contactPersonName,
                phone,
                notes,
                workingHours,
                logoUrl,
                coverPhotoUrls,
                offersFinancing,
                offersTradeIn,
                offersWarranty,
                offersTestDrive,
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
