package com.cars.config;

import com.cars.auth.JwtUtil;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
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
