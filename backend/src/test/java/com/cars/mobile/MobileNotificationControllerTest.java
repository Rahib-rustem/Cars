package com.cars.mobile;

import com.cars.notification.NotificationCategory;
import com.cars.notification.NotificationDto;
import com.cars.notification.NotificationService;
import com.cars.notification.NotificationType;
import com.cars.user.Role;
import com.cars.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Same style as MobileDealerControllerTest — this controller is a thin mirror of
 * NotificationController's endpoints under the mobile Bearer-token namespace (see its class
 * javadoc for why: the general /api/notifications endpoints are cookie-session only, mobile
 * can't reach them). NotificationServiceTest already covers the actual notification business
 * rules, so this only needs to prove the controller delegates to the right user id/args.
 */
class MobileNotificationControllerTest {

    private NotificationService notificationService;
    private MobileNotificationController controller;
    private User user;

    @BeforeEach
    void setUp() {
        notificationService = mock(NotificationService.class);
        controller = new MobileNotificationController(notificationService,
                org.mockito.Mockito.mock(com.cars.notification.NotificationPreferenceService.class));
        user = User.builder().id(42L).phone("+994501112233").role(Role.BUYER).build();
    }

    @Test
    void getNotifications_mapsTheServicesPageForThisUser() {
        NotificationDto dto = NotificationDto.builder()
                .id(UUID.randomUUID())
                .type(NotificationType.INFO)
                .category(NotificationCategory.SYSTEM)
                .title("Sistem bildirişi")
                .read(false)
                .build();
        when(notificationService.getNotifications(eq(42L), any()))
                .thenReturn(new PageImpl<>(List.of(dto), PageRequest.of(0, 20), 1));

        var response = controller.getNotifications(user, PageRequest.of(0, 20));

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(1, response.getBody().items().size());
        assertEquals("Sistem bildirişi", response.getBody().items().get(0).title());
    }

    @Test
    void getUnreadCount_returnsTheServicesCountForThisUser() {
        when(notificationService.getUnreadCount(42L)).thenReturn(5L);

        var response = controller.getUnreadCount(user);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(Map.of("count", 5L), response.getBody());
    }

    @Test
    void markRead_delegatesToServiceForThisUserAndId() {
        UUID id = UUID.randomUUID();

        var response = controller.markNotificationRead(id, user);

        assertEquals(HttpStatus.NO_CONTENT, response.getStatusCode());
        verify(notificationService).markRead(42L, id);
    }

    @Test
    void markAllRead_delegatesToServiceForThisUser() {
        var response = controller.markAllRead(user);

        assertEquals(HttpStatus.NO_CONTENT, response.getStatusCode());
        verify(notificationService).markAllRead(42L);
    }
}
