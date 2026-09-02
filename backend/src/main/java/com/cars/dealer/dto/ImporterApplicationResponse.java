package com.cars.dealer.dto;

import com.cars.dealer.DealerBusinessType;
import com.cars.dealer.ImporterApplication;
import com.cars.dealer.ImporterApplicationStatus;
import com.cars.user.User;

import java.time.LocalDateTime;
import java.util.List;

public record ImporterApplicationResponse(
        Long id,
        Long dealerId,
        String companyName,
        String taxId,
        String businessRegNo,
        String city,
        String address,
        String website,
        String contactPersonName,
        String notes,
        DealerBusinessType businessType,
        List<String> makes,
        boolean officialRequested,
        boolean operatesSalon,
        List<String> documents,
        ImporterApplicationStatus status,
        String reviewNote,
        LocalDateTime reviewedAt,
        LocalDateTime createdAt,
        String applicantName,
        String applicantPhone,
        String applicantEmail,
        String whatsapp
) {
    public static ImporterApplicationResponse from(ImporterApplication application) {
        User applicant = application.getUser();
        String applicantName = applicant == null
                ? null
                : ((applicant.getFirstName() == null ? "" : applicant.getFirstName()) + " "
                        + (applicant.getLastName() == null ? "" : applicant.getLastName())).trim();
        return new ImporterApplicationResponse(
                application.getId(),
                application.getDealer() == null ? null : application.getDealer().getId(),
                application.getCompanyName(),
                application.getTaxId(),
                application.getBusinessRegNo(),
                application.getCity(),
                application.getAddress(),
                application.getWebsite(),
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

    public ImporterApplicationResponse withDocuments(List<String> readableDocuments) {
        return new ImporterApplicationResponse(
                id,
                dealerId,
                companyName,
                taxId,
                businessRegNo,
                city,
                address,
                website,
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
