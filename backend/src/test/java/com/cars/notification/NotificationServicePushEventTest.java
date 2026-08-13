package com.cars.notification;

import com.cars.admin.AdminPermissionService;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationServicePushEventTest {

    @Mock NotificationRepository notifications;
    @Mock UserRepository users;
    @Mock AdminPermissionService permissions;
    @Mock NotificationRelay relay;
    @Mock ApplicationEventPublisher events;

    @Test
    void send_publishesMinimalRoutePayloadWithoutSensitiveMetadata() {
        User user = User.builder().id(42L).email("owner@example.com").build();
        when(users.findById(42L)).thenReturn(Optional.of(user));
        when(notifications.save(any())).thenAnswer(invocation -> {
            Notification notification = invocation.getArgument(0);
            notification.setId(UUID.fromString("00000000-0000-0000-0000-000000000007"));
            return notification;
        });
        NotificationService service = new NotificationService(
                notifications, users, permissions, relay, events);

        service.send(
                42L,
                NotificationType.INFO,
                NotificationCategory.INQUIRY_RECEIVED,
                "New inquiry",
                "Open the conversation",
                "/account/inquiries",
                Map.of("inquiryId", 9L, "reason", "private moderation detail"));

        ArgumentCaptor<MobilePushEvent> event = ArgumentCaptor.forClass(MobilePushEvent.class);
        verify(events).publishEvent(event.capture());
        assertEquals("INQUIRY_RECEIVED", event.getValue().data().get("category"));
        assertEquals("9", event.getValue().data().get("inquiryId"));
        assertEquals("/account/inquiries", event.getValue().data().get("link"));
        assertFalse(event.getValue().data().containsKey("reason"));
    }
}
