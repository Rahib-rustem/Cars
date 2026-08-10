package com.cars.notification;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.UUID;

/**
 * Redis-backed so the ticket works regardless of which EB instance issues it vs. which one
 * CloudFront happens to route the WebSocket handshake to (same reasoning as RedisNotificationRelay).
 */
@Component
@ConditionalOnProperty(name = "app.redis.enabled", havingValue = "true")
public class RedisWsTicketStore implements WsTicketStore {

    private static final Duration TTL = Duration.ofSeconds(30);
    private static final String KEY_PREFIX = "ws-ticket:";

    private final StringRedisTemplate redis;

    public RedisWsTicketStore(StringRedisTemplate redis) {
        this.redis = redis;
    }

    @Override
    public String issue(Long userId, String username) {
        String ticket = UUID.randomUUID().toString();
        redis.opsForValue().set(KEY_PREFIX + ticket, userId + ":" + username, TTL);
        return ticket;
    }

    @Override
    public Ticket consume(String ticket) {
        if (ticket == null || ticket.isBlank()) return null;
        String value = redis.opsForValue().getAndDelete(KEY_PREFIX + ticket);
        if (value == null) return null;
        int sep = value.indexOf(':');
        if (sep < 0) return null;
        try {
            Long userId = Long.valueOf(value.substring(0, sep));
            String username = value.substring(sep + 1);
            return new Ticket(userId, username);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
