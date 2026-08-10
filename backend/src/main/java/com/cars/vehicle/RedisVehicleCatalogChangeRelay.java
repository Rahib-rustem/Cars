package com.cars.vehicle;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.listener.ChannelTopic;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;
import org.springframework.stereotype.Component;

/**
 * Fans a catalog-changed signal out to every backend instance via Redis pub/sub — each instance
 * (including the one that made the write) is subscribed and reacts by refreshing its own local
 * cache. Same reasoning as RedisNotificationRelay, applied to VehicleCatalogService's in-memory
 * cache instead of WebSocket sessions.
 */
@Component
@ConditionalOnProperty(name = "app.redis.enabled", havingValue = "true")
@Slf4j
public class RedisVehicleCatalogChangeRelay implements VehicleCatalogChangeRelay, MessageListener {

    private static final String CHANNEL = "vehicle-catalog-changed";

    private final StringRedisTemplate redis;
    private final VehicleCatalogService vehicleCatalogService;
    private final RedisMessageListenerContainer listenerContainer;

    public RedisVehicleCatalogChangeRelay(
            StringRedisTemplate redis,
            VehicleCatalogService vehicleCatalogService,
            RedisMessageListenerContainer listenerContainer
    ) {
        this.redis = redis;
        this.vehicleCatalogService = vehicleCatalogService;
        this.listenerContainer = listenerContainer;
    }

    @PostConstruct
    void subscribe() {
        listenerContainer.addMessageListener(this, new ChannelTopic(CHANNEL));
    }

    @Override
    public void publish() {
        try {
            redis.convertAndSend(CHANNEL, "changed");
        } catch (Exception e) {
            log.error("Failed to publish vehicle catalog change signal", e);
        }
    }

    @Override
    public void onMessage(Message message, byte[] pattern) {
        try {
            vehicleCatalogService.refreshCache();
        } catch (Exception e) {
            log.error("Failed to refresh vehicle catalog cache after change signal", e);
        }
    }
}
