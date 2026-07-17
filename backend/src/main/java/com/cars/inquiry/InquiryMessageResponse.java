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

    public static InquiryMessageResponse from(InquiryMessage message) {
        return InquiryMessageResponse.builder()
                .id(message.getId())
                .sender(message.getSender())
                .body(message.getBody())
                .createdAt(message.getCreatedAt())
                .build();
    }
}
