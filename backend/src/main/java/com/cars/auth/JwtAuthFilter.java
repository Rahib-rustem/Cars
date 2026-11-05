package com.cars.auth;

import com.cars.user.User;
import com.cars.user.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;
    private final UserRepository userRepository;
    private final AuthCookieService authCookieService;

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {

        final String token = resolveToken(request);
        if (token == null) {
            filterChain.doFilter(request, response);
            return;
        }

        final String email;
        final Long userId;
        try {
            email = jwtUtil.extractUsername(token);
            userId = jwtUtil.extractUserId(token);
        } catch (Exception e) {
            filterChain.doFilter(request, response);
            return;
        }

        if (email == null || SecurityContextHolder.getContext().getAuthentication() != null) {
            filterChain.doFilter(request, response);
            return;
        }

        User user = userId != null
                ? userRepository.findById(userId).orElse(null)
                : userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            filterChain.doFilter(request, response);
            return;
        }

        // Disabled accounts must not keep a live session even with a valid JWT cookie.
        if (!user.isEnabled()) {
            authCookieService.clearAccessToken(response);
            filterChain.doFilter(request, response);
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

        if (!jwtUtil.isTokenValidForUser(token, user.getId(), principal)) {
            filterChain.doFilter(request, response);
            return;
        }

        // "Log out of all devices" ends access tokens already handed out, not just refresh tokens.
        if (!jwtUtil.isIssuedAfter(token, user.getSessionsRevokedAt())) {
            authCookieService.clearAccessToken(response);
            filterChain.doFilter(request, response);
            return;
        }

        UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                user,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))
        );
        authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
        SecurityContextHolder.getContext().setAuthentication(authToken);

        filterChain.doFilter(request, response);
    }

    /**
     * Browser sessions remain cookie-only. Bearer tokens are accepted exclusively on the
     * versioned native API boundary so adding mobile support cannot silently weaken the web
     * cookie + CSRF contract.
     */
    private String resolveToken(HttpServletRequest request) {
        if (request.getRequestURI().startsWith("/api/mobile/")) {
            String authorization = request.getHeader("Authorization");
            if (authorization != null && authorization.startsWith("Bearer ")) {
                String bearer = authorization.substring("Bearer ".length()).trim();
                return bearer.isEmpty() ? null : bearer;
            }
            return null;
        }
        return authCookieService.readAccessToken(request);
    }
}
