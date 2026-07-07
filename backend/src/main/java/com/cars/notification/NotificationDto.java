package com.cars.notification;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
public class NotificationDto {
    private UUID id;
    private NotificationType type;
    private NotificationCategory category;
    private String title;
    private String message;
    private String link;
    private Map<String, Object> metadata;
    private boolean read;
    private LocalDateTime createdAt;

    public static NotificationDto from(Notification n) {
        return NotificationDto.builder()
                .id(n.getId())
                .type(n.getType())
                .category(n.getCategory())
                .title(n.getTitle())
                .message(n.getMessage())
                .link(n.getLink())
                .metadata(n.getMetadata())
                .read(n.isRead())
                .createdAt(n.getCreatedAt())
                .build();
    }
}
