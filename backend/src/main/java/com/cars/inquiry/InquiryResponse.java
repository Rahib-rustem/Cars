package com.cars.inquiry;

import com.cars.car.Car;
import com.cars.media.CarMedia;
import com.cars.media.MediaType;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Comparator;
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
    private String carImageUrl;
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
        CarMeta carMeta = carMeta(inquiry.getCar());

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
                .carId(carMeta.id())
                .carTitle(carMeta.title())
                .carSlug(carMeta.slug())
                .carImageUrl(carMeta.imageUrl())
                .createdAt(inquiry.getCreatedAt())
                .lastMessageAt(inquiry.getLastMessageAt())
                .messages(msgs.stream().map(InquiryMessageResponse::from).toList())
                .build();
    }

    /** Preview without loading full history (messages empty). */
    public static InquiryResponse preview(Inquiry inquiry, InquirySender viewerRole) {
        CarMeta carMeta = carMeta(inquiry.getCar());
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
                .carId(carMeta.id())
                .carTitle(carMeta.title())
                .carSlug(carMeta.slug())
                .carImageUrl(carMeta.imageUrl())
                .createdAt(inquiry.getCreatedAt())
                .lastMessageAt(inquiry.getLastMessageAt())
                .messages(List.of())
                .build();
    }

    private static CarMeta carMeta(Car car) {
        if (car == null) {
            return new CarMeta(null, null, null, null);
        }
        String title = car.getMake() + " " + car.getModel() + " " + car.getYear();
        return new CarMeta(car.getId(), title, car.getSlug(), primaryImageUrl(car));
    }

    private static String primaryImageUrl(Car car) {
        List<CarMedia> media = car.getMedia();
        if (media == null || media.isEmpty()) {
            return null;
        }
        return media.stream()
                .filter(m -> m.getMediaType() == MediaType.IMAGE)
                .sorted(Comparator
                        .comparing(CarMedia::isPrimary).reversed()
                        .thenComparing(m -> m.getDisplayOrder() == null ? Integer.MAX_VALUE : m.getDisplayOrder()))
                .map(CarMedia::getUrl)
                .findFirst()
                .orElse(null);
    }

    private record CarMeta(Long id, String title, String slug, String imageUrl) {}
}
