package com.cars.auth;

import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Auth over real HTTP: the full Spring Security filter chain (CSRF, JwtAuthFilter, SecurityConfig
 * rules), real controllers, real PostgreSQL (Testcontainers, test profile). Case IDs in
 * docs/flows/auth/CASES.md point at the test names here.
 *
 * CSRF is always the real thing here: {@link #csrf()} fetches GET /api/auth/csrf and echoes the
 * XSRF-TOKEN cookie as X-XSRF-TOKEN, exactly like the browser client. spring-security-test's
 * csrf() post-processor is deliberately NOT used: it permanently swaps the context's CSRF
 * repository for a session-based test one, after which no request in that cached context gets
 * an XSRF-TOKEN cookie any more. That is also why this class has its own context (the marker
 * property) — SessionRevocationIntegrationTest uses that post-processor in the shared one.
 *
 * The code is not exposed in this context (app.otp.expose-code-in-response=false), so OTP codes
 * are seeded straight into otp_codes (hash of a known code); /otp/send is exercised for its own
 * contract (limits, CSRF, validation, hashing at rest).
 *
 * Tests named *_BUG are expected-behaviour tests for open bugs (🐞 in CASES.md, FLOW-HEALTH.md).
 * They were run once without @Disabled and seen failing; remove @Disabled together with the fix.
 */
@SpringBootTest(properties = "auth.test.context=real-csrf")
@AutoConfigureMockMvc
class AuthHttpIntegrationTest {

    private static final String CODE = "424242";
    private static final AtomicInteger IP_COUNTER = new AtomicInteger(1);

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private RefreshTokenService refreshTokenService;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private ObjectMapper objectMapper;

    private final List<String> phones = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (String phone : phones) {
            for (Long id : jdbcTemplate.queryForList("SELECT id FROM users WHERE phone = ?", Long.class, phone)) {
                jdbcTemplate.update("DELETE FROM push_subscriptions WHERE user_id = ?", id);
                jdbcTemplate.update("DELETE FROM refresh_tokens WHERE user_id = ?", id);
                jdbcTemplate.update("DELETE FROM users WHERE id = ?", id);
            }
            jdbcTemplate.update("DELETE FROM otp_codes WHERE phone = ?", phone);
        }
        phones.clear();
    }

    // ─── helpers ────────────────────────────────────────────────────────────

    private String newPhone() {
        String phone = "+99455" + (1000000 + ThreadLocalRandom.current().nextInt(9000000));
        phones.add(phone);
        return phone;
    }

    /** Public-looking but unique client IP — MockMvc's remote address is 127.0.0.1 (private), so
     * ClientIp takes X-Forwarded-For; unique per call keeps the per-IP limiter out of the way. */
    private static String newIp() {
        return "203.0." + (IP_COUNTER.incrementAndGet() % 250) + "." + ThreadLocalRandom.current().nextInt(1, 250);
    }

    /** Real double-submit CSRF, as the browser does it: fresh cookie from /api/auth/csrf + header. */
    private RequestPostProcessor csrf() throws Exception {
        Cookie token = mockMvc.perform(get("/api/auth/csrf")).andReturn().getResponse().getCookie("XSRF-TOKEN");
        assertNotNull(token, "GET /api/auth/csrf must set XSRF-TOKEN");
        return request -> {
            Cookie[] existing = request.getCookies() == null ? new Cookie[0] : request.getCookies();
            Cookie[] all = java.util.Arrays.copyOf(existing, existing.length + 1);
            all[existing.length] = token;
            request.setCookies(all);
            request.addHeader("X-XSRF-TOKEN", token.getValue());
            return request;
        };
    }

    private void seedOtp(String phone, String code, LocalDateTime expiresAt) {
        jdbcTemplate.update(
                "INSERT INTO otp_codes (phone, code, expires_at, attempts, used, created_at) VALUES (?, ?, ?, 0, false, ?)",
                phone, RefreshTokenService.hash(code), expiresAt, LocalDateTime.now());
    }

    private User createUser(String phone, Role role, boolean enabled, String rawPassword) {
        return userRepository.save(User.builder()
                .email("auth-http-" + System.nanoTime() + "@example.com")
                .firstName("Auth")
                .lastName("Http")
                .phone(phone)
                .password(rawPassword == null ? "" : passwordEncoder.encode(rawPassword))
                .role(role)
                .enabled(enabled)
                .build());
    }

    private String accessToken(User user) {
        return jwtUtil.generateToken(org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail()).password("{noop}")
                .authorities("ROLE_" + user.getRole().name()).build(), user.getId());
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder builder, Object body)
            throws Exception {
        return builder.contentType(MediaType.APPLICATION_JSON)
                .content(new ObjectMapper().writeValueAsString(body));
    }

    private static String setCookie(MvcResult result, String name) {
        return result.getResponse().getHeaders("Set-Cookie").stream()
                .filter(c -> c.startsWith(name + "="))
                .findFirst().orElse(null);
    }

    private static String cookieValue(String setCookieHeader) {
        String first = setCookieHeader.split(";", 2)[0];
        return first.substring(first.indexOf('=') + 1);
    }

    private JsonNode body(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    private MvcResult sendOtp(String phone, String ip) throws Exception {
        return mockMvc.perform(json(post("/api/auth/otp/send"), Map.of("phone", phone))
                        .with(csrf()).header("X-Forwarded-For", ip))
                .andReturn();
    }

    // ─── full web flow with real cookies (no test shortcuts for CSRF) ──────

    @Test
    void webOtpFlow_realCsrfCookie_sendVerifyMeRefreshLogout() throws Exception {
        String phone = newPhone();

        // 1. CSRF bootstrap — anonymous GET, readable (not HttpOnly) cookie at path /
        MvcResult csrfResult = mockMvc.perform(get("/api/auth/csrf")).andExpect(status().isOk()).andReturn();
        Cookie xsrf = csrfResult.getResponse().getCookie("XSRF-TOKEN");
        assertNotNull(xsrf);
        assertFalse(xsrf.isHttpOnly(), "SPA must be able to read XSRF-TOKEN");
        assertEquals("/", xsrf.getPath());
        assertEquals(body(csrfResult).get("token").asText(), xsrf.getValue(), "no XOR masking: cookie == token");

        // 2. send
        mockMvc.perform(json(post("/api/auth/otp/send"), Map.of("phone", phone))
                        .cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue()).header("X-Forwarded-For", newIp()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("OTP sent"))
                .andExpect(jsonPath("$.code").doesNotExist());
        // the real code is random and not exposed in this context — replace it with a known one
        jdbcTemplate.update("DELETE FROM otp_codes WHERE phone = ?", phone);
        seedOtp(phone, CODE, LocalDateTime.now().plusMinutes(5));

        // 3. verify → session cookies, body without any token
        MvcResult verify = mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", phone, "code", CODE))
                        .cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("BUYER"))
                .andExpect(jsonPath("$.phone").value(phone))
                .andReturn();
        assertTrue(body(verify).path("token").isMissingNode() || body(verify).path("token").isNull(),
                "web auth must never put a token in the response body");
        String access = setCookie(verify, AuthCookieService.ACCESS_TOKEN_COOKIE);
        String refresh = setCookie(verify, AuthCookieService.REFRESH_TOKEN_COOKIE);
        assertNotNull(access);
        assertNotNull(refresh);
        assertTrue(access.contains("HttpOnly") && access.contains("Path=/;") && access.contains("Max-Age=900")
                && access.contains("SameSite=Lax"), access);
        assertTrue(refresh.contains("HttpOnly") && refresh.contains("Path=/api/auth")
                && refresh.contains("Max-Age=2592000") && refresh.contains("SameSite=Lax"), refresh);
        Cookie accessCookie = new Cookie(AuthCookieService.ACCESS_TOKEN_COOKIE, cookieValue(access));
        Cookie refreshCookie = new Cookie(AuthCookieService.REFRESH_TOKEN_COOKIE, cookieValue(refresh));

        // 4. me
        mockMvc.perform(get("/api/auth/me").cookie(accessCookie, refreshCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value(phone));

        // 5. refresh rotates
        MvcResult rotated = mockMvc.perform(post("/api/auth/refresh")
                        .cookie(xsrf, refreshCookie).header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isOk())
                .andReturn();
        String newRefresh = cookieValue(setCookie(rotated, AuthCookieService.REFRESH_TOKEN_COOKIE));
        assertNotEquals(refreshCookie.getValue(), newRefresh);
        assertNotNull(setCookie(rotated, AuthCookieService.ACCESS_TOKEN_COOKIE));

        // 6. logout clears both cookies and revokes the session family
        MvcResult logout = mockMvc.perform(post("/api/auth/logout")
                        .cookie(xsrf, new Cookie(AuthCookieService.REFRESH_TOKEN_COOKIE, newRefresh))
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isOk())
                .andReturn();
        assertTrue(setCookie(logout, AuthCookieService.ACCESS_TOKEN_COOKIE).contains("Max-Age=0"));
        assertTrue(setCookie(logout, AuthCookieService.REFRESH_TOKEN_COOKIE).contains("Max-Age=0"));
        mockMvc.perform(post("/api/auth/refresh").with(csrf())
                        .cookie(new Cookie(AuthCookieService.REFRESH_TOKEN_COOKIE, newRefresh)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.refresh_reused"));
    }

    // ─── OTP send ───────────────────────────────────────────────────────────

    @Test
    void otpSend_withoutCsrf_isForbidden() throws Exception {
        // a CSRF refusal names itself (auth.csrf_invalid), not a permission problem (2026-11-26, R3)
        mockMvc.perform(json(post("/api/auth/otp/send"), Map.of("phone", newPhone())))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("auth.csrf_invalid"));
    }

    @Test
    void otpSend_withMismatchedCsrfHeader_isForbidden() throws Exception {
        mockMvc.perform(json(post("/api/auth/otp/send"), Map.of("phone", newPhone()))
                        .cookie(new Cookie("XSRF-TOKEN", "cookie-value"))
                        .header("X-XSRF-TOKEN", "other-value"))
                .andExpect(status().isForbidden());
    }

    @Test
    void otpSend_validation_emptyMissingAndWrongFormat() throws Exception {
        mockMvc.perform(json(post("/api/auth/otp/send"), Map.of()).with(csrf()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.phone").value("validation.required"));
        mockMvc.perform(json(post("/api/auth/otp/send"), Map.of("phone", "")).with(csrf()))
                .andExpect(status().isBadRequest());
        for (String bad : List.of("+15551234567", "+99412345", "+994121234567", "abc", "+9945012345678")) {
            mockMvc.perform(json(post("/api/auth/otp/send"), Map.of("phone", bad)).with(csrf()))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.phone").value("validation.phone"));
        }
        mockMvc.perform(post("/api/auth/otp/send").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{not json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("request.body_invalid"));
    }

    @Test
    void otpSend_storesOnlyTheHashAndFiveMinuteExpiry() throws Exception {
        String phone = newPhone();
        MvcResult result = sendOtp(phone, newIp());
        assertEquals(200, result.getResponse().getStatus());

        Map<String, Object> row = jdbcTemplate.queryForMap(
                "SELECT code, expires_at, created_at FROM otp_codes WHERE phone = ?", phone);
        String stored = (String) row.get("code");
        assertEquals(64, stored.length(), "SHA-256 hex, never the 6 raw digits");
        assertFalse(stored.matches("\\d{6}"));
        LocalDateTime expires = ((java.sql.Timestamp) row.get("expires_at")).toLocalDateTime();
        LocalDateTime created = ((java.sql.Timestamp) row.get("created_at")).toLocalDateTime();
        long seconds = java.time.Duration.between(created, expires).getSeconds();
        assertTrue(seconds >= 295 && seconds <= 305, "expiry ≈ 5 minutes, was " + seconds + "s");
    }

    @Test
    void otpSend_perPhoneLimit_fourthWithinTenMinutes_is409() throws Exception {
        String phone = newPhone();
        for (int i = 0; i < 3; i++) {
            assertEquals(200, sendOtp(phone, newIp()).getResponse().getStatus());
        }
        MvcResult fourth = sendOtp(phone, newIp());
        assertEquals(409, fourth.getResponse().getStatus());
        assertEquals("auth.otp_rate_limit", body(fourth).get("code").asText());
        assertEquals(3, jdbcTemplate.queryForObject("SELECT COUNT(*) FROM otp_codes WHERE phone = ?", Long.class, phone));
    }

    @Test
    void otpSend_perPhoneLimit_olderSendsOutsideTheWindowDoNotCount() throws Exception {
        String phone = newPhone();
        for (int i = 0; i < 3; i++) {
            jdbcTemplate.update("INSERT INTO otp_codes (phone, code, expires_at, created_at) VALUES (?, ?, ?, ?)",
                    phone, RefreshTokenService.hash("000000"), LocalDateTime.now().minusMinutes(6),
                    LocalDateTime.now().minusMinutes(11));
        }
        assertEquals(200, sendOtp(phone, newIp()).getResponse().getStatus());
    }

    @Test
    void otpSend_perIpLimit_eleventhSendFromOneIp_is409() throws Exception {
        String ip = newIp();
        for (int i = 0; i < 10; i++) {
            assertEquals(200, sendOtp(newPhone(), ip).getResponse().getStatus(), "send " + (i + 1));
        }
        String phone = newPhone();
        MvcResult blocked = sendOtp(phone, ip);
        assertEquals(409, blocked.getResponse().getStatus());
        assertEquals("auth.otp_rate_limit", body(blocked).get("code").asText());
        assertEquals(0, jdbcTemplate.queryForObject("SELECT COUNT(*) FROM otp_codes WHERE phone = ?", Long.class, phone),
                "a blocked send stores nothing");
        // another IP is not affected
        assertEquals(200, sendOtp(newPhone(), newIp()).getResponse().getStatus());
    }

    @Test
    void otpSend_publicRemoteAddress_ignoresSpoofedForwardedFor() throws Exception {
        // behind no trusted proxy the real peer address wins — rotating X-Forwarded-For must not
        // buy a fresh IP budget
        String realIp = newIp();
        for (int i = 0; i < 10; i++) {
            MvcResult r = mockMvc.perform(json(post("/api/auth/otp/send"), Map.of("phone", newPhone()))
                            .with(csrf()).with(req -> { req.setRemoteAddr(realIp); return req; })
                            .header("X-Forwarded-For", newIp()))
                    .andReturn();
            assertEquals(200, r.getResponse().getStatus());
        }
        MvcResult blocked = mockMvc.perform(json(post("/api/auth/otp/send"), Map.of("phone", newPhone()))
                        .with(csrf()).with(req -> { req.setRemoteAddr(realIp); return req; })
                        .header("X-Forwarded-For", newIp()))
                .andReturn();
        assertEquals(409, blocked.getResponse().getStatus());
    }

    /** 🐞 AUTH-OTP-030: the backend keys OTP rows and users by the phone string exactly as sent.
     * The pattern accepts 0501234567 / 501234567 / 994501234567 / +994501234567 for one number,
     * so a direct API caller gets 3 sends per format (12 instead of 3) per 10 minutes. */
    @Test
    void otpSend_sameNumberInAnotherFormat_sharesTheLimit_BUG() throws Exception {
        String e164 = newPhone();
        String local = "0" + e164.substring(4);
        phones.add(local);
        for (int i = 0; i < 3; i++) {
            assertEquals(200, sendOtp(e164, newIp()).getResponse().getStatus());
        }
        assertEquals(409, sendOtp(local, newIp()).getResponse().getStatus(),
                "the same number written as 0XXXXXXXXX must hit the same per-phone limit");
    }

    // ─── OTP verify ─────────────────────────────────────────────────────────

    @Test
    void otpVerify_withoutCsrf_isForbidden() throws Exception {
        String phone = newPhone();
        seedOtp(phone, CODE, LocalDateTime.now().plusMinutes(5));
        mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", phone, "code", CODE)))
                .andExpect(status().isForbidden());
        assertEquals(Boolean.FALSE, jdbcTemplate.queryForObject(
                "SELECT used FROM otp_codes WHERE phone = ?", Boolean.class, phone));
    }

    @Test
    void otpVerify_validation_codeLengthAndPhone() throws Exception {
        String phone = newPhone();
        for (String code : List.of("12345", "1234567", "")) {
            mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", phone, "code", code)).with(csrf()))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("validation.failed"));
        }
        mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", "12", "code", CODE)).with(csrf()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.phone").value("validation.phone"));
    }

    @Test
    void otpVerify_noCodeWasSent_is401OtpExpired() throws Exception {
        mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", newPhone(), "code", CODE)).with(csrf()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.otp_expired"));
    }

    @Test
    void otpVerify_expiredCode_is401OtpExpired_andNoSession() throws Exception {
        String phone = newPhone();
        seedOtp(phone, CODE, LocalDateTime.now().minusSeconds(1));
        MvcResult result = mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", phone, "code", CODE))
                        .with(csrf()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.otp_expired"))
                .andReturn();
        assertNull(setCookie(result, AuthCookieService.ACCESS_TOKEN_COOKIE));
        assertTrue(userRepository.findByPhone(phone).isEmpty(), "no account created on a failed verify");
    }

    @Test
    void otpVerify_wrongCode_401Invalid_thenAfterThreeTheLimit_evenForTheRightCode() throws Exception {
        String phone = newPhone();
        seedOtp(phone, CODE, LocalDateTime.now().plusMinutes(5));
        for (int i = 0; i < 3; i++) {
            mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", phone, "code", "000000")).with(csrf()))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("auth.otp_invalid"));
        }
        mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", phone, "code", CODE)).with(csrf()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.otp_limit_exceeded"));
        assertEquals(3, jdbcTemplate.queryForObject("SELECT attempts FROM otp_codes WHERE phone = ?", Integer.class, phone));
    }

    @Test
    void otpVerify_afterResend_onlyTheNewestCodeWorks() throws Exception {
        String phone = newPhone();
        jdbcTemplate.update(
                "INSERT INTO otp_codes (phone, code, expires_at, created_at) VALUES (?, ?, ?, ?)",
                phone, RefreshTokenService.hash("111111"), LocalDateTime.now().plusMinutes(4),
                LocalDateTime.now().minusMinutes(1));
        seedOtp(phone, "222222", LocalDateTime.now().plusMinutes(5));

        mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", phone, "code", "111111")).with(csrf()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.otp_invalid"));
        mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", phone, "code", "222222")).with(csrf()))
                .andExpect(status().isOk());
    }

    @Test
    void otpVerify_codeIsSingleUse() throws Exception {
        String phone = newPhone();
        seedOtp(phone, CODE, LocalDateTime.now().plusMinutes(5));
        mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", phone, "code", CODE)).with(csrf()))
                .andExpect(status().isOk());
        mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", phone, "code", CODE)).with(csrf()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.otp_expired"));
    }

    @Test
    void otpVerify_existingAccount_signsIntoIt_noSecondAccount() throws Exception {
        String phone = newPhone();
        User existing = createUser(phone, Role.DEALER, true, null);
        seedOtp(phone, CODE, LocalDateTime.now().plusMinutes(5));

        mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", phone, "code", CODE)).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(existing.getId()))
                .andExpect(jsonPath("$.role").value("DEALER"));
        assertEquals(1, jdbcTemplate.queryForObject("SELECT COUNT(*) FROM users WHERE phone = ?", Long.class, phone));
    }

    @Test
    void otpVerify_newPhone_createsBuyerWithPlaceholderEmailAndNoPassword() throws Exception {
        String phone = newPhone();
        seedOtp(phone, CODE, LocalDateTime.now().plusMinutes(5));
        mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", phone, "code", CODE)).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("BUYER"))
                .andExpect(jsonPath("$.email").value(phone + "@otp.placeholder"));
        User created = userRepository.findByPhone(phone).orElseThrow();
        assertEquals("", created.getPassword());
        assertTrue(Boolean.TRUE.equals(created.getPhoneVerified()));
    }

    @Test
    void otpVerify_disabledAccount_is401_noCookies_andTheCodeStaysUnused() throws Exception {
        String phone = newPhone();
        createUser(phone, Role.BUYER, false, null);
        seedOtp(phone, CODE, LocalDateTime.now().plusMinutes(5));

        MvcResult result = mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", phone, "code", CODE))
                        .with(csrf()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.account_disabled"))
                .andReturn();
        assertNull(setCookie(result, AuthCookieService.ACCESS_TOKEN_COOKIE));
        assertEquals(0, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM refresh_tokens r JOIN users u ON u.id = r.user_id WHERE u.phone = ?",
                Long.class, phone));
        assertEquals(Boolean.FALSE, jdbcTemplate.queryForObject(
                "SELECT used FROM otp_codes WHERE phone = ?", Boolean.class, phone),
                "the verify transaction rolls back, so the code is not burned");
    }

    /** 🐞 AUTH-OTP-031: an ADMIN account with a phone gets a full ADMIN session from an SMS code
     * alone — the admin panel's password is bypassed. Expected: OTP never yields an ADMIN session. */
    @Test
    @Disabled("🐞 AUTH-OTP-031 — OTP signs admins in without their password; owner decision pending")
    void otpVerify_adminPhone_mustNotIssueAnAdminSession_BUG() throws Exception {
        String phone = newPhone();
        createUser(phone, Role.ADMIN, true, "Admin-Passw0rd!");
        seedOtp(phone, CODE, LocalDateTime.now().plusMinutes(5));

        MvcResult result = mockMvc.perform(json(post("/api/auth/otp/verify"), Map.of("phone", phone, "code", CODE))
                        .with(csrf()))
                .andReturn();
        assertNotEquals(200, result.getResponse().getStatus(),
                "admin accounts sign in with email + password only: " + result.getResponse().getContentAsString());
    }

    /** 🐞 AUTH-OTP-032: users.phone is not unique (admin staff phone, data imports). With two
     * accounts on one phone, findByPhone throws and OTP send answers 500 — that phone can never
     * sign in. Expected: a clear, non-5xx outcome. */
    @Test
    @Disabled("🐞 AUTH-OTP-032 — duplicate users.phone turns OTP into a 500; see FLOW-HEALTH.md")
    void otpSend_phoneSharedByTwoAccounts_doesNotCrash_BUG() throws Exception {
        String phone = newPhone();
        createUser(phone, Role.BUYER, true, null);
        createUser(phone, Role.ADMIN, true, "Admin-Passw0rd!");
        int status = sendOtp(phone, newIp()).getResponse().getStatus();
        assertTrue(status < 500, "OTP send for a shared phone answered " + status);
    }

    // ─── JwtAuthFilter: forged / expired / foreign tokens ──────────────────

    @Test
    void accessToken_signedWithAnotherKey_isIgnored() throws Exception {
        User user = createUser(newPhone(), Role.BUYER, true, null);
        String forged = Jwts.builder()
                .subject(user.getEmail()).claim("uid", user.getId()).claim("iat_ms", System.currentTimeMillis())
                .issuedAt(new Date()).expiration(new Date(System.currentTimeMillis() + 900_000))
                .signWith(Keys.hmacShaKeyFor("another-secret-another-secret-another-secret!!".getBytes(StandardCharsets.UTF_8)))
                .compact();
        mockMvc.perform(get("/api/auth/me").cookie(new Cookie(AuthCookieService.ACCESS_TOKEN_COOKIE, forged)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.unauthorized"));
    }

    @Test
    void accessToken_withTamperedPayload_isIgnored() throws Exception {
        User victim = createUser(newPhone(), Role.ADMIN, true, "x-Passw0rd!");
        User attacker = createUser(newPhone(), Role.BUYER, true, null);
        String[] parts = accessToken(attacker).split("\\.");
        String payload = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8)
                .replace("\"uid\":" + attacker.getId(), "\"uid\":" + victim.getId());
        String tampered = parts[0] + "." + Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8)) + "." + parts[2];
        mockMvc.perform(get("/api/auth/me").cookie(new Cookie(AuthCookieService.ACCESS_TOKEN_COOKIE, tampered)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void accessToken_unsignedAlgNone_isIgnored() throws Exception {
        User user = createUser(newPhone(), Role.BUYER, true, null);
        String header = Base64.getUrlEncoder().withoutPadding()
                .encodeToString("{\"alg\":\"none\"}".getBytes(StandardCharsets.UTF_8));
        String payload = Base64.getUrlEncoder().withoutPadding().encodeToString(
                ("{\"sub\":\"" + user.getEmail() + "\",\"uid\":" + user.getId() + ",\"exp\":"
                        + (System.currentTimeMillis() / 1000 + 900) + "}").getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(get("/api/auth/me").cookie(new Cookie(AuthCookieService.ACCESS_TOKEN_COOKIE, header + "." + payload + ".")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void accessToken_expired_isIgnored() throws Exception {
        User user = createUser(newPhone(), Role.BUYER, true, null);
        String expired = Jwts.builder()
                .subject(user.getEmail()).claim("uid", user.getId())
                .issuedAt(new Date(System.currentTimeMillis() - 1_000_000))
                .expiration(new Date(System.currentTimeMillis() - 1_000))
                .signWith(signingKeyOfThisApp())
                .compact();
        mockMvc.perform(get("/api/auth/me").cookie(new Cookie(AuthCookieService.ACCESS_TOKEN_COOKIE, expired)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void accessToken_garbageOrOfADeletedUser_isIgnored() throws Exception {
        mockMvc.perform(get("/api/auth/me").cookie(new Cookie(AuthCookieService.ACCESS_TOKEN_COOKIE, "not.a.jwt")))
                .andExpect(status().isUnauthorized());
        User user = createUser(newPhone(), Role.BUYER, true, null);
        String token = accessToken(user);
        jdbcTemplate.update("DELETE FROM users WHERE id = ?", user.getId());
        mockMvc.perform(get("/api/auth/me").cookie(new Cookie(AuthCookieService.ACCESS_TOKEN_COOKIE, token)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void disabledAccount_withAValidAccessCookie_is401_andTheCookieIsCleared() throws Exception {
        User user = createUser(newPhone(), Role.BUYER, true, null);
        String token = accessToken(user);
        user.setEnabled(false);
        userRepository.saveAndFlush(user);

        MvcResult result = mockMvc.perform(get("/api/auth/me").cookie(new Cookie(AuthCookieService.ACCESS_TOKEN_COOKIE, token)))
                .andExpect(status().isUnauthorized())
                .andReturn();
        String cleared = setCookie(result, AuthCookieService.ACCESS_TOKEN_COOKIE);
        assertNotNull(cleared);
        assertTrue(cleared.contains("Max-Age=0"));
    }

    @Test
    void cookieOnAMobileEndpoint_isNotAccepted() throws Exception {
        User user = createUser(newPhone(), Role.BUYER, true, null);
        mockMvc.perform(get("/api/mobile/v1/auth/me")
                        .cookie(new Cookie(AuthCookieService.ACCESS_TOKEN_COOKIE, accessToken(user))))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/mobile/v1/auth/me").header("Authorization", "Bearer "))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/mobile/v1/auth/me").header("Authorization", "Basic " + accessToken(user)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void roleChangeAppliesOnTheNextRequest_tokenRoleIsNotTrusted() throws Exception {
        User user = createUser(newPhone(), Role.BUYER, true, null);
        String buyerToken = accessToken(user);
        user.setRole(Role.DEALER);
        userRepository.saveAndFlush(user);
        // the filter loads the role from the database — the BUYER token now acts as DEALER
        mockMvc.perform(get("/api/auth/me").cookie(new Cookie(AuthCookieService.ACCESS_TOKEN_COOKIE, buyerToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("DEALER"));
    }

    private javax.crypto.SecretKey signingKeyOfThisApp() {
        try {
            java.lang.reflect.Method m = JwtUtil.class.getDeclaredMethod("getSigningKey");
            m.setAccessible(true);
            return (javax.crypto.SecretKey) m.invoke(jwtUtil);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }

    // ─── web refresh / logout / me / ws-ticket ─────────────────────────────

    @Test
    void webRefresh_errors() throws Exception {
        mockMvc.perform(post("/api/auth/refresh").with(csrf()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.refresh_invalid"));

        User user = createUser(newPhone(), Role.BUYER, true, null);
        String token = refreshTokenService.issue(user);
        mockMvc.perform(post("/api/auth/refresh").cookie(new Cookie(AuthCookieService.REFRESH_TOKEN_COOKIE, token)))
                .andExpect(status().isForbidden());

        jdbcTemplate.update("UPDATE refresh_tokens SET expires_at = ? WHERE token_hash = ?",
                LocalDateTime.now().minusSeconds(1), RefreshTokenService.hash(token));
        mockMvc.perform(post("/api/auth/refresh").with(csrf())
                        .cookie(new Cookie(AuthCookieService.REFRESH_TOKEN_COOKIE, token)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.refresh_expired"));

        String live = refreshTokenService.issue(user);
        user.setEnabled(false);
        userRepository.saveAndFlush(user);
        mockMvc.perform(post("/api/auth/refresh").with(csrf())
                        .cookie(new Cookie(AuthCookieService.REFRESH_TOKEN_COOKIE, live)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.account_disabled"));
    }

    @Test
    void webRefresh_reuseOfARotatedCookie_is401Reused_andEndsThatSession() throws Exception {
        User user = createUser(newPhone(), Role.BUYER, true, null);
        String first = refreshTokenService.issue(user);
        MvcResult rotated = mockMvc.perform(post("/api/auth/refresh").with(csrf())
                        .cookie(new Cookie(AuthCookieService.REFRESH_TOKEN_COOKIE, first)))
                .andExpect(status().isOk()).andReturn();
        String second = cookieValue(setCookie(rotated, AuthCookieService.REFRESH_TOKEN_COOKIE));

        mockMvc.perform(post("/api/auth/refresh").with(csrf())
                        .cookie(new Cookie(AuthCookieService.REFRESH_TOKEN_COOKIE, first)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.refresh_reused"));
        mockMvc.perform(post("/api/auth/refresh").with(csrf())
                        .cookie(new Cookie(AuthCookieService.REFRESH_TOKEN_COOKIE, second)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.refresh_reused"));
    }

    @Test
    void webLogout_needsCsrf_butNotASession() throws Exception {
        mockMvc.perform(post("/api/auth/logout"))
                .andExpect(status().isForbidden());
        MvcResult anonymous = mockMvc.perform(post("/api/auth/logout").with(csrf()))
                .andExpect(status().isOk()).andReturn();
        assertTrue(setCookie(anonymous, AuthCookieService.ACCESS_TOKEN_COOKIE).contains("Max-Age=0"));
        mockMvc.perform(post("/api/auth/logout").with(csrf())
                        .cookie(new Cookie(AuthCookieService.REFRESH_TOKEN_COOKIE, "unknown-token")))
                .andExpect(status().isOk());
    }

    @Test
    void wsTicket_anonymous401_signedIn200() throws Exception {
        mockMvc.perform(post("/api/auth/ws-ticket").with(csrf()))
                .andExpect(status().isUnauthorized());
        User user = createUser(newPhone(), Role.BUYER, true, null);
        mockMvc.perform(post("/api/auth/ws-ticket").with(csrf())
                        .cookie(new Cookie(AuthCookieService.ACCESS_TOKEN_COOKIE, accessToken(user))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ticket").isNotEmpty());
    }

    // ─── password login (admin panel; leftover for dealers) ────────────────

    private MvcResult login(String email, String password, String ip) throws Exception {
        return mockMvc.perform(json(post("/api/auth/login"), Map.of("email", email, "password", password))
                        .with(csrf()).header("X-Forwarded-For", ip))
                .andReturn();
    }

    @Test
    void login_success_setsBothCookies_failure401_disabled401() throws Exception {
        User user = createUser(newPhone(), Role.ADMIN, true, "Admin-Passw0rd!");
        MvcResult ok = login(user.getEmail(), "Admin-Passw0rd!", newIp());
        assertEquals(200, ok.getResponse().getStatus());
        assertEquals("ADMIN", body(ok).get("role").asText());
        assertNotNull(setCookie(ok, AuthCookieService.ACCESS_TOKEN_COOKIE));
        assertNotNull(setCookie(ok, AuthCookieService.REFRESH_TOKEN_COOKIE));

        MvcResult wrong = login(user.getEmail(), "nope-nope", newIp());
        assertEquals(401, wrong.getResponse().getStatus());
        assertEquals("auth.invalid_credentials", body(wrong).get("code").asText());

        MvcResult unknown = login("nobody-" + System.nanoTime() + "@example.com", "whatever1", newIp());
        assertEquals(401, unknown.getResponse().getStatus());
        assertEquals("auth.invalid_credentials", body(unknown).get("code").asText(), "no account enumeration");

        user.setEnabled(false);
        userRepository.saveAndFlush(user);
        MvcResult disabled = login(user.getEmail(), "Admin-Passw0rd!", newIp());
        assertEquals(401, disabled.getResponse().getStatus());
        assertEquals("auth.account_disabled", body(disabled).get("code").asText());
    }

    @Test
    void login_otpOnlyAccountHasNoPassword_anyPasswordIsRejected() throws Exception {
        User otpUser = createUser(newPhone(), Role.BUYER, true, null);
        MvcResult result = login(otpUser.getEmail(), "anything-at-all", newIp());
        assertEquals(401, result.getResponse().getStatus());
        assertEquals("auth.invalid_credentials", body(result).get("code").asText());
    }

    @Test
    void login_dealerOrBuyerWithAPassword_isRefused_otpIsTheirOnlySignIn() throws Exception {
        for (Role role : new Role[] {Role.DEALER, Role.BUYER}) {
            User user = createUser(newPhone(), role, true, "Old-Passw0rd!");
            MvcResult result = login(user.getEmail(), "Old-Passw0rd!", newIp());
            assertEquals(403, result.getResponse().getStatus(), role.name());
            assertEquals("auth.password_login_admin_only", body(result).get("code").asText(), role.name());
            assertNull(setCookie(result, AuthCookieService.ACCESS_TOKEN_COOKIE), "no session for " + role);
        }
    }

    @Test
    void changePassword_endpointIsGone() throws Exception {
        User dealer = createUser(newPhone(), Role.DEALER, true, "Old-Passw0rd!");
        mockMvc.perform(json(post("/api/dashboard/change-password"),
                        Map.of("currentPassword", "Old-Passw0rd!", "newPassword", "New-Passw0rd!"))
                        .with(csrf()).cookie(new Cookie(AuthCookieService.ACCESS_TOKEN_COOKIE, accessToken(dealer))))
                .andExpect(status().isNotFound());
    }

    @Test
    void login_tenFailuresForOneEmail_thenEvenTheRightPasswordIs429() throws Exception {
        User user = createUser(newPhone(), Role.ADMIN, true, "Admin-Passw0rd!");
        for (int i = 0; i < 10; i++) {
            assertEquals(401, login(user.getEmail(), "wrong-" + i, newIp()).getResponse().getStatus());
        }
        MvcResult blocked = login(user.getEmail(), "Admin-Passw0rd!", newIp());
        assertEquals(429, blocked.getResponse().getStatus());
        assertEquals("auth.login_rate_limit", body(blocked).get("code").asText());
        // the email key is case-insensitive
        assertEquals(429, login(user.getEmail().toUpperCase(), "Admin-Passw0rd!", newIp()).getResponse().getStatus());
    }

    @Test
    void login_tenFailuresFromOneIp_blockAnotherEmailFromThatIp() throws Exception {
        String ip = newIp();
        for (int i = 0; i < 10; i++) {
            login("spray-" + i + "-" + System.nanoTime() + "@example.com", "wrong-pass", ip);
        }
        User user = createUser(newPhone(), Role.ADMIN, true, "Admin-Passw0rd!");
        assertEquals(429, login(user.getEmail(), "Admin-Passw0rd!", ip).getResponse().getStatus());
        assertEquals(200, login(user.getEmail(), "Admin-Passw0rd!", newIp()).getResponse().getStatus());
    }

    @Test
    void login_validationAndCsrf() throws Exception {
        mockMvc.perform(json(post("/api/auth/login"), Map.of("email", "not-an-email", "password", "x")).with(csrf()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").value("validation.email"));
        mockMvc.perform(json(post("/api/auth/login"), Map.of("email", "a@b.az", "password", "secret12")))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminSetupStatus_isPublic_andRegisterNeedsCsrf() throws Exception {
        mockMvc.perform(get("/api/auth/admin/setup-status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.registrationAllowed").isBoolean());
        mockMvc.perform(json(post("/api/auth/admin/register"), Map.of()))
                .andExpect(status().isForbidden());
    }

    // ─── mobile (Bearer) ────────────────────────────────────────────────────

    private MockHttpServletRequestBuilder mobileVerify(String phone, String code, String deviceId, String platform) {
        try {
            return json(post("/api/mobile/v1/auth/otp/verify"), Map.of(
                    "phone", phone, "code", code, "deviceId", deviceId, "platform", platform, "appVersion", "1.0.0"));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    @Test
    void mobileOtp_noCsrfNeeded_tokensInBody_noCookies_thenBearerWorks() throws Exception {
        String phone = newPhone();
        mockMvc.perform(json(post("/api/mobile/v1/auth/otp/send"), Map.of("phone", phone))
                        .header("X-Forwarded-For", newIp()))
                .andExpect(status().isOk());
        jdbcTemplate.update("DELETE FROM otp_codes WHERE phone = ?", phone);
        seedOtp(phone, CODE, LocalDateTime.now().plusMinutes(5));

        MvcResult verify = mockMvc.perform(mobileVerify(phone, CODE, "e2e-device-1", "ANDROID"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.accessTokenExpiresInSeconds").value(900))
                .andReturn();
        assertTrue(verify.getResponse().getHeaders("Set-Cookie").stream()
                .noneMatch(c -> c.startsWith("ACCESS_TOKEN") || c.startsWith("REFRESH_TOKEN")));
        JsonNode tokens = body(verify);
        String bearer = tokens.get("accessToken").asText();

        mockMvc.perform(get("/api/mobile/v1/auth/me").header("Authorization", "Bearer " + bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value(phone));
        Map<String, Object> row = jdbcTemplate.queryForMap(
                "SELECT client_type, device_id, platform, app_version FROM refresh_tokens r JOIN users u ON u.id = r.user_id WHERE u.phone = ?",
                phone);
        assertEquals("MOBILE", row.get("client_type"));
        assertEquals("e2e-device-1", row.get("device_id"));
        assertEquals("ANDROID", row.get("platform"));
    }

    @Test
    void mobileVerify_validation_deviceFields() throws Exception {
        String phone = newPhone();
        mockMvc.perform(mobileVerify(phone, CODE, "", "IOS"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.deviceId").exists());
        mockMvc.perform(mobileVerify(phone, CODE, "d1", "WEB"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.platform").exists());
        mockMvc.perform(mobileVerify(phone, CODE, "d".repeat(129), "IOS"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void mobileRefresh_rotates_reuseIs401_logoutRevokes() throws Exception {
        User user = createUser(newPhone(), Role.BUYER, true, null);
        String first = refreshTokenService.issue(user, RefreshTokenContext.mobile("dev-x", "IOS", "1.0.0"));

        MvcResult rotated = mockMvc.perform(json(post("/api/mobile/v1/auth/refresh"), Map.of("refreshToken", first)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn();
        String second = body(rotated).get("refreshToken").asText();
        assertNotEquals(first, second);

        mockMvc.perform(json(post("/api/mobile/v1/auth/refresh"), Map.of("refreshToken", first)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.refresh_reused"));

        String fresh = refreshTokenService.issue(user, RefreshTokenContext.mobile("dev-y", "IOS", "1.0.0"));
        mockMvc.perform(json(post("/api/mobile/v1/auth/logout"), Map.of("refreshToken", fresh)))
                .andExpect(status().isOk());
        mockMvc.perform(json(post("/api/mobile/v1/auth/refresh"), Map.of("refreshToken", fresh)))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(json(post("/api/mobile/v1/auth/logout"), Map.of()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void mobileLogoutAll_needsBearer() throws Exception {
        mockMvc.perform(post("/api/mobile/v1/auth/logout-all"))
                .andExpect(status().isUnauthorized());
        User user = createUser(newPhone(), Role.BUYER, true, null);
        mockMvc.perform(post("/api/mobile/v1/auth/logout-all")
                        .cookie(new Cookie(AuthCookieService.ACCESS_TOKEN_COOKIE, accessToken(user))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void mobileBearer_ofADisabledAccount_is401() throws Exception {
        User user = createUser(newPhone(), Role.BUYER, true, null);
        String bearer = accessToken(user);
        user.setEnabled(false);
        userRepository.saveAndFlush(user);
        mockMvc.perform(get("/api/mobile/v1/auth/me").header("Authorization", "Bearer " + bearer))
                .andExpect(status().isUnauthorized());
    }

    // ─── leftover password-reset endpoints (awaiting owner decision) ──────

    @Test
    void passwordReset_leftover_unknownEmailIsGeneric_badTokenRejected() throws Exception {
        mockMvc.perform(json(post("/api/auth/forgot-password"), Map.of("email", "nobody-" + System.nanoTime() + "@example.com"))
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("If an account exists, a reset link has been sent"))
                .andExpect(jsonPath("$.devResetUrl").doesNotExist());
        mockMvc.perform(get("/api/auth/reset-password/validate").param("token", "garbage"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(false));
        mockMvc.perform(json(post("/api/auth/reset-password"), Map.of("token", "garbage", "newPassword", "Long-enough-1"))
                        .with(csrf()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.reset_token_invalid"));
    }
}
