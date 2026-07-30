package com.cars.notification;

/**
 * Delivers a live notification push to a user, regardless of which backend instance actually
 * holds their WebSocket session. {@link LocalNotificationRelay} is the single-instance default;
 * {@link RedisNotificationRelay} fans it out across instances when {@code app.redis.enabled=true}
 * (same flag {@code RateLimitStore} already uses).
 */
public interface NotificationRelay {

    void publish(String username, Object payload);
}
