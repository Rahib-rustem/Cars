package com.cars.notification;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.listener.ChannelTopic;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

/**
 * Fans a notification out to every backend instance via Redis pub/sub — whichever instance
 * actually holds the target user's WebSocket session delivers it; the rest no-op. Without this,
 * a notification triggered on instance A never reaches a user whose socket happens to be on
 * instance B (the notification row is still saved either way — this only affects the live push).
 */
@Component
@ConditionalOnProperty(name = "app.redis.enabled", havingValue = "true")
@Slf4j
public class RedisNotificationRelay implements NotificationRelay, MessageListener {

    private static final String CHANNEL = "ws-notifications";

    private final StringRedisTemplate redis;
    private final NotificationWebSocketHandler wsHandler;
    private final ObjectMapper objectMapper;
    private final RedisMessageListenerContainer listenerContainer;

    public RedisNotificationRelay(
            StringRedisTemplate redis,
            NotificationWebSocketHandler wsHandler,
            ObjectMapper objectMapper,
            RedisMessageListenerContainer listenerContainer
    ) {
        this.redis = redis;
        this.wsHandler = wsHandler;
        this.objectMapper = objectMapper;
        this.listenerContainer = listenerContainer;
    }

    @PostConstruct
    void subscribe() {
        listenerContainer.addMessageListener(this, new ChannelTopic(CHANNEL));
    }

    @Override
    public void publish(String username, Object payload) {
        try {
            String payloadJson = objectMapper.writeValueAsString(payload);
            String envelope = objectMapper.writeValueAsString(new RelayEnvelope(username, payloadJson));
            redis.convertAndSend(CHANNEL, envelope);
        } catch (Exception e) {
            log.error("Failed to publish WS notification for user={}", username, e);
        }
    }

    @Override
    public void onMessage(Message message, byte[] pattern) {
        try {
            RelayEnvelope envelope = objectMapper.readValue(
                    new String(message.getBody(), StandardCharsets.UTF_8), RelayEnvelope.class);
            wsHandler.sendRawToUser(envelope.username(), envelope.payloadJson());
        } catch (Exception e) {
            log.error("Failed to process WS relay message", e);
        }
    }

    private record RelayEnvelope(String username, String payloadJson) {}
}
