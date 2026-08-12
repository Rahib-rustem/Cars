package com.cars.notification;

import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PushSubscriptionServiceTest {

    @Mock private PushSubscriptionRepository repository;
    @Mock private UserRepository userRepository;
    @InjectMocks private PushSubscriptionService service;

    @Test
    void register_upsertsOwnedDeviceAndReactivatesRotatedToken() {
        User user = User.builder().id(7L).enabled(true).build();
        when(userRepository.findById(7L)).thenReturn(Optional.of(user));
        when(repository.findByUserIdAndDeviceId(7L, "device-a")).thenReturn(Optional.empty());
        when(repository.save(any(PushSubscription.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        DeviceRegistrationResponse response = service.register(7L, request("device-a"));

        ArgumentCaptor<PushSubscription> saved = ArgumentCaptor.forClass(PushSubscription.class);
        verify(repository).save(saved.capture());
        assertEquals(7L, saved.getValue().getUser().getId());
        assertEquals("IOS", saved.getValue().getPlatform());
        assertEquals("az", saved.getValue().getLocale());
        assertNull(saved.getValue().getRevokedAt());
        assertEquals("device-a", response.deviceId());
        verify(repository).revokeTokenFromOtherDevices(
                saved.getValue().getTokenHash(), 7L, "device-a", saved.getValue().getUpdatedAt());
    }

    @Test
    void revoke_scopesMutationToAuthenticatedUserAndRequestedDevice() {
        service.revoke(11L, "device-owned-by-someone-else");

        ArgumentCaptor<java.time.LocalDateTime> revokedAt =
                ArgumentCaptor.forClass(java.time.LocalDateTime.class);
        verify(repository).revokeOwnedDevice(
                org.mockito.ArgumentMatchers.eq(11L),
                org.mockito.ArgumentMatchers.eq("device-owned-by-someone-else"),
                revokedAt.capture());
        assertTrue(revokedAt.getValue().isBefore(java.time.LocalDateTime.now().plusSeconds(1)));
    }

    private static RegisterDeviceRequest request(String deviceId) {
        return new RegisterDeviceRequest(
                deviceId,
                "IOS",
                "provider-token-with-sufficient-length-123456",
                "az",
                "1.0.0");
    }
}
