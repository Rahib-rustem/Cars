package com.cars.notification;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MobilePushDeliveryServiceTest {

    @Mock PushSubscriptionRepository subscriptions;
    @Mock MobilePushGateway gateway;
    @InjectMocks MobilePushDeliveryService service;

    @Test
    void deliver_sendsToEveryActiveDeviceAndRevokesInvalidToken() {
        UUID firstId = UUID.randomUUID();
        UUID secondId = UUID.randomUUID();
        when(subscriptions.findByUserIdAndRevokedAtIsNull(42L)).thenReturn(List.of(
                subscription(firstId, "token-a"),
                subscription(secondId, "token-b")));
        when(gateway.send(any(), eq("Title"), eq("Body"), any())).thenReturn(List.of(
                new MobilePushGateway.Result(true, false),
                new MobilePushGateway.Result(false, true)));

        service.deliver(new MobilePushEvent(
                42L, "Title", "Body", Map.of("category", "INQUIRY_RECEIVED")));

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<MobilePushGateway.Target>> targets =
                ArgumentCaptor.forClass(List.class);
        verify(gateway).send(
                targets.capture(), eq("Title"), eq("Body"),
                eq(Map.of("category", "INQUIRY_RECEIVED")));
        assertEquals(List.of("token-a", "token-b"),
                targets.getValue().stream().map(MobilePushGateway.Target::token).toList());
        verify(subscriptions).revokeInvalidSubscriptions(eq(List.of(secondId)), any(LocalDateTime.class));
    }

    @Test
    void deliver_withNoActiveDeviceDoesNotCallProvider() {
        when(subscriptions.findByUserIdAndRevokedAtIsNull(42L)).thenReturn(List.of());

        service.deliver(new MobilePushEvent(42L, "Title", "Body", Map.of()));

        verify(gateway, never()).send(any(), any(), any(), any());
    }

    @Test
    void deliver_providerFailureDoesNotEscapeOrRevokeTokens() {
        when(subscriptions.findByUserIdAndRevokedAtIsNull(42L))
                .thenReturn(List.of(subscription(UUID.randomUUID(), "token-a")));
        when(gateway.send(any(), any(), any(), any()))
                .thenThrow(new MobilePushDeliveryException("down", new RuntimeException()));

        service.deliver(new MobilePushEvent(42L, "Title", "Body", Map.of()));

        verify(subscriptions, never()).revokeInvalidSubscriptions(any(), any());
    }

    private PushSubscription subscription(UUID id, String token) {
        return PushSubscription.builder()
                .id(id)
                .providerToken(token)
                .deviceId("device-" + id)
                .platform("IOS")
                .tokenHash("hash-" + id)
                .locale("az")
                .appVersion("1.0.0")
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .lastSeenAt(LocalDateTime.now())
                .build();
    }
}
