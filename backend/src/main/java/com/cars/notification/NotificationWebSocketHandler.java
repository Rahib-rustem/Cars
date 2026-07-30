package com.cars.notification;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

/**
 * Manages WebSocket sessions keyed by username.
 * Multiple tabs / devices share the same username key.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class NotificationWebSocketHandler extends TextWebSocketHandler {

    // username → open sessions (supports multiple tabs)
    private final Map<String, Set<WebSocketSession>> sessionsByUsername = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper;

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        String username = (String) session.getAttributes().get("username");
        if (username != null) {
            sessionsByUsername
                    .computeIfAbsent(username, k -> new CopyOnWriteArraySet<>())
                    .add(session);
            log.debug("WS connected: user={} session={}", username, session.getId());
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        String username = (String) session.getAttributes().get("username");
        if (username != null) {
            Set<WebSocketSession> sessions = sessionsByUsername.get(username);
            if (sessions != null) {
                sessions.remove(session);
                if (sessions.isEmpty()) {
                    sessionsByUsername.remove(username);
                }
            }
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        // Handle ping from client to keep connection alive
        if ("ping".equals(message.getPayload())) {
            try {
                session.sendMessage(new TextMessage("pong"));
            } catch (Exception ignored) {
            }
        }
    }

    /**
     * Send a notification payload to all sessions of a given username on THIS instance only.
     * Callers that need delivery regardless of which instance holds the session should go
     * through {@link NotificationRelay} instead — it's this instance's local half.
     */
    public void sendToUser(String username, Object payload) {
        String json;
        try {
            json = objectMapper.writeValueAsString(payload);
        } catch (Exception e) {
            log.error("Failed to serialize WS payload for user={}", username, e);
            return;
        }
        sendRawToUser(username, json);
    }

    /** Same as {@link #sendToUser}, but for a payload that's already serialized JSON. */
    public void sendRawToUser(String username, String json) {
        Set<WebSocketSession> sessions = sessionsByUsername.get(username);
        if (sessions == null || sessions.isEmpty()) return;

        TextMessage message = new TextMessage(json);
        sessions.removeIf(session -> {
            if (!session.isOpen()) return true;
            try {
                session.sendMessage(message);
                return false;
            } catch (Exception e) {
                log.warn("Failed to send WS message to session={}: {}", session.getId(), e.getMessage());
                return true;
            }
        });
    }

    /**
     * Broadcast a payload to ALL connected users (e.g. system announcements).
     */
    public void broadcast(Object payload) {
        sessionsByUsername.keySet().forEach(username -> sendToUser(username, payload));
    }

    public int getConnectedUserCount() {
        return sessionsByUsername.size();
    }
}
