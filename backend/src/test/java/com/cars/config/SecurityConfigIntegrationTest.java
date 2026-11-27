package com.cars.config;

import com.cars.auth.JwtUtil;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.security.test.context.support.WithMockUser;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class SecurityConfigIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired private JwtUtil jwtUtil;
    @Autowired private UserRepository userRepository;

    private Long mobileUserId;

    @AfterEach
    void cleanUpMobileUser() {
        if (mobileUserId != null) {
            userRepository.deleteById(mobileUserId);
            mobileUserId = null;
        }
    }

    @Test
    void csrfBootstrapEndpoint_remainsPublic() throws Exception {
        mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk());
    }

    @Test
    void unknownAuthEndpoint_failsClosedForAnonymousUsers() throws Exception {
        mockMvc.perform(get("/api/auth/future-sensitive-endpoint"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void authenticatedAuthEndpoint_rejectsAnonymousUsers() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void mobileProtectedEndpoint_rejectsAnonymousUsers() throws Exception {
        mockMvc.perform(get("/api/mobile/v1/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void mobileDeviceRegistration_rejectsAnonymousUsers() throws Exception {
        mockMvc.perform(post("/api/mobile/v1/devices")
                        .contentType("application/json")
                        .content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void mobileProtectedEndpoint_acceptsBearer_butWebEndpointDoesNot() throws Exception {
        User user = userRepository.save(User.builder()
                .email("mobile-security-" + System.nanoTime() + "@example.com")
                .firstName("Mobile")
                .lastName("Security")
                .phone("+994509999999")
                .password("{noop}mobile-test-only")
                .role(Role.BUYER)
                .enabled(true)
                .build());
        mobileUserId = user.getId();
        org.springframework.security.core.userdetails.UserDetails principal =
                org.springframework.security.core.userdetails.User
                        .withUsername(user.getEmail())
                        .password("{noop}")
                        .authorities("ROLE_BUYER")
                        .build();
        String token = jwtUtil.generateToken(principal);

        mockMvc.perform(get("/api/mobile/v1/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // Authenticated native mutation reaches validation without a browser CSRF token.
        mockMvc.perform(post("/api/mobile/v1/devices")
                        .header("Authorization", "Bearer " + token)
                        .contentType("application/json")
                        .content("{}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void mobileBearer_remainsValidWhenAuthenticatedUserUpdatesEmail() throws Exception {
        User user = userRepository.save(User.builder()
                .email("mobile-before-" + System.nanoTime() + "@example.com")
                .firstName("Mobile")
                .lastName("Business")
                .phone("+994507777777")
                .password("{noop}mobile-test-only")
                .role(Role.BUYER)
                .enabled(true)
                .build());
        mobileUserId = user.getId();
        org.springframework.security.core.userdetails.UserDetails principal =
                org.springframework.security.core.userdetails.User
                        .withUsername(user.getEmail())
                        .password("{noop}")
                        .authorities("ROLE_BUYER")
                        .build();
        String token = jwtUtil.generateToken(principal, user.getId());

        user.setEmail("mobile-after-" + System.nanoTime() + "@example.com");
        userRepository.saveAndFlush(user);

        mockMvc.perform(get("/api/mobile/v1/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "BUYER")
    void browserMutation_stillRequiresCsrf() throws Exception {
        mockMvc.perform(post("/api/media/presign")
                        .contentType("application/json")
                        .content("{}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("auth.csrf_invalid"));
    }

    /** R3 (2026-11-26): a stale token — cookie and header disagree — names itself too. */
    @Test
    @WithMockUser(roles = "BUYER")
    void browserMutation_withMismatchedCsrf_saysCsrf_notPermission() throws Exception {
        mockMvc.perform(post("/api/media/presign")
                        .cookie(new Cookie("XSRF-TOKEN", "cookie-value"))
                        .header("X-XSRF-TOKEN", "a-different-value")
                        .contentType("application/json")
                        .content("{}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("auth.csrf_invalid"));
    }

    /** A real permission refusal (valid CSRF, wrong role) still answers auth.forbidden. */
    @Test
    @WithMockUser(roles = "BUYER")
    void wrongRole_withValidCsrf_isStillAuthForbidden() throws Exception {
        mockMvc.perform(get("/api/admin/cars"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("auth.forbidden"));
    }

    /**
     * Full real filter chain (unlike MediaDraftHttpTest's standaloneSetup, which never loads
     * SecurityConfig at all) for the anonymous upload path a not-yet-signed-in guest actually
     * takes: permitAll at the authorization layer does NOT exempt these from CSRF — a guest's
     * very first request on the site still needs a cookie from GET /auth/csrf first, same as
     * any other browser mutation. This is the gap CreateListingView.ensureDraftId's ensureCsrf()
     * call exists to close on the frontend side.
     */
    @Test
    void mediaDraft_anonymousWithoutCsrfToken_isForbidden() throws Exception {
        mockMvc.perform(post("/api/media/draft"))
                .andExpect(status().isForbidden());
    }

    @Test
    void mediaDraft_anonymousWithCsrfToken_succeeds() throws Exception {
        Cookie csrfCookie = mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getCookie("XSRF-TOKEN");
        org.junit.jupiter.api.Assertions.assertNotNull(csrfCookie, "expected /auth/csrf to set the XSRF-TOKEN cookie");

        mockMvc.perform(post("/api/media/draft")
                        .cookie(csrfCookie)
                        .header("X-XSRF-TOKEN", csrfCookie.getValue()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.draftId").exists());
    }

    /** Same CSRF-then-anonymous-mutation shape as the draft mint, for presign itself — not just
     * the authorization rule but the endpoint actually being reachable end to end. */
    @Test
    void mediaPresign_anonymousWithCsrfToken_withoutDraftId_rejectedAsBusinessError_notAuth() throws Exception {
        Cookie csrfCookie = mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getCookie("XSRF-TOKEN");

        mockMvc.perform(post("/api/media/presign")
                        .cookie(csrfCookie)
                        .header("X-XSRF-TOKEN", csrfCookie.getValue())
                        .contentType("application/json")
                        .content("{\"filename\":\"a.jpg\",\"contentType\":\"image/jpeg\",\"mediaType\":\"IMAGE\",\"fileSize\":1024}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.draft_required"));
    }

    /**
     * Mobile mirrors the web draft/presign/confirm parity (see MobileMediaController), but
     * never needs the CSRF-cookie dance web does — /api/mobile/** is CSRF-exempt entirely
     * (no cookie jar, no CSRF threat model for a native app), so this is a plain anonymous POST.
     */
    @Test
    void mobileMediaDraft_anonymousNoBearer_succeedsWithoutAnyCsrfToken() throws Exception {
        mockMvc.perform(post("/api/mobile/v1/media/draft"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.draftId").exists());
    }

    @Test
    void mobileMediaPresign_anonymousWithoutDraftId_rejectedAsBusinessError_notAuth() throws Exception {
        mockMvc.perform(post("/api/mobile/v1/media/presign")
                        .contentType("application/json")
                        .content("{\"filename\":\"a.jpg\",\"contentType\":\"image/jpeg\",\"mediaType\":\"IMAGE\",\"fileSize\":1024}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.draft_required"));
    }

    @Test
    void mobileMediaDiscard_anonymousWithoutDraftId_rejectedAsBusinessError_notAuth() throws Exception {
        mockMvc.perform(post("/api/mobile/v1/media/discard")
                        .contentType("application/json")
                        .content("{\"publicUrl\":\"https://media.example/draft-x/photos/a.jpg\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.draft_required"));
    }

    @Test
    void mobileMediaPhotos_anonymousWithoutDraftId_rejectedAsBusinessError_notAuth() throws Exception {
        mockMvc.perform(post("/api/mobile/v1/media/photos")
                        .contentType("image/jpeg")
                        .content(new byte[] {(byte) 0xFF, (byte) 0xD8}))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.draft_required"));
    }

    @Test
    void mobileMediaImportOrOtherPaths_anonymous_stillRejected() throws Exception {
        mockMvc.perform(post("/api/mobile/v1/media/import-url")
                        .contentType("application/json")
                        .content("{\"url\":\"https://example.com/a.jpg\",\"mediaType\":\"IMAGE\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void cors_allowsConfiguredWebOrigin_andRejectsUnknownOrigin() throws Exception {
        mockMvc.perform(options("/api/mobile/v1/app-config")
                        .header("Origin", "http://localhost:3000")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:3000"));

        mockMvc.perform(options("/api/mobile/v1/app-config")
                        .header("Origin", "https://untrusted.example")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }

    @Test
    void mobilePublicAuthEndpoint_isNotBlockedByCsrf() throws Exception {
        mockMvc.perform(post("/api/mobile/v1/auth/refresh")
                        .contentType("application/json")
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void mobileAppConfig_isAvailableBeforeAuthentication() throws Exception {
        mockMvc.perform(get("/api/mobile/v1/app-config")
                        .param("platform", "IOS")
                        .param("appVersion", "1.0.0"))
                .andExpect(status().isOk());
    }

    @Test
    void mobileCatalog_isAvailableBeforeAuthentication() throws Exception {
        mockMvc.perform(get("/api/mobile/v1/catalog/listings")
                        .param("page", "0")
                        .param("size", "20"))
                .andExpect(status().isOk());
    }

    @Test
    void unknownMobileEndpoint_failsClosed() throws Exception {
        mockMvc.perform(get("/api/mobile/v1/future-sensitive-endpoint"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void mobileOpenApiGroup_isAvailableInNonProd() throws Exception {
        mockMvc.perform(get("/v3/api-docs/mobile-v1"))
                .andExpect(status().isOk());
    }
}
