package com.cars.notification;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.List;
import java.util.UUID;

public interface PushSubscriptionRepository extends JpaRepository<PushSubscription, UUID> {

    Optional<PushSubscription> findByUserIdAndDeviceId(Long userId, String deviceId);

    List<PushSubscription> findByUserIdAndRevokedAtIsNull(Long userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update PushSubscription p set p.revokedAt = :now, p.updatedAt = :now " +
            "where p.id in :ids and p.revokedAt is null")
    int revokeInvalidSubscriptions(
            @Param("ids") List<UUID> ids,
            @Param("now") LocalDateTime now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update PushSubscription p set p.revokedAt = :now, p.updatedAt = :now " +
            "where p.tokenHash = :tokenHash and p.revokedAt is null " +
            "and (p.user.id <> :userId or p.deviceId <> :deviceId)")
    int revokeTokenFromOtherDevices(
            @Param("tokenHash") String tokenHash,
            @Param("userId") Long userId,
            @Param("deviceId") String deviceId,
            @Param("now") LocalDateTime now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update PushSubscription p set p.revokedAt = :now, p.updatedAt = :now " +
            "where p.user.id = :userId and p.revokedAt is null")
    int revokeAllForUser(@Param("userId") Long userId, @Param("now") LocalDateTime now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update PushSubscription p set p.revokedAt = :now, p.updatedAt = :now " +
            "where p.user.id = :userId and p.deviceId = :deviceId and p.revokedAt is null")
    int revokeOwnedDevice(
            @Param("userId") Long userId,
            @Param("deviceId") String deviceId,
            @Param("now") LocalDateTime now);
}
