package com.cars.notification;

import com.cars.auth.AuthCookieService;
import com.cars.auth.JwtUtil;
import com.cars.user.User;
import com.cars.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import java.util.Map;

/**
 * Authenticates WebSocket handshakes via HttpOnly ACCESS_TOKEN cookie only.
 * Query {@code ?token=} is intentionally not accepted (leaks via logs/Referer).
 */
@Component
@RequiredArgsConstructor
public class WsHandshakeInterceptor implements HandshakeInterceptor {

    private final JwtUtil jwtUtil;
    private final AuthCookieService authCookieService;
    private final UserRepository userRepository;

    @Override
    public boolean beforeHandshake(
            ServerHttpRequest request,
            ServerHttpResponse response,
            WebSocketHandler wsHandler,
            Map<String, Object> attributes
    ) {
        if (!(request instanceof ServletServerHttpRequest servletRequest)) {
            return true;
        }

        String token = authCookieService.readAccessToken(servletRequest.getServletRequest());
        if (token == null) {
            return true;
        }

        try {
            String username = jwtUtil.extractUsername(token);
            if (username == null) {
                return true;
            }

            User user = userRepository.findByEmail(username).orElse(null);
            if (user == null || !user.isEnabled()) {
                return true;
            }

            UserDetails principal = org.springframework.security.core.userdetails.User
                    .withUsername(user.getEmail())
                    .password(user.getPassword() != null && !user.getPassword().isBlank()
                            ? user.getPassword()
                            : "{noop}")
                    .disabled(!user.isEnabled())
                    .authorities("ROLE_" + user.getRole().name())
                    .build();

            if (!jwtUtil.isTokenValid(token, principal)) {
                return true;
            }

            attributes.put("username", username);
            attributes.put("userId", user.getId());
        } catch (Exception ignored) {
            // Unauthenticated connections are allowed; they receive no user notifications.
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
}
