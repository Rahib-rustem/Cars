package com.cars.auth;

import com.cars.auth.dto.AuthResponse;
import com.cars.auth.dto.OtpSendResponse;
import com.cars.common.ApiErrors;
import com.cars.common.AzPhone;
import com.cars.common.ErrorCode;
import com.cars.telegram.TelegramService;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import com.cars.whatsapp.WhatsAppService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import software.amazon.awssdk.services.sns.SnsClient;
import software.amazon.awssdk.services.sns.model.PublishRequest;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
@Slf4j
public class OtpService {

    private final OtpRepository otpRepository;
    private final UserRepository userRepository;
    private final JwtUtil jwtUtil;
    private final SnsClient snsClient;
    private final Environment environment;
    private final OtpIpRateLimiter otpIpRateLimiter;
    private final RefreshTokenService refreshTokenService;
    private final TelegramService telegramService;
    private final WhatsAppService whatsAppService;
    private final org.springframework.transaction.support.TransactionTemplate requiresNewTx;

    public OtpService(
            OtpRepository otpRepository,
            UserRepository userRepository,
            JwtUtil jwtUtil,
            Environment environment,
            OtpIpRateLimiter otpIpRateLimiter,
            RefreshTokenService refreshTokenService,
            TelegramService telegramService,
            WhatsAppService whatsAppService,
            org.springframework.transaction.PlatformTransactionManager transactionManager,
            @Autowired(required = false) SnsClient snsClient
    ) {
        this.otpRepository = otpRepository;
        this.userRepository = userRepository;
        this.jwtUtil = jwtUtil;
        this.environment = environment;
        this.otpIpRateLimiter = otpIpRateLimiter;
        this.refreshTokenService = refreshTokenService;
        this.telegramService = telegramService;
        this.whatsAppService = whatsAppService;
        this.requiresNewTx = new org.springframework.transaction.support.TransactionTemplate(transactionManager);
        this.requiresNewTx.setPropagationBehavior(
                org.springframework.transaction.TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.snsClient = snsClient;
    }

    @Value("${app.otp.expiry-minutes:5}")
    private int otpExpiryMinutes;

    @Value("${app.otp.max-attempts:3}")
    private int maxAttempts;

    @Value("${app.sms.enabled:false}")
    private boolean smsEnabled;

    /**
     * Localhost only: set OTP_EXPOSE_CODE=true in .env.local.
     * Never enable on remote dev/prod — SMS off alone must not leak the code.
     */
    @Value("${app.otp.expose-code-in-response:false}")
    private boolean exposeCodeInResponse;

    private static final SecureRandom RANDOM = new SecureRandom();

    // ─────────────────────────────────────────────
    // Send OTP
    // ─────────────────────────────────────────────

    @Transactional
    public OtpSendResponse sendOtp(String rawPhone, String clientIp) {
        String phone = AzPhone.normalize(rawPhone);
        if (otpIpRateLimiter.isBlocked(clientIp)) {
            throw ApiErrors.conflict(ErrorCode.AUTH_OTP_RATE_LIMIT);
        }

        // Per-phone: max 3 OTPs per 10 minutes (DB — multi-instance safe)
        LocalDateTime tenMinutesAgo = LocalDateTime.now().minusMinutes(10);
        long recentCount = otpRepository.countRecentByPhone(phone, tenMinutesAgo);
        if (recentCount >= 3) {
            throw ApiErrors.conflict(ErrorCode.AUTH_OTP_RATE_LIMIT);
        }

        String code = generateCode();
        OtpCode otp = OtpCode.builder()
                .phone(phone)
                .code(RefreshTokenService.hash(code))
                .expiresAt(LocalDateTime.now().plusMinutes(otpExpiryMinutes))
                .build();
        otpRepository.save(otp);
        otpIpRateLimiter.recordSend(clientIp);

        sendCode(phone, code);
        log.info("OTP sent to {}", maskPhone(phone));

        OtpSendResponse.OtpSendResponseBuilder response = OtpSendResponse.builder()
                .message("OTP sent");
        if (shouldExposeCodeInResponse()) {
            response.code(code);
            log.info("[LOCAL] OTP code returned in API response for {}", maskPhone(phone));
        }
        return response.build();
    }

    /** Explicit local opt-in only — never on prod profile, never because SMS is disabled. */
    private boolean shouldExposeCodeInResponse() {
        if (environment.matchesProfiles("prod")) {
            return false;
        }
        return exposeCodeInResponse;
    }

    // ─────────────────────────────────────────────
    // Verify OTP and return JWT
    // ─────────────────────────────────────────────

    @Transactional
    public AuthSession verifyOtp(String phone, String code) {
        return verifyOtp(phone, code, RefreshTokenContext.web());
    }

    @Transactional
    public AuthSession verifyOtp(String rawPhone, String code, RefreshTokenContext tokenContext) {
        String phone = AzPhone.normalize(rawPhone);
        consumeOtp(phone, code);

        // Create buyer account on first login
        User user = userRepository.findByPhone(phone)
                .orElseGet(() -> userRepository.save(
                        User.builder()
                                .phone(phone)
                                .email(phone + "@otp.placeholder")
                                .password("")
                                .firstName("")
                                .lastName("")
                                .role(Role.BUYER)
                                .phoneVerified(true)
                                .build()
                ));

        if (!user.isEnabled()) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_ACCOUNT_DISABLED);
        }

