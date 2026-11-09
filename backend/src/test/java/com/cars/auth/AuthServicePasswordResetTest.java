package com.cars.auth;

import com.cars.admin.AdminPermissionService;
import com.cars.admin.AdminProfileRepository;
import com.cars.auth.dto.ForgotPasswordResponse;
import com.cars.dealer.DealerRepository;
import com.cars.email.EmailService;
import com.cars.telegram.TelegramService;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * app.email.enabled can legitimately be false in prod for reasons unrelated to security (SMTP
 * creds not configured yet) — the devResetUrl leak must be gated on the profile too, not just
 * the toggle, or a misconfigured environment turns "forgot password" into an account-takeover
 * vector (anyone who knows an email skips verification entirely and gets the live reset link).
 */
@ExtendWith(MockitoExtension.class)
class AuthServicePasswordResetTest {

    @Mock private UserRepository userRepository;
    @Mock private DealerRepository dealerRepository;
    @Mock private PasswordResetTokenRepository resetTokenRepository;
    @Mock private AdminPermissionService adminPermissionService;
    @Mock private AdminProfileRepository adminProfileRepository;
    @Mock private EmailService emailService;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JwtUtil jwtUtil;
    @Mock private LoginRateLimiter loginRateLimiter;
    @Mock private RefreshTokenService refreshTokenService;
    @Mock private Environment environment;
    @Mock private TelegramService telegramService;

    @InjectMocks
    private AuthService authService;

    private void primeUser(String telegramChatId) {
        ReflectionTestUtils.setField(authService, "maxResetRequestsPerHour", 3);
        User user = User.builder().id(1L).email("user@example.com").role(Role.ADMIN).telegramChatId(telegramChatId).build();
        when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
        lenient().when(resetTokenRepository.countRecentByUserId(anyLong(), any())).thenReturn(0L);
        lenient().when(resetTokenRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void forgotPassword_emailDisabled_notProd_includesDevResetUrl() {
        ReflectionTestUtils.setField(authService, "emailEnabled", false);
        ReflectionTestUtils.setField(authService, "frontendUrl", "http://localhost:3000");
        ReflectionTestUtils.setField(authService, "adminFrontendUrl", "http://localhost:3001");
        when(environment.matchesProfiles("prod")).thenReturn(false);
        primeUser(null);

        ForgotPasswordResponse response = authService.forgotPassword("user@example.com", null);

        assertNotNull(response.getDevResetUrl(), "local/dev must still show the direct link");
    }

    @Test
    void forgotPassword_emailDisabled_prodProfile_neverLeaksResetUrl() {
        ReflectionTestUtils.setField(authService, "emailEnabled", false);
        ReflectionTestUtils.setField(authService, "frontendUrl", "http://localhost:3000");
        ReflectionTestUtils.setField(authService, "adminFrontendUrl", "http://localhost:3001");
        when(environment.matchesProfiles("prod")).thenReturn(true);
        primeUser(null);

        ForgotPasswordResponse response = authService.forgotPassword("user@example.com", null);

        assertNull(response.getDevResetUrl(), "prod must never expose a live reset token, even if email.enabled is misconfigured");
    }

    @Test
    void forgotPassword_telegramLinkedAndEnabled_sendsViaTelegram_notEmail() {
        ReflectionTestUtils.setField(authService, "emailEnabled", true);
        ReflectionTestUtils.setField(authService, "frontendUrl", "http://localhost:3000");
        ReflectionTestUtils.setField(authService, "adminFrontendUrl", "http://localhost:3001");
        primeUser("chat-123");
        when(telegramService.isEnabled()).thenReturn(true);
        when(telegramService.sendMessage(anyString(), anyString())).thenReturn(true);

        authService.forgotPassword("user@example.com", null);

        verify(telegramService).sendMessage(anyString(), anyString());
        verify(emailService, never()).sendPasswordResetEmail(anyString(), anyString());
    }

    @Test
    void forgotPassword_adminClient_alwaysEmail_evenIfTelegramLinked() {
        ReflectionTestUtils.setField(authService, "emailEnabled", true);
        ReflectionTestUtils.setField(authService, "frontendUrl", "http://localhost:3000");
        ReflectionTestUtils.setField(authService, "adminFrontendUrl", "http://localhost:3001");
        primeUser("chat-123");

        authService.forgotPassword("user@example.com", "admin");

        verify(emailService).sendPasswordResetEmail(anyString(), anyString());
        verify(telegramService, never()).sendMessage(anyString(), anyString());
    }

    @Test
    void forgotPassword_telegramSendFails_fallsBackToEmail() {
        ReflectionTestUtils.setField(authService, "emailEnabled", true);
        ReflectionTestUtils.setField(authService, "frontendUrl", "http://localhost:3000");
        ReflectionTestUtils.setField(authService, "adminFrontendUrl", "http://localhost:3001");
        primeUser("chat-123");
        when(telegramService.isEnabled()).thenReturn(true);
        when(telegramService.sendMessage(anyString(), anyString())).thenReturn(false);

        authService.forgotPassword("user@example.com", null);

        verify(emailService).sendPasswordResetEmail(anyString(), anyString());
    }

    @Test
    void forgotPassword_noTelegramLinked_sendsEmail() {
        ReflectionTestUtils.setField(authService, "emailEnabled", true);
        ReflectionTestUtils.setField(authService, "frontendUrl", "http://localhost:3000");
        ReflectionTestUtils.setField(authService, "adminFrontendUrl", "http://localhost:3001");
        primeUser(null);

        authService.forgotPassword("user@example.com", null);

        verify(emailService).sendPasswordResetEmail(anyString(), anyString());
    }

    @Test
    void forgotPassword_nonAdmin_getsTheSameAnswer_butNoTokenIsIssued() {
        ReflectionTestUtils.setField(authService, "maxResetRequestsPerHour", 3);
        User dealer = User.builder().id(2L).email("dealer@example.com").role(Role.DEALER).build();
        when(userRepository.findByEmail("dealer@example.com")).thenReturn(Optional.of(dealer));

        ForgotPasswordResponse response = authService.forgotPassword("dealer@example.com", null);

        assertEquals("If an account exists, a reset link has been sent", response.getMessage());
        assertNull(response.getDevResetUrl());
        verify(resetTokenRepository, never()).save(any());
        verify(emailService, never()).sendPasswordResetEmail(anyString(), anyString());
    }
}
