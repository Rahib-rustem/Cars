package com.cars.auth;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Function;

@Component
public class JwtUtil {

    private static final String ISSUED_AT_MS = "iat_ms";

    private static final String KNOWN_INSECURE_DEFAULT =
            "c2VjcmV0LWtleS1mb3ItY2Fycy1zYWxlcy1wbGF0Zm9ybS0yMDI2LXZlcnktbG9uZy1zZWNyZXQ=";

    private final Environment environment;

    @Value("${app.jwt.secret:}")
    private String jwtSecret;

    @Value("${app.jwt.secret-dev-fallback:}")
    private String jwtSecretDevFallback;

    @Value("${app.jwt.expiration-ms}")
    private long jwtExpirationMs;

    public JwtUtil(Environment environment) {
        this.environment = environment;
    }

    @PostConstruct
    void resolveSecret() {
        boolean prod = environment.matchesProfiles("prod");
        if (jwtSecret == null || jwtSecret.isBlank()) {
            if (prod) {
                throw new IllegalStateException("JWT_SECRET is required in production");
            }
            if (jwtSecretDevFallback == null || jwtSecretDevFallback.isBlank()) {
                throw new IllegalStateException("app.jwt.secret-dev-fallback is empty");
            }
            jwtSecret = jwtSecretDevFallback;
        }
        if (prod && KNOWN_INSECURE_DEFAULT.equals(jwtSecret.trim())) {
            throw new IllegalStateException(
                    "JWT_SECRET must not use the known development default in production");
        }
    }

    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(decodeSecretKey(jwtSecret));
    }

    /** Accepts Base64-encoded secrets (prod) or plain text (dev), always ≥256 bits for HS256. */
    private byte[] decodeSecretKey(String secret) {
        try {
            byte[] decoded = Base64.getDecoder().decode(secret);
            if (decoded.length >= 32) {
                return decoded;
            }
        } catch (IllegalArgumentException ignored) {
            // Not valid Base64 — fall through to plain-text derivation
        }
        return sha256(secret.getBytes(StandardCharsets.UTF_8));
    }

    private byte[] sha256(byte[] input) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(input);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }

    public String generateToken(UserDetails userDetails) {
        return generateToken(userDetails, null);
    }

    public String generateToken(UserDetails userDetails, Long userId) {
        Map<String, Object> claims = new HashMap<>();
        if (userId != null) claims.put("uid", userId);
        // iat has second precision — this lets "log out of all devices" end a token issued
        // a moment before it without also ending a sign-in a moment after it
        claims.put(ISSUED_AT_MS, System.currentTimeMillis());
        return Jwts.builder()
                .claims(claims)
                .subject(userDetails.getUsername())
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + jwtExpirationMs))
                .signWith(getSigningKey())
                .compact();
    }

    public String extractUsername(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    public Long extractUserId(String token) {
        Number value = extractClaim(token, claims -> claims.get("uid", Number.class));
        return value == null ? null : value.longValue();
    }

    /** False when the token was issued at or before {@code revokedAt}. */
    public boolean isIssuedAfter(String token, LocalDateTime revokedAt) {
        if (revokedAt == null) return true;
        Instant cutoff = revokedAt.atZone(ZoneId.systemDefault()).toInstant();
        Number issuedAtMs = extractClaim(token, claims -> claims.get(ISSUED_AT_MS, Number.class));
        if (issuedAtMs != null) {
            return Instant.ofEpochMilli(issuedAtMs.longValue()).isAfter(cutoff);
        }
        // tokens from before the millisecond claim: only the whole-second iat is known
        Date issuedAt = extractClaim(token, Claims::getIssuedAt);
        if (issuedAt == null) return false;
        return issuedAt.toInstant().isAfter(cutoff.truncatedTo(ChronoUnit.SECONDS));
    }

    public boolean isTokenValid(String token, UserDetails userDetails) {
        final String username = extractUsername(token);
        return username.equals(userDetails.getUsername()) && !isTokenExpired(token);
    }

    public boolean isTokenValidForUser(String token, Long userId, UserDetails userDetails) {
        Long tokenUserId = extractUserId(token);
        if (tokenUserId != null) {
            return tokenUserId.equals(userId) && !isTokenExpired(token);
        }
        return isTokenValid(token, userDetails);
    }

    private boolean isTokenExpired(String token) {
        return extractExpiration(token).before(new Date());
    }

    private Date extractExpiration(String token) {
        return extractClaim(token, Claims::getExpiration);
    }

    private <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        final Claims claims = extractAllClaims(token);
        return claimsResolver.apply(claims);
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