        String accessToken = jwtUtil.generateToken(
                org.springframework.security.core.userdetails.User
                        .withUsername(user.getEmail())
                        .password("{noop}")
                        .authorities("ROLE_" + user.getRole().name())
                        .build(),
                user.getId()
        );

        AuthResponse body = AuthResponse.builder()
                .userId(user.getId())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .phone(user.getPhone())
                .role(user.getRole())
                .build();
        return new AuthSession(body, accessToken, refreshTokenService.issue(user, tokenContext));
    }

    /**
     * Re-authenticates an already signed-in account without issuing another session or creating
     * a user. Intended for destructive operations such as account deletion.
     */
    @Transactional
    public void verifyExistingAccountOtp(User principal, String code) {
        User existing = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.USER_NOT_FOUND));
        if (!existing.getPhone().equals(principal.getPhone())) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        consumeOtp(existing.getPhone(), code);
    }

    private void consumeOtp(String phone, String code) {
        OtpCode otp = otpRepository
                .findFirstByPhoneAndUsedFalseAndExpiresAtAfterOrderByCreatedAtDesc(phone, LocalDateTime.now())
                .orElseThrow(() -> ApiErrors.unauthorized(ErrorCode.AUTH_OTP_EXPIRED));

        // Every comparison first claims an attempt slot atomically, in its own committed
        // transaction — read-then-check let parallel guesses all pass the limit check
        // (AUTH-CONC-001). The slot stays spent even though the caller rolls back on failure.
        Long otpId = otp.getId();
        Integer claimed = requiresNewTx.execute(status -> otpRepository.claimAttempt(otpId, maxAttempts));
        if (claimed == null || claimed == 0) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_OTP_LIMIT_EXCEEDED);
        }
        if (!constantTimeEquals(otp.getCode(), RefreshTokenService.hash(code))) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_OTP_INVALID);
        }
        // One winner per code: parallel verifies of the same right code all passed the compare
        // and each opened a session (AUTH-CONC-002). The conditional update row-locks; the rest
        // see used=true once the winner commits and get 0 rows.
        if (otpRepository.markUsed(otpId) == 0) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_OTP_EXPIRED);
        }
    }

    // ─────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────

    private String generateCode() {
        return String.format("%06d", RANDOM.nextInt(1_000_000));
    }

    /** Constant-time compare for hashed OTP codes. */
    private static boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) {
            return false;
        }
        byte[] x = a.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        byte[] y = b.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        return java.security.MessageDigest.isEqual(x, y);
    }

    private String maskPhone(String phone) {
        if (phone.length() <= 4) return "****";
        return phone.substring(0, 3) + "****" + phone.substring(phone.length() - 2);
    }

    /** Telegram first if this phone has linked a chat (see docs/TELEGRAM.md), then WhatsApp (no
     * linking step needed — see WhatsAppService; before a real OTP template is approved, this
     * only lands inside a 24h session the recipient opened by messaging the business number
     * first — WhatsAppService#sendOtpCode falls back to that automatically, so in practice it
     * almost never succeeds for a real user yet), SMS otherwise. Each channel's failure falls
     * through to the next rather than failing the whole request; only a fully unavailable SMS
     * channel throws. */
    private void sendCode(String phone, String code) {
        String chatId = userRepository.findByPhone(phone)
                .map(User::getTelegramChatId)
                .orElse(null);
        if (chatId != null && telegramService.isEnabled()) {
            String text = "Avtoline - Doğrulama kodu: " + code + ". 5 dəqiqə ərzində etibarlıdır.";
            if (telegramService.sendMessage(chatId, text)) {
                return;
            }
            log.warn("Telegram OTP send failed for {}, trying WhatsApp/SMS", maskPhone(phone));
        }
        if (whatsAppService.isEnabled() && whatsAppService.sendOtpCode(phone, code)) {
            return;
        }
        sendSms(phone, code);
    }

    private void sendSms(String phone, String code) {
        boolean prod = environment.matchesProfiles("prod");
        if (!smsEnabled || snsClient == null) {
            // Never pretend SMS was sent in production — login/publish would soft-lock users.
            if (prod) {
                log.error("OTP SMS unavailable in prod (smsEnabled={}, snsPresent={})",
                        smsEnabled, snsClient != null);
                throw ApiErrors.serviceUnavailable(ErrorCode.SMS_UNAVAILABLE);
            }
            log.info("[DEV] OTP delivery skipped for {}; local response exposure remains separately gated",
                    maskPhone(phone));
            return;
        }
        try {
            snsClient.publish(PublishRequest.builder()
                    .phoneNumber(phone)
                    .message("Avtoline - Doğrulama kodu: " + code + ". 5 dəqiqə ərzində etibarlıdır.")
                    .build());
        } catch (Exception e) {
            log.error("Failed to send SMS to {}: {}", maskPhone(phone), e.getMessage());
            throw ApiErrors.serviceUnavailable(ErrorCode.SMS_UNAVAILABLE);
        }
    }
}
