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
import org.springframework.web.util.UriComponentsBuilder;

import java.util.List;
import java.util.Map;

/**
 * Authenticates WebSocket handshakes via HttpOnly ACCESS_TOKEN cookie, falling back to a
 * short-lived {@code ?ticket=} (see WsTicketStore) when the handshake arrives cross-origin —
 * e.g. through the CloudFront domain fronting the backend for WS, where the browser won't send
 * our same-site cookie. A raw JWT is still never accepted via query string (leaks via
 * logs/Referer); a ticket is single-use and worthless a few seconds after issue.
 */
@Component
@RequiredArgsConstructor
public class WsHandshakeInterceptor implements HandshakeInterceptor {

    private final JwtUtil jwtUtil;
    private final AuthCookieService authCookieService;
    private final UserRepository userRepository;
    private final WsTicketStore wsTicketStore;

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
        if (token != null) {
            authenticateByToken(token, attributes);
            return true;
        }

        String ticket = firstQueryParam(request, "ticket");
        if (ticket != null) {
            WsTicketStore.Ticket resolved = wsTicketStore.consume(ticket);
            if (resolved != null) {
                User user = userRepository.findById(resolved.userId()).orElse(null);
                if (user != null && user.isEnabled()) {
                    attributes.put("username", resolved.username());
                    attributes.put("userId", user.getId());
                }
            }
        }
        return true;
    }

    private void authenticateByToken(String token, Map<String, Object> attributes) {
        try {
            String username = jwtUtil.extractUsername(token);
            if (username == null) {
                return;
            }

            User user = userRepository.findByEmail(username).orElse(null);
            if (user == null || !user.isEnabled()) {
                return;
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
                return;
            }

            attributes.put("username", username);
            attributes.put("userId", user.getId());
        } catch (Exception ignored) {
            // Unauthenticated connections are allowed; they receive no user notifications.
        }
    }

    private static String firstQueryParam(ServerHttpRequest request, String name) {
        List<String> values = UriComponentsBuilder.fromUri(request.getURI())
                .build()
                .getQueryParams()
                .get(name);
        return values == null || values.isEmpty() ? null : values.get(0);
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
