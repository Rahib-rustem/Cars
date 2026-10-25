package com.cars.auth;

import com.cars.auth.dto.AuthResponse;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.user.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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

    @Value("${app.jwt.refresh-expiration-ms:2592000000}")
    private long refreshExpirationMs;

    public RefreshTokenService(
            RefreshTokenRepository refreshTokenRepository,
            JwtUtil jwtUtil
    ) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.jwtUtil = jwtUtil;
    }

    /** Issue a new opaque refresh token for the user (does not revoke existing sessions). */
    @Transactional
    public String issue(User user) {
        return issue(user, RefreshTokenContext.web());
    }

    @Transactional
    public String issue(User user, RefreshTokenContext context) {
        if (context.clientType() == RefreshTokenContext.ClientType.MOBILE
                && context.deviceId() != null) {
            refreshTokenRepository.revokeActiveForUserDevice(
                    user.getId(), context.deviceId(), LocalDateTime.now());
        }
        String raw = generateRawToken();
        refreshTokenRepository.save(RefreshToken.builder()
                .user(user)
                .tokenHash(hash(raw))
                .sessionId(context.sessionId())
                .clientType(context.clientType())
                .deviceId(context.deviceId())
                .platform(context.platform())
                .appVersion(context.appVersion())
                .expiresAt(LocalDateTime.now().plusSeconds(refreshExpirationMs / 1000))
                .build());
        return raw;
    }

    /**
     * Validate + rotate refresh token. Reuse of a revoked token revokes all sessions for that user.
     */
    @Transactional(noRollbackFor = com.cars.common.ApiException.class)
    public AuthSession rotate(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_REFRESH_INVALID);
        }

        String hash = hash(rawRefreshToken);
        RefreshToken existing = refreshTokenRepository.findByTokenHashForUpdate(hash)
                .orElseThrow(() -> ApiErrors.unauthorized(ErrorCode.AUTH_REFRESH_INVALID));

        if (existing.getRevokedAt() != null) {
            // noRollbackFor commits this theft response before the unauthorized error escapes.
            // Other devices remain signed in; only the compromised rotation chain is killed.
            refreshTokenRepository.revokeActiveSession(existing.getSessionId(), LocalDateTime.now());
            throw ApiErrors.unauthorized(ErrorCode.AUTH_REFRESH_REUSED);
        }
        if (existing.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_REFRESH_EXPIRED);
        }

        User user = existing.getUser();
        if (!user.isEnabled()) {
            refreshTokenRepository.revokeAllActiveForUser(user.getId(), LocalDateTime.now());
            throw ApiErrors.unauthorized(ErrorCode.AUTH_ACCOUNT_DISABLED);
        }

        existing.setRevokedAt(LocalDateTime.now());
        RefreshTokenContext context = new RefreshTokenContext(
                existing.getSessionId(),
                existing.getClientType(),
                existing.getDeviceId(),
                existing.getPlatform(),
                existing.getAppVersion());
        String newRefresh = issue(user, context.nextGeneration());

        String password = user.getPassword() != null && !user.getPassword().isBlank()
                ? user.getPassword()
                : "{noop}";
        String accessToken = jwtUtil.generateToken(
                org.springframework.security.core.userdetails.User
                        .withUsername(user.getEmail())
                        .password(password)
                        .authorities("ROLE_" + user.getRole().name())
                        .build(),
                user.getId()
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

    /** True when the raw token belongs to {@code userId} and is neither revoked nor expired. */
    @Transactional(readOnly = true)
    public boolean isActiveForUser(String rawRefreshToken, Long userId) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank() || userId == null) return false;
        return refreshTokenRepository.findByTokenHash(hash(rawRefreshToken))
                .filter(token -> token.getRevokedAt() == null)
                .filter(token -> token.getExpiresAt().isAfter(LocalDateTime.now()))
                .filter(token -> userId.equals(token.getUser().getId()))
                .isPresent();
    }

    @Transactional
    public void revoke(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) return;
        refreshTokenRepository.findByTokenHashForUpdate(hash(rawRefreshToken))
                .ifPresent(token -> refreshTokenRepository.revokeActiveSession(
                        token.getSessionId(), LocalDateTime.now()));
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
