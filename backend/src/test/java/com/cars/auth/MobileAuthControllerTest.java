package com.cars.auth;

import com.cars.auth.dto.AuthResponse;
import com.cars.auth.dto.MobileRefreshRequest;
import com.cars.auth.dto.OtpVerifyRequest;
import com.cars.common.GlobalExceptionHandler;
import com.cars.user.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class MobileAuthControllerTest {

    private MockMvc mockMvc;

    @Mock private AuthService authService;
    @Mock private OtpService otpService;
    @InjectMocks private MobileAuthController controller;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(controller, "accessTokenExpirationMs", 900_000L);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                // firebase-admin pulls in jackson-dataformat-xml transitively, which makes
                // standalone MockMvc negotiate XML by default when no Accept header is set.
                .setMessageConverters(new MappingJackson2HttpMessageConverter())
                .build();
    }

    @Test
    void otpVerify_returnsNativeTokenEnvelope_withoutAuthCookies() throws Exception {
        when(otpService.verifyOtp(
                org.mockito.ArgumentMatchers.eq("+994501234567"),
                org.mockito.ArgumentMatchers.eq("123456"),
                any(RefreshTokenContext.class))).thenReturn(session());

        mockMvc.perform(post("/api/mobile/v1/auth/otp/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"+994501234567\",\"code\":\"123456\"," +
                                "\"deviceId\":\"test-device-1\",\"platform\":\"IOS\"," +
                                "\"appVersion\":\"1.0.0\"}"))
                .andExpect(status().isOk())
                .andExpect(cookie().doesNotExist(AuthCookieService.ACCESS_TOKEN_COOKIE))
                .andExpect(cookie().doesNotExist(AuthCookieService.REFRESH_TOKEN_COOKIE))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.accessToken").value("access.jwt"))
                .andExpect(jsonPath("$.accessTokenExpiresInSeconds").value(900))
                .andExpect(jsonPath("$.refreshToken").value("opaque-refresh"))
                .andExpect(jsonPath("$.user.role").value("BUYER"));
    }

    @Test
    void refresh_requiresBodyToken_andRotatesThroughAuthService() throws Exception {
        when(authService.refresh("old-refresh")).thenReturn(session());

        mockMvc.perform(post("/api/mobile/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"old-refresh\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.refreshToken").value("opaque-refresh"));

        verify(authService).refresh("old-refresh");
    }

    @Test
    void refresh_rejectsMissingToken() throws Exception {
        mockMvc.perform(post("/api/mobile/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("validation.failed"));
    }

    private static AuthSession session() {
        AuthResponse user = AuthResponse.builder()
                .userId(42L)
                .phone("+994501234567")
                .role(Role.BUYER)
                .build();
        return new AuthSession(user, "access.jwt", "opaque-refresh");
    }
}
