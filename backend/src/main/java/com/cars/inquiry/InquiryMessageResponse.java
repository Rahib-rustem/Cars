package com.cars.inquiry;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class InquiryMessageResponse {
    private Long id;
    private InquirySender sender;
    private String body;
    private LocalDateTime createdAt;
    /** Salon side only: the team member who wrote a salon message. */
    @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
    private String sentByName;

    /** The salon sees which of its people answered; the buyer never gets the name. */
    public static InquiryMessageResponse from(InquiryMessage message, InquirySender viewerRole) {
        InquiryMessageResponse r = from(message);
        if (viewerRole == InquirySender.SELLER && message.getSender() == InquirySender.SELLER && message.getSentBy() != null) {
            var u = message.getSentBy();
            String name = java.util.stream.Stream.of(u.getFirstName(), u.getLastName())
                    .filter(x -> x != null && !x.isBlank()).reduce((a, b) -> a + " " + b).orElse(null);
            r.setSentByName(name);
        }
        return r;
    }

    public static InquiryMessageResponse from(InquiryMessage message) {
        return InquiryMessageResponse.builder()
                .id(message.getId())
                .sender(message.getSender())
                .body(message.getBody())
                .createdAt(message.getCreatedAt())
                .build();
    }
}
