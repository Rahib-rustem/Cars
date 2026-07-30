package com.cars.notification;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Default when Redis is off — the session either lives on this instance or it doesn't exist. */
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.redis.enabled", havingValue = "false", matchIfMissing = true)
public class LocalNotificationRelay implements NotificationRelay {

    private final NotificationWebSocketHandler wsHandler;

    @Override
    public void publish(String username, Object payload) {
        wsHandler.sendToUser(username, payload);
    }
}
