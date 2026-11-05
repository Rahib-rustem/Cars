package com.cars.dashboard;

import com.cars.inquiry.Inquiry;
import com.cars.inquiry.InquiryMessageResponse;
import com.cars.inquiry.InquiryResponse;
import com.cars.inquiry.InquirySender;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class DashboardInquiryResponse {
    private Long id;
    private String message;
    private String contactName;
    private String contactEmail;
    private String contactPhone;
    private boolean read;
    private boolean canSend;
    private boolean awaitingYourReply;
    private Long carId;
    private String carTitle;
    private String carSlug;
    private String carImageUrl;
    private LocalDateTime createdAt;
    private LocalDateTime lastMessageAt;
    private List<InquiryMessageResponse> messages;
    private com.cars.inquiry.InquiryDealerStatus dealerStatus;
    private String dealerNote;

    public static DashboardInquiryResponse from(Inquiry inquiry) {
        InquiryResponse src = InquiryResponse.preview(inquiry, InquirySender.SELLER);
        return DashboardInquiryResponse.builder()
                .id(src.getId())
                .message(src.getMessage())
                .contactName(src.getContactName())
                .contactEmail(src.getContactEmail())
                .contactPhone(src.getContactPhone())
                .read(src.isRead())
                .canSend(src.isCanSend())
                .awaitingYourReply(src.isAwaitingYourReply())
                .carId(src.getCarId())
                .carTitle(src.getCarTitle())
                .carSlug(src.getCarSlug())
                .carImageUrl(src.getCarImageUrl())
                .createdAt(src.getCreatedAt())
                .lastMessageAt(src.getLastMessageAt())
                .messages(List.of())
                .dealerStatus(inquiry.getDealerStatus())
                .dealerNote(inquiry.getDealerNote())
                .build();
    }
}
