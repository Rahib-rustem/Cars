package com.cars.config;

import com.cars.notification.NotificationWebSocketHandler;
import com.cars.notification.WsHandshakeInterceptor;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.util.StringUtils;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

import java.util.Arrays;

@Configuration
@EnableWebSocket
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketConfigurer {

    private final NotificationWebSocketHandler notificationHandler;
    private final WsHandshakeInterceptor wsHandshakeInterceptor;

    @Value("${app.websocket.allowed-origins:}")
    private String allowedOrigins;

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        var registration = registry.addHandler(notificationHandler, "/ws/notifications")
                .addInterceptors(wsHandshakeInterceptor);

        String[] origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(StringUtils::hasText)
                .toArray(String[]::new);

        if (origins.length > 0) {
            registration.setAllowedOrigins(origins);
        } else {
            // Dev fallback when unset — never use wildcard in production (prod sets CORS_ORIGINS).
            registration.setAllowedOriginPatterns("http://localhost:*", "http://127.0.0.1:*");
        }
    }
}
