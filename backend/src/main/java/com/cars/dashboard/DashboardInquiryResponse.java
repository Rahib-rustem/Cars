package com.cars.dashboard;

import com.cars.inquiry.Inquiry;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class DashboardInquiryResponse {
    private Long id;
    private String message;
    private String contactName;
    private String contactEmail;
    private String contactPhone;
    private boolean read;
    private Long carId;
    private String carTitle;
    private String carSlug;
    private LocalDateTime createdAt;

    public static DashboardInquiryResponse from(Inquiry inquiry) {
        var car = inquiry.getCar();
        return DashboardInquiryResponse.builder()
                .id(inquiry.getId())
                .message(inquiry.getMessage())
                .contactName(inquiry.getContactName())
                .contactEmail(inquiry.getContactEmail())
                .contactPhone(inquiry.getContactPhone())
                .read(inquiry.isRead())
                .carId(car.getId())
                .carTitle(car.getMake() + " " + car.getModel() + " " + car.getYear())
                .carSlug(car.getSlug())
                .createdAt(inquiry.getCreatedAt())
                .build();
    }
}
