package com.cars.notification;

import com.cars.auth.RefreshTokenService;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.user.User;
import com.cars.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class PushSubscriptionService {

    private final PushSubscriptionRepository repository;
    private final UserRepository userRepository;

    @Transactional
    public DeviceRegistrationResponse register(Long userId, RegisterDeviceRequest request) {
        User user = userRepository.findById(userId)
                .filter(User::isEnabled)
                .orElseThrow(() -> ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED));
        LocalDateTime now = LocalDateTime.now();
        String tokenHash = RefreshTokenService.hash(request.pushToken());

        // A provider token must have one active owner. Account switches revoke the old binding.
        repository.revokeTokenFromOtherDevices(tokenHash, userId, request.deviceId(), now);
        PushSubscription subscription = repository.findByUserIdAndDeviceId(userId, request.deviceId())
                .orElseGet(() -> PushSubscription.builder()
                        .user(user)
                        .deviceId(request.deviceId())
                        .createdAt(now)
                        .build());
        subscription.setPlatform(request.platform());
        subscription.setProviderToken(request.pushToken());
        subscription.setTokenHash(tokenHash);
        subscription.setLocale(request.locale());
        subscription.setAppVersion(request.appVersion());
        subscription.setRevokedAt(null);
        subscription.setLastSeenAt(now);
        subscription.setUpdatedAt(now);
        repository.save(subscription);

        return new DeviceRegistrationResponse(
                subscription.getDeviceId(), subscription.getPlatform(), subscription.getLocale(),
                subscription.getAppVersion(), subscription.getCreatedAt());
    }

    /** "Log out of all devices": no phone keeps receiving this account's notifications. */
    @Transactional
    public void revokeAllForUser(Long userId) {
        repository.revokeAllForUser(userId, LocalDateTime.now());
    }

    @Transactional
    public void revoke(Long userId, String deviceId) {
        repository.revokeOwnedDevice(userId, deviceId, LocalDateTime.now());
    }
}
