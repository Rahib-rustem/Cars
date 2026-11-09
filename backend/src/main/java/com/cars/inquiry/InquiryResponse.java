package com.cars.inquiry;

import com.fasterxml.jackson.annotation.JsonInclude;

import com.cars.car.Car;
import com.cars.media.CarMedia;
import com.cars.media.MediaType;
import com.cars.user.User;
import lombok.Builder;
import lombok.Data;
import org.springframework.util.StringUtils;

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
    private InquirySender viewerRole;
    private Long carId;
    private String carTitle;
    private String carSlug;
    private String carImageUrl;
    private LocalDateTime createdAt;
    private LocalDateTime lastMessageAt;
    private List<InquiryMessageResponse> messages;
    /** Dealer-only (seller side of a salon listing); absent from every buyer response. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private InquiryDealerStatus dealerStatus;
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String dealerNote;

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

        ContactMeta contact = contactMeta(inquiry, viewerRole);
        return InquiryResponse.builder()
                .id(inquiry.getId())
                .message(inquiry.getMessage())
                .contactName(contact.name())
                .contactEmail(contact.email())
                .contactPhone(contact.phone())
                .read(readForViewer(inquiry, viewerRole))
                .canSend(true)
                .awaitingYourReply(awaitingYourReply)
                .viewerRole(viewerRole)
                .carId(carMeta.id())
                .carTitle(carMeta.title())
                .carSlug(carMeta.slug())
                .carImageUrl(carMeta.imageUrl())
                .createdAt(inquiry.getCreatedAt())
                .lastMessageAt(inquiry.getLastMessageAt())
                .messages(msgs.stream().map(m -> InquiryMessageResponse.from(m, viewerRole)).toList())
                .dealerStatus(dealerOnly(inquiry, viewerRole) ? inquiry.getDealerStatus() : null)
                .dealerNote(dealerOnly(inquiry, viewerRole) ? inquiry.getDealerNote() : null)
                .build();
    }

    /** Preview without loading full history (messages empty). */
    public static InquiryResponse preview(Inquiry inquiry, InquirySender viewerRole) {
        CarMeta carMeta = carMeta(inquiry.getCar());
        ContactMeta contact = contactMeta(inquiry, viewerRole);
        InquirySender last = inquiry.getLastSender();
        boolean awaitingYourReply = last != null && last != viewerRole;
        return InquiryResponse.builder()
                .id(inquiry.getId())
                .message(inquiry.getMessage())
                .contactName(contact.name())
                .contactEmail(contact.email())
                .contactPhone(contact.phone())
                .read(readForViewer(inquiry, viewerRole))
                .canSend(true)
                .awaitingYourReply(awaitingYourReply)
                .viewerRole(viewerRole)
                .carId(carMeta.id())
                .carTitle(carMeta.title())
                .carSlug(carMeta.slug())
                .carImageUrl(carMeta.imageUrl())
                .createdAt(inquiry.getCreatedAt())
                .lastMessageAt(inquiry.getLastMessageAt())
                .messages(List.of())
                .dealerStatus(dealerOnly(inquiry, viewerRole) ? inquiry.getDealerStatus() : null)
                .dealerNote(dealerOnly(inquiry, viewerRole) ? inquiry.getDealerNote() : null)
                .build();
    }

    /** The pipeline fields belong to the salon: seller side of a dealer's listing only. */
    private static boolean dealerOnly(Inquiry inquiry, InquirySender viewerRole) {
        return viewerRole == InquirySender.SELLER && inquiry.getCar() != null && inquiry.getCar().getDealer() != null;
    }

    /** Each side has its own unread flag — seller uses `read`, buyer uses `buyerRead`. */
    private static boolean readForViewer(Inquiry inquiry, InquirySender viewerRole) {
        return viewerRole == InquirySender.SELLER ? inquiry.isRead() : inquiry.isBuyerRead();
    }

    /** Seller sees buyer contact; buyer sees listing seller. */
    private static ContactMeta contactMeta(Inquiry inquiry, InquirySender viewerRole) {
        if (viewerRole == InquirySender.BUYER) {
            Car car = inquiry.getCar();
            String sellerName = car != null ? car.getSellerDisplayName() : null;
            String phone = null;
            String email = null;
            if (car != null && car.getDealer() != null) {
                // Salon's own public email — never the dealer's personal account login email.
                phone = car.getDealer().getPhone();
                email = car.getDealer().getEmail();
            } else if (car != null && car.getOwner() != null) {
                phone = car.getOwner().getPhone();
                email = car.getOwner().getEmail();
            }
            return new ContactMeta(
                    sellerName != null && !sellerName.isBlank() ? sellerName : "",
                    email != null ? email : "",
                    phone
            );
        }
        // Live from the buyer's current profile, not the name/email/phone snapshot taken
        // when the thread was created — otherwise a later profile edit (e.g. adding a
        // name after messaging with none set) never reaches sellers already on the thread.
        User buyer = inquiry.getBuyer();
        if (buyer != null) {
            return new ContactMeta(
                    buyerDisplayName(buyer),
                    StringUtils.hasText(buyer.getEmail()) ? buyer.getEmail().trim() : inquiry.getContactEmail(),
                    StringUtils.hasText(buyer.getPhone()) ? buyer.getPhone().trim() : inquiry.getContactPhone()
            );
        }
        return new ContactMeta(
                inquiry.getContactName(),
                inquiry.getContactEmail(),
                inquiry.getContactPhone()
        );
    }

    /** Name if set, else the phone number, else the email — same fallback order used when
     * the thread's initial snapshot was taken (see InquiryService#buildContactName). */
    private static String buyerDisplayName(User buyer) {
        StringBuilder name = new StringBuilder();
        if (StringUtils.hasText(buyer.getFirstName())) {
            name.append(buyer.getFirstName().trim());
        }
        if (StringUtils.hasText(buyer.getLastName())) {
            if (!name.isEmpty()) name.append(' ');
            name.append(buyer.getLastName().trim());
        }
        if (!name.isEmpty()) {
            return name.toString();
        }
        if (StringUtils.hasText(buyer.getPhone())) {
            return buyer.getPhone().trim();
        }
        if (StringUtils.hasText(buyer.getEmail())) {
            return buyer.getEmail().trim();
        }
        return "";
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

    private record ContactMeta(String name, String email, String phone) {}
}
