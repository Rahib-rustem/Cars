package com.cars.auth;

import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.SignatureException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** JwtUtil on its own: claims, signature, expiry, the logout-all cut-off, secret resolution. */
class JwtUtilTest {

    private static final String DEV_DEFAULT =
            "c2VjcmV0LWtleS1mb3ItY2Fycy1zYWxlcy1wbGF0Zm9ybS0yMDI2LXZlcnktbG9uZy1zZWNyZXQ=";

    private JwtUtil jwtUtil;
    private final UserDetails principal = User.withUsername("buyer@example.com").password("{noop}")
            .authorities("ROLE_BUYER").build();

    private static JwtUtil build(MockEnvironment env, String secret, String fallback, long expirationMs) {
        JwtUtil util = new JwtUtil(env);
        ReflectionTestUtils.setField(util, "jwtSecret", secret);
        ReflectionTestUtils.setField(util, "jwtSecretDevFallback", fallback);
        ReflectionTestUtils.setField(util, "jwtExpirationMs", expirationMs);
        util.resolveSecret();
        return util;
    }

    @BeforeEach
    void setUp() {
        jwtUtil = build(new MockEnvironment(), "", DEV_DEFAULT, 900_000);
    }

    @Test
    void token_carriesSubjectUidAndMillisecondIssueTime() {
        long before = System.currentTimeMillis();
        String token = jwtUtil.generateToken(principal, 42L);
        assertEquals("buyer@example.com", jwtUtil.extractUsername(token));
        assertEquals(42L, jwtUtil.extractUserId(token));
        assertTrue(jwtUtil.isTokenValidForUser(token, 42L, principal));
        assertFalse(jwtUtil.isTokenValidForUser(token, 43L, principal), "uid must match the loaded user");
        assertTrue(jwtUtil.isIssuedAfter(token,
                LocalDateTime.ofInstant(java.time.Instant.ofEpochMilli(before - 1), ZoneId.systemDefault())));
    }

    @Test
    void tokenOfAnotherKey_orTamperedSignature_isRejected() {
        JwtUtil other = build(new MockEnvironment(), "a-completely-different-plain-text-secret", "", 900_000);
        String foreign = other.generateToken(principal, 42L);
        assertThrows(SignatureException.class, () -> jwtUtil.extractUserId(foreign));

        String token = jwtUtil.generateToken(principal, 42L);
        String tampered = token.substring(0, token.length() - 2) + (token.endsWith("AA") ? "BB" : "AA");
        assertThrows(Exception.class, () -> jwtUtil.extractUserId(tampered));
    }

    @Test
    void expiredToken_throwsOnRead() {
        JwtUtil shortLived = build(new MockEnvironment(), "", DEV_DEFAULT, -1_000);
        String token = shortLived.generateToken(principal, 42L);
        assertThrows(ExpiredJwtException.class, () -> jwtUtil.isTokenValidForUser(token, 42L, principal));
    }

    @Test
    void isIssuedAfter_noCutoff_true_atOrBefore_false() {
        String token = jwtUtil.generateToken(principal, 42L);
        assertTrue(jwtUtil.isIssuedAfter(token, null));
        assertFalse(jwtUtil.isIssuedAfter(token, LocalDateTime.now().plusSeconds(1)));
        assertTrue(jwtUtil.isIssuedAfter(token, LocalDateTime.now().minusSeconds(5)));
    }

    @Test
    void isIssuedAfter_legacyTokenWithoutMsClaim_usesWholeSeconds() throws Exception {
        java.lang.reflect.Method keyMethod = JwtUtil.class.getDeclaredMethod("getSigningKey");
        keyMethod.setAccessible(true);
        javax.crypto.SecretKey key = (javax.crypto.SecretKey) keyMethod.invoke(jwtUtil);
        Date issued = new Date((System.currentTimeMillis() / 1000) * 1000 - 10_000); // 10 s ago, whole second
        String legacy = Jwts.builder().subject("buyer@example.com").claim("uid", 42L)
                .issuedAt(issued).expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(key).compact();

        LocalDateTime sameSecond = LocalDateTime.ofInstant(issued.toInstant().plusMillis(400), ZoneId.systemDefault());
        assertFalse(jwtUtil.isIssuedAfter(legacy, sameSecond), "a legacy token from the revoked second is out");
        LocalDateTime earlier = LocalDateTime.ofInstant(issued.toInstant().minusSeconds(2), ZoneId.systemDefault());
        assertTrue(jwtUtil.isIssuedAfter(legacy, earlier));
    }

    @Test
    void secret_prodRequiresOne_andRefusesTheKnownDevDefault() {
        MockEnvironment prod = new MockEnvironment();
        prod.setActiveProfiles("prod");
        assertThrows(IllegalStateException.class, () -> build(prod, "", DEV_DEFAULT, 900_000));
        assertThrows(IllegalStateException.class, () -> build(prod, DEV_DEFAULT, "", 900_000));
        build(prod, "a-real-production-secret-that-is-long-enough", "", 900_000);
    }

    @Test
    void secret_nonProdWithoutSecretAndWithoutFallback_failsFast() {
        assertThrows(IllegalStateException.class, () -> build(new MockEnvironment(), "", "", 900_000));
    }
}
