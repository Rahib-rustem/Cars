package com.cars.notification;

import com.cars.auth.AuthCookieService;
import com.cars.auth.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import java.util.Map;

/**
 * Authenticates WebSocket handshakes via HttpOnly ACCESS_TOKEN cookie
 * (query ?token= is accepted only as a legacy fallback).
 */
@Component
@RequiredArgsConstructor
public class WsHandshakeInterceptor implements HandshakeInterceptor {

    private final JwtUtil jwtUtil;
    private final AuthCookieService authCookieService;

    @Override
    public boolean beforeHandshake(
            ServerHttpRequest request,
            ServerHttpResponse response,
            WebSocketHandler wsHandler,
            Map<String, Object> attributes
    ) {
        String token = null;
        if (request instanceof ServletServerHttpRequest servletRequest) {
            token = authCookieService.readAccessToken(servletRequest.getServletRequest());
        }
        if (token == null) {
            token = readQueryToken(request.getURI().getQuery());
        }

        if (token != null) {
            try {
                String username = jwtUtil.extractUsername(token);
                if (username != null) {
                    attributes.put("username", username);
                    attributes.put("token", token);
                }
            } catch (Exception ignored) {
                // Unauthenticated connections are allowed; they receive no user notifications.
            }
        }
        return true;
    }

    @Override
    public void afterHandshake(
            ServerHttpRequest request,
            ServerHttpResponse response,
            WebSocketHandler wsHandler,
            Exception exception
    ) {
    }

    private static String readQueryToken(String query) {
        if (query == null || query.isBlank()) return null;
        for (String param : query.split("&")) {
            String[] kv = param.split("=", 2);
            if (kv.length == 2 && "token".equals(kv[0]) && !kv[1].isBlank()) {
                return kv[1];
            }
        }
        return null;
    }
}
