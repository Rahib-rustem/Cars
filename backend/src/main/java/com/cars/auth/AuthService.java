package com.cars.auth;

import com.cars.admin.AdminPermissionService;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerRepository;
import com.cars.email.EmailService;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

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
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    @org.springframework.beans.factory.annotation.Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl;

    @org.springframework.beans.factory.annotation.Value("${app.admin.frontend.url:http://localhost:3001}")
    private String adminFrontendUrl;

    @org.springframework.beans.factory.annotation.Value("${app.password-reset.expiry-hours:1}")
    private int resetExpiryHours;

    @org.springframework.beans.factory.annotation.Value("${app.password-reset.max-requests-per-hour:3}")
    private int maxResetRequestsPerHour;

    @org.springframework.beans.factory.annotation.Value("${app.email.enabled:false}")
    private boolean emailEnabled;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (request.getRole() == Role.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Admin accounts must be created via /api/auth/admin/register"
            );
        }

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already in use");
        }

        User user = User.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone())
                .role(request.getRole() != null ? request.getRole() : Role.BUYER)
                .build();

        user = userRepository.save(user);

        Long dealerId = null;
        if (user.getRole() == Role.DEALER && request.getCompanyName() != null) {
            Dealer dealer = Dealer.builder()
                    .companyName(request.getCompanyName())
                    .user(user)
                    .build();
            dealer = dealerRepository.save(dealer);
            dealerId = dealer.getId();
        }

        return buildAuthResponse(user, dealerId);
    }

    /** Bootstrap endpoint — only allowed when no admin profile exists (realestate pattern) */
    @Transactional
    public AuthResponse adminRegister(AdminRegisterRequest request) {
        if (adminPermissionService.hasAnyAdmin()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Admin registration is only allowed for the first admin"
            );
        }

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already in use");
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

        return buildAuthResponse(user, null);
    }

    public AdminSetupStatusResponse adminSetupStatus() {
        return AdminSetupStatusResponse.builder()
                .registrationAllowed(!adminPermissionService.hasAnyAdmin())
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BadCredentialsException("Invalid credentials");
        }

        if (!user.isEnabled()) {
            throw new BadCredentialsException("Account is disabled");
        }

        Long dealerId = dealerRepository.findByUserId(user.getId())
                .map(Dealer::getId)
                .orElse(null);

        return buildAuthResponse(user, dealerId);
    }

    public AuthResponse me(User user) {
        Long dealerId = dealerRepository.findByUserId(user.getId())
                .map(Dealer::getId)
                .orElse(null);
        return buildAuthResponse(user, dealerId, null);
    }

    @Transactional
    public ForgotPasswordResponse forgotPassword(String email, String clientApp) {
        Optional<User> userOpt = userRepository.findByEmail(email.trim());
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
            log.info("Password reset rate limit reached for userId={} — reusing latest valid dev link", user.getId());
            return resetTokenRepository.findFirstByUser_IdAndUsedFalseAndExpiresAtAfterOrderByCreatedAtDesc(
                            user.getId(), LocalDateTime.now())
                    .map(t -> buildForgotPasswordResponse(buildResetUrl(clientApp, t.getToken())))
                    .orElseGet(() -> createNewPasswordReset(user, clientApp));
        }

        return createNewPasswordReset(user, clientApp);
    }

    private ForgotPasswordResponse createNewPasswordReset(User user, String clientApp) {
        resetTokenRepository.invalidateUnusedForUser(user.getId());

        String token = UUID.randomUUID().toString();
        PasswordResetToken resetToken = PasswordResetToken.builder()
                .user(user)
                .token(token)
                .expiresAt(LocalDateTime.now().plusHours(resetExpiryHours))
                .build();
        resetTokenRepository.save(resetToken);

        String resetUrl = buildResetUrl(clientApp, token);
        emailService.sendPasswordResetEmail(user.getEmail(), resetUrl);
        return buildForgotPasswordResponse(resetUrl);
    }

    private ForgotPasswordResponse buildForgotPasswordResponse(String resetUrl) {
        ForgotPasswordResponse.ForgotPasswordResponseBuilder response = ForgotPasswordResponse.builder()
                .message("If an account exists, a reset link has been sent");
        if (!emailEnabled) {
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
                .orElseThrow(() -> new BadCredentialsException("Invalid or expired reset token"));

        if (resetToken.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new BadCredentialsException("Reset token has expired");
        }

        User user = resetToken.getUser();
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        resetToken.setUsed(true);
        resetTokenRepository.save(resetToken);
        resetTokenRepository.invalidateUnusedForUser(user.getId());

        log.info("Password reset completed for userId={}", user.getId());
    }

    private Optional<PasswordResetToken> findValidResetToken(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        return resetTokenRepository.findByTokenAndUsedFalse(token.trim())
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

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BadCredentialsException("User not found"));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadCredentialsException("Current password is incorrect");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    private AuthResponse buildAuthResponse(User user, Long dealerId) {
        String token = jwtUtil.generateToken(
                org.springframework.security.core.userdetails.User
                        .withUsername(user.getEmail())
                        .password(user.getPassword())
                        .authorities("ROLE_" + user.getRole().name())
                        .build()
        );
        return buildAuthResponse(user, dealerId, token);
    }

    private AuthResponse buildAuthResponse(User user, Long dealerId, String token) {
        List<String> permissions = adminPermissionService.getPermissions(user);
        boolean isSuperAdmin = user.getRole() == Role.ADMIN
                && adminPermissionService.isSuperAdmin(user.getId());

        AuthResponse.AuthResponseBuilder builder = AuthResponse.builder()
                .userId(user.getId())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .role(user.getRole())
                .dealerId(dealerId);

        if (user.getRole() == Role.ADMIN) {
            builder.isSuperAdmin(isSuperAdmin)
                   .permissions(permissions);
        }

        if (token != null) {
            builder.token(token);
        }

        return builder.build();
    }
}
