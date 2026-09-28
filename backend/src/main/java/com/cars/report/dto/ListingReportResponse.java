package com.cars.report.dto;

import com.cars.report.ListingReport;
import com.cars.report.ListingReportReason;
import com.cars.user.User;

import java.time.LocalDateTime;

public record ListingReportResponse(
        Long id,
        ListingReportReason reason,
        String message,
        LocalDateTime createdAt,
        Long carId,
        String carMake,
        String carModel,
        String carSlug,
        Long reporterId,
        String reporterName,
        String reporterEmail,
        String reporterPhone
) {
    public static ListingReportResponse from(ListingReport report) {
        User reporter = report.getReporter();
        String reporterName = reporter == null ? null : ((
                (reporter.getFirstName() == null ? "" : reporter.getFirstName()) + " "
                        + (reporter.getLastName() == null ? "" : reporter.getLastName())
        ).trim());
        return new ListingReportResponse(
                report.getId(),
                report.getReason(),
                report.getMessage(),
                report.getCreatedAt(),
                report.getCar() != null ? report.getCar().getId() : null,
                report.getCar() != null ? report.getCar().getMake() : null,
                report.getCar() != null ? report.getCar().getModel() : null,
                report.getCar() != null ? report.getCar().getSlug() : null,
                reporter != null ? reporter.getId() : null,
                reporterName,
                reporter != null ? reporter.getEmail() : null,
                reporter != null ? reporter.getPhone() : null
        );
    }
}
