package com.cars.inquiry;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

@Data
@Builder
public class InquiryResponse {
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
    private LocalDateTime createdAt;
    private LocalDateTime lastMessageAt;
    private List<InquiryMessageResponse> messages;

    public static InquiryResponse from(Inquiry inquiry, InquirySender viewerRole) {
        return from(inquiry, viewerRole, inquiry.getMessages());
    }

    public static InquiryResponse from(
            Inquiry inquiry,
            InquirySender viewerRole,
            List<InquiryMessage> messageList
    ) {
        var car = inquiry.getCar();
        String title = null;
        String slug = null;
        Long carId = null;
        if (car != null) {
            carId = car.getId();
            title = car.getMake() + " " + car.getModel() + " " + car.getYear();
            slug = car.getSlug();
        }

        List<InquiryMessage> msgs = messageList != null ? messageList : Collections.emptyList();
        InquiryMessage last = msgs.isEmpty() ? null : msgs.get(msgs.size() - 1);
        boolean awaitingYourReply = last != null && last.getSender() != viewerRole;

        return InquiryResponse.builder()
                .id(inquiry.getId())
                .message(inquiry.getMessage())
                .contactName(inquiry.getContactName())
                .contactEmail(inquiry.getContactEmail())
                .contactPhone(inquiry.getContactPhone())
                .read(inquiry.isRead())
                .canSend(true)
                .awaitingYourReply(awaitingYourReply)
                .carId(carId)
                .carTitle(title)
                .carSlug(slug)
                .createdAt(inquiry.getCreatedAt())
                .lastMessageAt(inquiry.getLastMessageAt())
                .messages(msgs.stream().map(InquiryMessageResponse::from).toList())
                .build();
    }

    /** Preview without loading full history (messages empty). */
    public static InquiryResponse preview(Inquiry inquiry, InquirySender viewerRole) {
        var car = inquiry.getCar();
        String title = null;
        String slug = null;
        Long carId = null;
        if (car != null) {
            carId = car.getId();
            title = car.getMake() + " " + car.getModel() + " " + car.getYear();
            slug = car.getSlug();
        }
        InquirySender last = inquiry.getLastSender();
        boolean awaitingYourReply = last != null && last != viewerRole;
        return InquiryResponse.builder()
                .id(inquiry.getId())
                .message(inquiry.getMessage())
                .contactName(inquiry.getContactName())
                .contactEmail(inquiry.getContactEmail())
                .contactPhone(inquiry.getContactPhone())
                .read(inquiry.isRead())
                .canSend(true)
                .awaitingYourReply(awaitingYourReply)
                .carId(carId)
                .carTitle(title)
                .carSlug(slug)
                .createdAt(inquiry.getCreatedAt())
                .lastMessageAt(inquiry.getLastMessageAt())
                .messages(List.of())
                .build();
    }
}
