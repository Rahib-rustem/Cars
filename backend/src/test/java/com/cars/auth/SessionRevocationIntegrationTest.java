package com.cars.auth;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.notification.PushSubscriptionRepository;
import com.cars.notification.PushSubscriptionService;
import com.cars.notification.RegisterDeviceRequest;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Sessions end when the user says so: "log out of all devices" ends access tokens already handed
 * out (web cookie and app bearer alike), and /me no longer renews an access cookie on its own —
 * before 2026-10-24 an access cookie without a live refresh token renewed itself forever.
 */
@SpringBootTest
@AutoConfigureMockMvc
class SessionRevocationIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private RefreshTokenService refreshTokenService;
    @Autowired private UserRepository userRepository;
    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private PushSubscriptionService pushSubscriptionService;
    @Autowired private PushSubscriptionRepository pushSubscriptionRepository;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update("DELETE FROM push_subscriptions WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM refresh_tokens WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User createUser() {
        User user = userRepository.save(User.builder()
                .email("session-revoke-" + System.nanoTime() + "@example.com")
                .firstName("Session")
                .lastName("Revoke")
                .phone("+99470" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .password("{noop}session-test-only")
                .role(Role.BUYER)
                .enabled(true)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private String accessToken(User user) {
        return jwtUtil.generateToken(org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail())
                .password("{noop}")
                .authorities("ROLE_" + user.getRole().name())
                .build(), user.getId());
    }

    private static Cookie access(String token) {
        return new Cookie(AuthCookieService.ACCESS_TOKEN_COOKIE, token);
    }

    private static Cookie refresh(String token) {
        return new Cookie(AuthCookieService.REFRESH_TOKEN_COOKIE, token);
    }

    private static List<String> setCookies(MvcResult result) {
        return result.getResponse().getHeaders("Set-Cookie");
    }

    private static boolean setsLiveAccessCookie(MvcResult result) {
        return setCookies(result).stream().anyMatch(c ->
                c.startsWith(AuthCookieService.ACCESS_TOKEN_COOKIE + "=")
                        && !c.startsWith(AuthCookieService.ACCESS_TOKEN_COOKIE + "=;"));
    }

    // ─── /me renews only a live session ────────────────────────────────────

    @Test
    void me_withAccessCookieOnly_answersButDoesNotRenewTheCookie() throws Exception {
        User user = createUser();

        MvcResult result = mockMvc.perform(get("/api/auth/me").cookie(access(accessToken(user))))
                .andExpect(status().isOk())
                .andReturn();

        assertFalse(setsLiveAccessCookie(result), "an access cookie alone must not renew itself");
    }

    @Test
    void me_withLiveRefreshCookie_renewsTheAccessCookie() throws Exception {
        User user = createUser();
        String refreshToken = refreshTokenService.issue(user);

        MvcResult result = mockMvc.perform(get("/api/auth/me")
                        .cookie(access(accessToken(user)), refresh(refreshToken)))
                .andExpect(status().isOk())
                .andReturn();

        assertTrue(setsLiveAccessCookie(result), "a live session keeps role changes fresh, as before");
    }

    @Test
    void me_afterLogout_doesNotRenewWithTheRevokedRefreshCookie() throws Exception {
        User user = createUser();
        String refreshToken = refreshTokenService.issue(user);
        refreshTokenService.revoke(refreshToken);

        MvcResult result = mockMvc.perform(get("/api/auth/me")
                        .cookie(access(accessToken(user)), refresh(refreshToken)))
                .andExpect(status().isOk())
                .andReturn();

        assertFalse(setsLiveAccessCookie(result));
    }

    @Test
    void me_withSomeoneElsesRefreshCookie_doesNotRenew() throws Exception {
        User user = createUser();
        User other = createUser();
        String othersRefresh = refreshTokenService.issue(other);

        MvcResult result = mockMvc.perform(get("/api/auth/me")
                        .cookie(access(accessToken(user)), refresh(othersRefresh)))
                .andExpect(status().isOk())
                .andReturn();

        assertFalse(setsLiveAccessCookie(result));
    }

    // ─── log out of all devices ────────────────────────────────────────────

    @Test
    void webLogoutAll_endsThisBrowserOtherBrowsersAndTheApp() throws Exception {
        User user = createUser();
        String thisBrowser = accessToken(user);
        String thisRefresh = refreshTokenService.issue(user);
        String otherBrowser = accessToken(user);
        String otherRefresh = refreshTokenService.issue(user);
        String appBearer = accessToken(user);

        MvcResult result = mockMvc.perform(post("/api/auth/logout-all").with(csrf())
                        .cookie(access(thisBrowser), refresh(thisRefresh)))
                .andExpect(status().isOk())
                .andReturn();

        // this browser's cookies are cleared
        assertTrue(setCookies(result).stream().anyMatch(c ->
                c.startsWith(AuthCookieService.ACCESS_TOKEN_COOKIE + "=;") && c.contains("Max-Age=0")));
        assertTrue(setCookies(result).stream().anyMatch(c ->
                c.startsWith(AuthCookieService.REFRESH_TOKEN_COOKIE + "=;") && c.contains("Max-Age=0")));

        // access tokens already handed out stop working at once — not after 15 minutes
        mockMvc.perform(get("/api/auth/me").cookie(access(otherBrowser)))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/mobile/v1/auth/me").header("Authorization", "Bearer " + appBearer))
                .andExpect(status().isUnauthorized());

        // and no refresh token can start a new one
        ApiException ex = assertThrows(ApiException.class, () -> refreshTokenService.rotate(otherRefresh));
        assertEquals(ErrorCode.AUTH_REFRESH_REUSED, ex.getErrorCode());
    }

    @Test
    void logoutAll_stopsPushNotificationsOnEveryPhone() throws Exception {
        User user = createUser();
        pushSubscriptionService.register(user.getId(), new RegisterDeviceRequest(
                "phone-a", "IOS", "push-token-phone-a-0123456789", "az", "1.0.0"));
        pushSubscriptionService.register(user.getId(), new RegisterDeviceRequest(
                "phone-b", "ANDROID", "push-token-phone-b-0123456789", "az", "1.0.0"));
        assertEquals(2, pushSubscriptionRepository.findByUserIdAndRevokedAtIsNull(user.getId()).size());

        mockMvc.perform(post("/api/auth/logout-all").with(csrf()).cookie(access(accessToken(user))))
                .andExpect(status().isOk());

        assertTrue(pushSubscriptionRepository.findByUserIdAndRevokedAtIsNull(user.getId()).isEmpty(),
                "a logged-out phone must not keep receiving this account's notifications");
    }

    @Test
    void mobileLogoutAll_alsoEndsTheWebSession() throws Exception {
        User user = createUser();
        String webCookie = accessToken(user);
        String appBearer = accessToken(user);

        mockMvc.perform(post("/api/mobile/v1/auth/logout-all").header("Authorization", "Bearer " + appBearer))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/auth/me").cookie(access(webCookie)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void aSignInRightAfterLogoutAll_inTheSameSecond_works() throws Exception {
        User user = createUser();
        mockMvc.perform(post("/api/auth/logout-all").with(csrf()).cookie(access(accessToken(user))))
                .andExpect(status().isOk());

        // signed in again at once — a whole-second cutoff would have rejected this token
        mockMvc.perform(get("/api/auth/me").cookie(access(accessToken(user))))
                .andExpect(status().isOk());
    }

    @Test
    void aSignInAfterLogoutAll_works() throws Exception {
        User user = createUser();
        user.setSessionsRevokedAt(LocalDateTime.now().minusSeconds(5));
        userRepository.saveAndFlush(user);

        mockMvc.perform(get("/api/auth/me").cookie(access(accessToken(user))))
                .andExpect(status().isOk());
    }

    @Test
    void webLogoutAll_requiresASignedInUserAndCsrf() throws Exception {
        mockMvc.perform(post("/api/auth/logout-all").with(csrf()))
                .andExpect(status().isUnauthorized());

        User user = createUser();
        mockMvc.perform(post("/api/auth/logout-all").cookie(access(accessToken(user))))
                .andExpect(status().isForbidden());
    }
}
