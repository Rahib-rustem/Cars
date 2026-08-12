package com.cars.notification;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.connection.RedisStandaloneConfiguration;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Simulates two backend instances sharing one Redis: a notification published via instance B's
 * relay must reach a WebSocket session that only exists on instance A. Without this relay (the
 * pre-fix behavior), instance B would call its own empty session map and silently drop it —
 * the user simply never gets the live push (the DB row is still saved, so it's not lost, just
 * not real-time). Requires a real Redis reachable at REDIS_HOST:REDIS_PORT (default localhost:6379).
 */
@Testcontainers
class RedisNotificationRelayTest {

    @Container
    private static final GenericContainer<?> REDIS = new GenericContainer<>(DockerImageName.parse("redis:7-alpine"))
            .withExposedPorts(6379);

    private static LettuceConnectionFactory connectionFactory;

    @BeforeAll
    static void startConnection() {
        connectionFactory = new LettuceConnectionFactory(
                new RedisStandaloneConfiguration(REDIS.getHost(), REDIS.getMappedPort(6379))
        );
        connectionFactory.afterPropertiesSet();
    }

    @AfterAll
    static void stopConnection() {
        connectionFactory.destroy();
    }

    private RedisNotificationRelay newRelay(NotificationWebSocketHandler handler, ObjectMapper mapper) {
        StringRedisTemplate template = new StringRedisTemplate(connectionFactory);
        template.afterPropertiesSet();
        RedisMessageListenerContainer container = new RedisMessageListenerContainer();
        container.setConnectionFactory(connectionFactory);
        container.afterPropertiesSet();
        container.start();
        RedisNotificationRelay relay = new RedisNotificationRelay(template, handler, mapper, container);
        relay.subscribe(); // @PostConstruct only fires under Spring's container, not plain `new`
        return relay;
    }

    @Test
    void publishOnOneInstance_deliversToSessionHeldByAnotherInstance() throws Exception {
        ObjectMapper mapper = new ObjectMapper();

        // "Instance A" — holds the user's real WebSocket session.
        NotificationWebSocketHandler handlerA = new NotificationWebSocketHandler(mapper);
        WebSocketSession session = mock(WebSocketSession.class);
        when(session.getAttributes()).thenReturn(Map.of("username", "relay-test@example.com"));
        when(session.isOpen()).thenReturn(true);
        AtomicReference<String> received = new AtomicReference<>();
        doAnswer(inv -> {
            received.set(((TextMessage) inv.getArgument(0)).getPayload());
            return null;
        }).when(session).sendMessage(any());
        handlerA.afterConnectionEstablished(session);
        newRelay(handlerA, mapper);

        // "Instance B" — no session for this user, only the publishing side is exercised.
        NotificationWebSocketHandler handlerB = new NotificationWebSocketHandler(mapper);
        RedisNotificationRelay relayB = newRelay(handlerB, mapper);

        relayB.publish("relay-test@example.com", Map.of("title", "Salam"));

        long deadline = System.currentTimeMillis() + TimeUnit.SECONDS.toMillis(5);
        while (received.get() == null && System.currentTimeMillis() < deadline) {
            Thread.sleep(50);
        }

        assertNotNull(received.get(), "instance A should have received the push relayed via Redis from instance B");
        assertEquals(mapper.writeValueAsString(Map.of("title", "Salam")), received.get());
    }
}
