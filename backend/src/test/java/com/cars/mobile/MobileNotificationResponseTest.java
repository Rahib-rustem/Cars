package com.cars.mobile;

import com.cars.notification.NotificationCategory;
import com.cars.notification.NotificationDto;
import com.cars.notification.NotificationType;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class MobileNotificationResponseTest {

    @Test
    void from_mapsEveryFieldIncludingUuidAsAString() {
        UUID id = UUID.randomUUID();
        LocalDateTime createdAt = LocalDateTime.of(2026, 1, 15, 10, 30);
        NotificationDto source = NotificationDto.builder()
                .id(id)
                .type(NotificationType.SUCCESS)
                .category(NotificationCategory.CAR_APPROVED)
                .title("Elanınız təsdiqləndi")
                .message("BMW X5 elanınız aktivləşdi.")
                .link("/listings/42")
                .metadata(Map.of("carId", 42))
                .read(false)
                .createdAt(createdAt)
                .build();

        MobileNotificationResponse mapped = MobileNotificationResponse.from(source);

        assertThat(mapped.id()).isEqualTo(id.toString());
        assertThat(mapped.type()).isEqualTo("SUCCESS");
        assertThat(mapped.category()).isEqualTo("CAR_APPROVED");
        assertThat(mapped.title()).isEqualTo("Elanınız təsdiqləndi");
        assertThat(mapped.message()).isEqualTo("BMW X5 elanınız aktivləşdi.");
        assertThat(mapped.link()).isEqualTo("/listings/42");
        assertThat(mapped.metadata()).containsEntry("carId", 42);
        assertThat(mapped.read()).isFalse();
        assertThat(mapped.createdAt()).isEqualTo(createdAt);
    }

    @Test
    void pageFrom_mapsContentAndPagingMetadata() {
        NotificationDto item = NotificationDto.builder()
                .id(UUID.randomUUID())
                .type(NotificationType.INFO)
                .category(NotificationCategory.SYSTEM)
                .title("Sistem bildirişi")
                .read(true)
                .build();
        Page<NotificationDto> page = new PageImpl<>(
                List.of(item), PageRequest.of(1, 20), 41);

        MobileNotificationPageResponse mapped = MobileNotificationPageResponse.from(page);

        assertThat(mapped.items()).hasSize(1);
        assertThat(mapped.items().get(0).title()).isEqualTo("Sistem bildirişi");
        assertThat(mapped.page()).isEqualTo(1);
        assertThat(mapped.totalItems()).isEqualTo(41);
        assertThat(mapped.hasNextPage()).isTrue();
    }
}
