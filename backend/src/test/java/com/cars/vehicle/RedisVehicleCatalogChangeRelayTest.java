package com.cars.vehicle;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.connection.RedisStandaloneConfiguration;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.util.concurrent.TimeUnit;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

/**
 * Simulates two backend instances sharing one Redis: a catalog write handled by instance B must
 * also refresh instance A's cache, not just its own — without this relay, instance A silently
 * keeps serving stale makes/models/generations until it happens to be hit by another write or
 * restarts. Redis is isolated in a Testcontainers-managed container.
 */
@Testcontainers
class RedisVehicleCatalogChangeRelayTest {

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

    private RedisVehicleCatalogChangeRelay newRelay(VehicleCatalogService service) {
        StringRedisTemplate template = new StringRedisTemplate(connectionFactory);
        template.afterPropertiesSet();
        RedisMessageListenerContainer container = new RedisMessageListenerContainer();
        container.setConnectionFactory(connectionFactory);
        container.afterPropertiesSet();
        container.start();
        RedisVehicleCatalogChangeRelay relay = new RedisVehicleCatalogChangeRelay(template, service, container);
        relay.subscribe(); // @PostConstruct only fires under Spring's container, not plain `new`
        return relay;
    }

    @Test
    void publishOnOneInstance_refreshesCacheOnEveryInstance() throws Exception {
        // "Instance A" — never touched by the write itself.
        VehicleCatalogService serviceA = mock(VehicleCatalogService.class);
        newRelay(serviceA);

        // "Instance B" — the one that actually handled the admin write.
        VehicleCatalogService serviceB = mock(VehicleCatalogService.class);
        RedisVehicleCatalogChangeRelay relayB = newRelay(serviceB);

        relayB.publish();

        long deadline = System.currentTimeMillis() + TimeUnit.SECONDS.toMillis(5);
        AssertionError lastFailure = null;
        while (System.currentTimeMillis() < deadline) {
            try {
                verify(serviceA, times(1)).refreshCache();
                lastFailure = null;
                break;
            } catch (AssertionError notYet) {
                lastFailure = notYet;
                Thread.sleep(50);
            }
        }
        if (lastFailure != null) {
            throw lastFailure;
        }

        // Redis pub/sub delivers to a subscriber's own publish too — the writing instance
        // refreshes itself the same way every other instance does, not via a separate direct call.
        verify(serviceB, times(1)).refreshCache();
    }
}
