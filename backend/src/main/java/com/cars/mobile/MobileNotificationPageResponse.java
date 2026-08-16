package com.cars.mobile;

import com.cars.notification.NotificationDto;
import org.springframework.data.domain.Page;

import java.util.List;

public record MobileNotificationPageResponse(
        List<MobileNotificationResponse> items,
        int page,
        int size,
        long totalItems,
        int totalPages,
        boolean hasNextPage
) {
    public static MobileNotificationPageResponse from(Page<NotificationDto> source) {
        return new MobileNotificationPageResponse(
                source.getContent().stream().map(MobileNotificationResponse::from).toList(),
                source.getNumber(),
                source.getSize(),
                source.getTotalElements(),
                source.getTotalPages(),
                source.hasNext()
        );
    }
}
