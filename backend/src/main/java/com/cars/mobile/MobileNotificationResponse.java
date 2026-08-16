package com.cars.mobile;

import com.cars.notification.NotificationDto;

import java.time.LocalDateTime;
import java.util.Map;

public record MobileNotificationResponse(
        String id,
        String type,
        String category,
        String title,
        String message,
        String link,
        Map<String, Object> metadata,
        boolean read,
        LocalDateTime createdAt
) {
    public static MobileNotificationResponse from(NotificationDto source) {
        return new MobileNotificationResponse(
                source.getId() == null ? null : source.getId().toString(),
                source.getType() == null ? null : source.getType().name(),
                source.getCategory() == null ? null : source.getCategory().name(),
                source.getTitle(),
                source.getMessage(),
                source.getLink(),
                source.getMetadata(),
                source.isRead(),
                source.getCreatedAt()
        );
    }
}
