package com.cars.auth;

import com.cars.auth.dto.AuthResponse;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.user.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class RefreshTokenService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtUtil jwtUtil;
    private final TransactionTemplate requiresNewTx;

    @Value("${app.jwt.refresh-expiration-ms:2592000000}")
    private long refreshExpirationMs;

    public RefreshTokenService(
            RefreshTokenRepository refreshTokenRepository,
            JwtUtil jwtUtil,
            PlatformTransactionManager transactionManager
    ) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.jwtUtil = jwtUtil;
        this.requiresNewTx = new TransactionTemplate(transactionManager);
        this.requiresNewTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    /** Issue a new opaque refresh token for the user (does not revoke existing sessions). */
    @Transactional
    public String issue(User user) {
        String raw = generateRawToken();
        refreshTokenRepository.save(RefreshToken.builder()
                .user(user)
                .tokenHash(hash(raw))
                .expiresAt(LocalDateTime.now().plusSeconds(refreshExpirationMs / 1000))
                .build());
        return raw;
    }

    /**
     * Validate + rotate refresh token. Reuse of a revoked token revokes all sessions for that user.
     */
    @Transactional
    public AuthSession rotate(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_REFRESH_INVALID);
        }

        String hash = hash(rawRefreshToken);
        RefreshToken existing = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> ApiErrors.unauthorized(ErrorCode.AUTH_REFRESH_INVALID));

        if (existing.getRevokedAt() != null) {
            // Commit revoke-all in a nested TX — the unauthorized throw must not roll it back.
            Long userId = existing.getUser().getId();
            requiresNewTx.executeWithoutResult(status ->
                    refreshTokenRepository.revokeAllActiveForUser(userId, LocalDateTime.now()));
            throw ApiErrors.unauthorized(ErrorCode.AUTH_REFRESH_REUSED);
        }
        if (existing.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_REFRESH_EXPIRED);
        }

        User user = existing.getUser();
        if (!user.isEnabled()) {
            Long userId = user.getId();
            requiresNewTx.executeWithoutResult(status ->
                    refreshTokenRepository.revokeAllActiveForUser(userId, LocalDateTime.now()));
            throw ApiErrors.unauthorized(ErrorCode.AUTH_ACCOUNT_DISABLED);
        }

        existing.setRevokedAt(LocalDateTime.now());
        String newRefresh = issue(user);

        String password = user.getPassword() != null && !user.getPassword().isBlank()
                ? user.getPassword()
                : "{noop}";
        String accessToken = jwtUtil.generateToken(
                org.springframework.security.core.userdetails.User
                        .withUsername(user.getEmail())
                        .password(password)
                        .authorities("ROLE_" + user.getRole().name())
                        .build()
        );

        // Body is unused by refresh clients (cookies only); keep minimal for consistency.
        AuthResponse body = AuthResponse.builder()
                .userId(user.getId())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .phone(user.getPhone())
                .role(user.getRole())
                .build();

        return new AuthSession(body, accessToken, newRefresh);
    }

    @Transactional
    public void revoke(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) return;
        refreshTokenRepository.findByTokenHash(hash(rawRefreshToken)).ifPresent(token -> {
            if (token.getRevokedAt() == null) {
                token.setRevokedAt(LocalDateTime.now());
            }
        });
    }

    @Transactional
    public void revokeAllForUser(Long userId) {
        if (userId == null) return;
        refreshTokenRepository.revokeAllActiveForUser(userId, LocalDateTime.now());
    }

    private static String generateRawToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /** Hash raw refresh token for at-rest storage (also used for OTP / reset tokens). */
    public static String hash(String raw) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}
