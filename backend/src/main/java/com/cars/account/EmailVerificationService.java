package com.cars.account;

import com.cars.auth.RefreshTokenService;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.email.EmailService;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.security.SecureRandom;
import java.time.LocalDateTime;

/**
 * Fills the gap docs/NOTIFICATIONS.md §4.1 flagged: {@code User.emailVerified} existed in the DB
 * with no flow that ever set it {@code true}. Mirrors {@code OtpService}'s phone-OTP pattern —
 * 6-digit hashed code, expiry, max attempts — over email instead of SMS/Telegram.
 */
@Service
public class EmailVerificationService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final EmailVerificationRepository emailVerificationRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final TransactionTemplate requiresNewTx;

    public EmailVerificationService(
            EmailVerificationRepository emailVerificationRepository,
            UserRepository userRepository,
            EmailService emailService,
            PlatformTransactionManager transactionManager
    ) {
        this.emailVerificationRepository = emailVerificationRepository;
        this.userRepository = userRepository;
        this.emailService = emailService;
        this.requiresNewTx = new TransactionTemplate(transactionManager);
        this.requiresNewTx.setPropagationBehavior(
                org.springframework.transaction.TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @Value("${app.email-verification.expiry-minutes:15}")
    private int expiryMinutes;

    @Value("${app.email-verification.max-attempts:5}")
    private int maxAttempts;

    @Transactional
    public void sendCode(User principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.USER_NOT_FOUND));
        String email = requireVerifiableEmail(user);

        LocalDateTime tenMinutesAgo = LocalDateTime.now().minusMinutes(10);
        if (emailVerificationRepository.countRecentByEmail(email, tenMinutesAgo) >= 3) {
            throw ApiErrors.conflict(ErrorCode.EMAIL_VERIFICATION_RATE_LIMIT);
        }

        String code = generateCode();
        emailVerificationRepository.save(EmailVerificationCode.builder()
                .email(email)
                .code(RefreshTokenService.hash(code))
                .expiresAt(LocalDateTime.now().plusMinutes(expiryMinutes))
                .build());

        emailService.sendEmailVerificationCode(email, code);
    }

    /** Returns the freshly reloaded, now-verified user — the caller's own principal object is a
     * separate, stale instance and won't reflect emailVerified after this call. */
    @Transactional
    public User verifyCode(User principal, String code) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.USER_NOT_FOUND));
        String email = requireVerifiableEmail(user);

        EmailVerificationCode verification = emailVerificationRepository
                .findFirstByEmailAndUsedFalseAndExpiresAtAfterOrderByCreatedAtDesc(email, LocalDateTime.now())
                .orElseThrow(() -> ApiErrors.unauthorized(ErrorCode.EMAIL_VERIFICATION_EXPIRED));

        if (verification.getAttempts() >= maxAttempts) {
            throw ApiErrors.unauthorized(ErrorCode.EMAIL_VERIFICATION_LIMIT_EXCEEDED);
        }
        if (!constantTimeEquals(verification.getCode(), RefreshTokenService.hash(code))) {
            Long id = verification.getId();
            requiresNewTx.executeWithoutResult(status -> emailVerificationRepository.incrementAttempts(id));
            throw ApiErrors.unauthorized(ErrorCode.EMAIL_VERIFICATION_INVALID);
        }

        verification.setUsed(true);
        emailVerificationRepository.save(verification);

        user.setEmailVerified(true);
        return userRepository.save(user);
    }

    private static String requireVerifiableEmail(User user) {
        String email = user.getEmail();
        if (email == null || email.isBlank() || email.endsWith("@otp.placeholder")) {
            throw ApiErrors.badRequest(ErrorCode.EMAIL_VERIFICATION_NO_EMAIL);
        }
        if (Boolean.TRUE.equals(user.getEmailVerified())) {
            throw ApiErrors.conflict(ErrorCode.EMAIL_VERIFICATION_ALREADY_VERIFIED);
        }
        return email;
    }

    private String generateCode() {
        return String.format("%06d", RANDOM.nextInt(1_000_000));
    }

    private static boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) {
            return false;
        }
        byte[] x = a.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        byte[] y = b.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        return java.security.MessageDigest.isEqual(x, y);
    }
}
