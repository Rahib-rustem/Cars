package com.cars.auth;

import com.cars.admin.AdminPermissionService;
import com.cars.admin.AdminProfileRepository;
import com.cars.auth.dto.*;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerRepository;
import com.cars.email.EmailService;
import com.cars.telegram.TelegramService;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import com.cars.whatsapp.WhatsAppService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final DealerRepository dealerRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final AdminPermissionService adminPermissionService;
    private final AdminProfileRepository adminProfileRepository;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final LoginRateLimiter loginRateLimiter;
    private final RefreshTokenService refreshTokenService;
    private final com.cars.notification.PushSubscriptionService pushSubscriptionService;
    private final Environment environment;
    private final TelegramService telegramService;
    private final WhatsAppService whatsAppService;

    @Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl;

    @Value("${app.admin.frontend.url:http://localhost:3001}")
    private String adminFrontendUrl;

    @Value("${app.password-reset.expiry-hours:1}")
    private int resetExpiryHours;

    @Value("${app.password-reset.max-requests-per-hour:3}")
    private int maxResetRequestsPerHour;

    @Value("${app.email.enabled:false}")
    private boolean emailEnabled;

    /** One-time first-admin gate. Required in prod when no admin exists. */
    @Value("${app.admin.bootstrap-secret:}")
    private String adminBootstrapSecret;

    /** Bootstrap endpoint — only when no admin exists (+ secret in prod). */
    @Transactional
    public AuthSession adminRegister(AdminRegisterRequest request) {
        adminProfileRepository.acquireBootstrapLock();

        if (adminPermissionService.hasAnyAdmin()) {
            throw ApiErrors.forbidden(ErrorCode.AUTH_ADMIN_BOOTSTRAP_CLOSED);
        }
        if (!isBootstrapRegistrationOpen()) {
            throw ApiErrors.forbidden(ErrorCode.AUTH_ADMIN_BOOTSTRAP_CLOSED);
        }
        assertBootstrapSecret(request.getBootstrapSecret());

        if (userRepository.existsByEmail(request.getEmail())) {
            throw ApiErrors.badRequest(ErrorCode.AUTH_EMAIL_IN_USE);
        }

        User user = User.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone())
                .role(Role.ADMIN)
                .build();

        user = userRepository.save(user);
        adminPermissionService.createFirstSuperAdminProfile(user);

        return buildAuthSession(user, null, true);
    }

    public AdminSetupStatusResponse adminSetupStatus() {
        boolean open = isBootstrapRegistrationOpen();
        return AdminSetupStatusResponse.builder()
                .registrationAllowed(open)
                .requiresBootstrapSecret(open && isBootstrapSecretConfigured())
                .build();
    }

    private boolean isBootstrapRegistrationOpen() {
        if (adminPermissionService.hasAnyAdmin()) {
            return false;
        }
        // Prod: never leave an open unauthenticated create-admin window without a secret.
        if (environment.matchesProfiles("prod") && !isBootstrapSecretConfigured()) {
            return false;
        }
        return true;
    }

    private boolean isBootstrapSecretConfigured() {
        return adminBootstrapSecret != null && !adminBootstrapSecret.isBlank();
    }

    private void assertBootstrapSecret(String provided) {
        if (!isBootstrapSecretConfigured()) {
            // Dev convenience: empty secret means no check (prod never reaches here open).
            return;
        }
        if (provided == null || provided.isBlank()) {
            throw ApiErrors.forbidden(ErrorCode.AUTH_ADMIN_BOOTSTRAP_SECRET_INVALID);
        }
        byte[] expected = adminBootstrapSecret.trim().getBytes(StandardCharsets.UTF_8);
        byte[] actual = provided.trim().getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(expected, actual)) {
            throw ApiErrors.forbidden(ErrorCode.AUTH_ADMIN_BOOTSTRAP_SECRET_INVALID);
        }
    }

    public AuthSession login(LoginRequest request, String clientIp) {
        String email = request.getEmail() != null ? request.getEmail().trim() : "";
        if (loginRateLimiter.isBlocked(email, clientIp)) {
            throw ApiErrors.tooManyRequests(ErrorCode.AUTH_LOGIN_RATE_LIMIT);
        }

        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            loginRateLimiter.recordFailure(email, clientIp);
            throw ApiErrors.unauthorized(ErrorCode.AUTH_INVALID_CREDENTIALS);
        }

        if (!user.isEnabled()) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_ACCOUNT_DISABLED);
        }

        // Email + password is the admin panel's sign-in only. Dealers and buyers sign in with
        // phone + OTP (owner decision 2026-11-05) — a password left on an old dealer account must
        // not stay a second way in.
        if (user.getRole() != Role.ADMIN) {
            throw ApiErrors.forbidden(ErrorCode.AUTH_PASSWORD_LOGIN_ADMIN_ONLY);
        }

        loginRateLimiter.clear(email, clientIp);

        Long dealerId = dealerRepository.findByUserId(user.getId())
                .map(Dealer::getId)
                .orElse(null);

        return buildAuthSession(user, dealerId, true);
    }

    public AuthSession me(User user) {
        if (!user.isEnabled()) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_ACCOUNT_DISABLED);
        }
        Long dealerId = dealerRepository.findByUserId(user.getId())
                .map(Dealer::getId)
                .orElse(null);
        // Fresh access JWT so role upgrades apply — do not rotate refresh on every /me.
        return buildAuthSession(user, dealerId, false);
    }

    public AuthSession refresh(String rawRefreshToken) {
        return refreshTokenService.rotate(rawRefreshToken);
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        refreshTokenService.revoke(rawRefreshToken);
    }

    @Transactional
    public void logoutAll(Long userId) {
        refreshTokenService.revokeAllForUser(userId);
        pushSubscriptionService.revokeAllForUser(userId);
        userRepository.findById(userId).ifPresent(user -> {
            user.setSessionsRevokedAt(LocalDateTime.now());
            userRepository.save(user);
        });
    }

    @Transactional
    public ForgotPasswordResponse forgotPassword(String email, String clientApp) {
        // Only admins have password sign-in, so only admins get a reset link — same answer either
        // way so the endpoint does not reveal which emails exist or what role they have.
        Optional<User> userOpt = userRepository.findByEmail(email.trim())
                .filter(u -> u.getRole() == Role.ADMIN);
        if (userOpt.isEmpty()) {
            return ForgotPasswordResponse.builder()
                    .message("If an account exists, a reset link has been sent")
                    .build();
        }

        User user = userOpt.get();
        LocalDateTime oneHourAgo = LocalDateTime.now().minusHours(1);
        if (emailEnabled && resetTokenRepository.countRecentByUserId(user.getId(), oneHourAgo) >= maxResetRequestsPerHour) {
            log.warn("Password reset rate limit exceeded for userId={}", user.getId());
            return ForgotPasswordResponse.builder()
                    .message("If an account exists, a reset link has been sent")
                    .build();
        }

        if (!emailEnabled && resetTokenRepository.countRecentByUserId(user.getId(), oneHourAgo) >= maxResetRequestsPerHour) {
            // Raw tokens are not stored — cannot rebuild a previous link. Issue a fresh one.
            log.info("Password reset rate limit reached for userId={} — issuing new token", user.getId());
            return createNewPasswordReset(user, clientApp);
        }

        return createNewPasswordReset(user, clientApp);
    }

    private ForgotPasswordResponse createNewPasswordReset(User user, String clientApp) {
        resetTokenRepository.invalidateUnusedForUser(user.getId());

        String token = UUID.randomUUID().toString();
        PasswordResetToken resetToken = PasswordResetToken.builder()
                .user(user)
                .token(RefreshTokenService.hash(token))
                .expiresAt(LocalDateTime.now().plusHours(resetExpiryHours))
                .build();
        resetTokenRepository.save(resetToken);

        String resetUrl = buildResetUrl(clientApp, token);
        sendResetLink(user, resetUrl, clientApp);
        return buildForgotPasswordResponse(resetUrl);
    }

    /**
     * Telegram first (if linked + enabled), then WhatsApp (no linking step needed — before a
     * real reset-link template is approved this only lands inside an active 24h session, so in
     * practice it almost never succeeds for a real user yet), falls back to email — mirrors OTP
     * delivery. Admin accounts are identified by email/password, not phone, so admin resets
     * always go to email even if that admin's phone happens to be Telegram-linked (or has
     * WhatsApp) from a buyer account.
     */
    private void sendResetLink(User user, String resetUrl, String clientApp) {
        boolean isAdminClient = "admin".equalsIgnoreCase(clientApp != null ? clientApp.trim() : "");
        String chatId = isAdminClient ? null : user.getTelegramChatId();
        if (chatId != null && telegramService.isEnabled()) {
            String text = "Avtoline — Şifrə sıfırlama sorğusu.\n\n"
                    + "Aşağıdakı linkə klik edərək yeni şifrə təyin edin (1 saat ərzində etibarlıdır):\n\n"
                    + resetUrl + "\n\n"
                    + "Bu sorğunu siz göndərməmisinizsə, bu mesajı nəzərə almayın.";
            if (telegramService.sendMessage(chatId, text)) {
                return;
            }
            log.warn("Telegram password-reset send failed for userId={}, trying WhatsApp/email", user.getId());
        }
        if (!isAdminClient && user.getPhone() != null && whatsAppService.isEnabled()
                && whatsAppService.sendResetLink(user.getPhone(), resetUrl)) {
            return;
        }
        emailService.sendPasswordResetEmail(user.getEmail(), resetUrl);
    }

    private ForgotPasswordResponse buildForgotPasswordResponse(String resetUrl) {
        ForgotPasswordResponse.ForgotPasswordResponseBuilder response = ForgotPasswordResponse.builder()
                .message("If an account exists, a reset link has been sent");
        // app.email.enabled can be false in prod for reasons unrelated to security (e.g. SMTP
        // creds not set up yet) — never let that alone leak a live reset token in the response.
        // Gate on the profile too, so a misconfigured toggle can't turn into an account-takeover
        // vector (anyone who knows an email could skip email verification entirely).
        if (!emailEnabled && !environment.matchesProfiles("prod")) {
            response.devResetUrl(resetUrl);
        }
        return response.build();
    }

    private String buildResetUrl(String clientApp, String token) {
        String baseUrl = resolveResetBaseUrl(clientApp);
        return baseUrl.replaceAll("/$", "") + "/reset-password?token=" + token;
    }

    public ResetTokenValidationResponse validateResetToken(String token) {
        return findValidResetToken(token)
                .map(t -> ResetTokenValidationResponse.builder()
                        .valid(true)
                        .emailHint(maskEmail(t.getUser().getEmail()))
                        .build())
                .orElse(ResetTokenValidationResponse.builder().valid(false).build());
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        PasswordResetToken resetToken = findValidResetToken(request.getToken())
                .orElseThrow(() -> ApiErrors.unauthorized(ErrorCode.AUTH_RESET_TOKEN_INVALID));

        if (resetToken.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_RESET_TOKEN_EXPIRED);
        }

        User user = resetToken.getUser();
        if (user.getRole() != Role.ADMIN) {
            // A link issued before password sign-in became admin-only — it can no longer set one.
            throw ApiErrors.unauthorized(ErrorCode.AUTH_RESET_TOKEN_INVALID);
        }
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
        refreshTokenService.revokeAllForUser(user.getId());

        resetToken.setUsed(true);
        resetTokenRepository.save(resetToken);
        resetTokenRepository.invalidateUnusedForUser(user.getId());

        log.info("Password reset completed for userId={}", user.getId());
    }

    private Optional<PasswordResetToken> findValidResetToken(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        String hash = RefreshTokenService.hash(token.trim());
        return resetTokenRepository.findByTokenAndUsedFalse(hash)
                .filter(t -> t.getExpiresAt().isAfter(LocalDateTime.now()));
    }

    private String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 1) return "***";
        return email.charAt(0) + "***" + email.substring(at);
    }

    private String resolveResetBaseUrl(String clientApp) {
        if ("admin".equalsIgnoreCase(clientApp != null ? clientApp.trim() : "")) {
            return adminFrontendUrl;
        }
        return frontendUrl;
    }

    private AuthSession buildAuthSession(User user, Long dealerId, boolean issueRefresh) {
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

        List<String> permissions = adminPermissionService.getPermissions(user);
        boolean isSuperAdmin = user.getRole() == Role.ADMIN
                && adminPermissionService.isSuperAdmin(user.getId());

        AuthResponse.AuthResponseBuilder builder = AuthResponse.builder()
                .userId(user.getId())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .phone(user.getPhone())
                .role(user.getRole())
                .dealerId(dealerId);

        if (user.getRole() == Role.ADMIN) {
            builder.isSuperAdmin(isSuperAdmin)
                   .permissions(permissions);
        }

        String refreshToken = issueRefresh ? refreshTokenService.issue(user) : null;
        return new AuthSession(builder.build(), accessToken, refreshToken);
    }
}
