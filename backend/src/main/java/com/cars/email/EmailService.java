package com.cars.email;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import jakarta.annotation.PostConstruct;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.email.enabled:false}")
    private boolean emailEnabled;

    @Value("${app.email.from:noreply@avtoline.az}")
    private String fromAddress;

    @Value("${app.email.from-name:Avtoline}")
    private String fromName;

    @Value("${spring.mail.username:}")
    private String smtpUsername;

    @Value("${spring.mail.host:__unset__}")
    private String smtpHostDebug;

    @Value("${SMTP_USERNAME:__unset__}")
    private String smtpUsernameRawEnvDebug;

    /** One-time boot log — pins down exactly what Spring resolved, no guessing from prod. */
    @PostConstruct
    void logResolvedMailConfig() {
        log.info("[EmailService boot] emailEnabled={} spring.mail.host={} spring.mail.username.blank={} raw-env-SMTP_USERNAME-seen={}",
                emailEnabled, smtpHostDebug, smtpUsername.isBlank(), !"__unset__".equals(smtpUsernameRawEnvDebug));
    }

    public void sendPasswordResetEmail(String toEmail, String resetUrl) {
        String subject = "Avtoline — Şifrə sıfırlama";
        String textBody = """
                Salam,

                Avtoline hesabınız üçün şifrə sıfırlama sorğusu aldıq.
                Aşağıdakı linkə klik edərək yeni şifrə təyin edin (1 saat ərzində etibarlıdır):

                %s

                Bu sorğunu siz göndərməmisinizsə, bu e-poçtu nəzərə almayın.

                Avtoline komandası
                """.formatted(resetUrl);

        String htmlBody = """
                <p>Salam,</p>
                <p>Avtoline hesabınız üçün şifrə sıfırlama sorğusu aldıq.</p>
                <p><a href="%s" style="display:inline-block;padding:12px 24px;background:#2563eb;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">Şifrəni sıfırla</a></p>
                <p style="color:#6b7280;font-size:13px;">Link 1 saat ərzində etibarlıdır. Bu sorğunu siz göndərməmisinizsə, bu e-poçtu nəzərə almayın.</p>
                <p style="color:#9ca3af;font-size:12px;">Avtoline komandası</p>
                """.formatted(resetUrl);

        send(toEmail, subject, textBody, htmlBody);
    }

    public void sendEmailVerificationCode(String toEmail, String code) {
        String subject = "Avtoline — E-poçt təsdiqləmə kodu";
        String textBody = """
                Salam,

                Avtoline hesabınızdakı e-poçt ünvanını təsdiqləmək üçün kod:

                %s

                Kod 15 dəqiqə ərzində etibarlıdır. Bu sorğunu siz göndərməmisinizsə, bu e-poçtu
                nəzərə almayın.

                Avtoline komandası
                """.formatted(code);

        String htmlBody = """
                <p>Salam,</p>
                <p>Avtoline hesabınızdakı e-poçt ünvanını təsdiqləmək üçün kod:</p>
                <p style="font-size:28px;font-weight:700;letter-spacing:4px;color:#111827;">%s</p>
                <p style="color:#6b7280;font-size:13px;">Kod 15 dəqiqə ərzində etibarlıdır. Bu sorğunu siz göndərməmisinizsə, bu e-poçtu nəzərə almayın.</p>
                <p style="color:#9ca3af;font-size:12px;">Avtoline komandası</p>
                """.formatted(code);

        send(toEmail, subject, textBody, htmlBody);
    }

    private void send(String toEmail, String subject, String textBody, String htmlBody) {
        if (!emailEnabled || smtpUsername.isBlank()) {
            log.info("[DEV] Email to {} — subject: {}\n{}", maskEmail(toEmail), subject, textBody);
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromAddress, fromName);
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(textBody, htmlBody);

            mailSender.send(message);
            log.info("Email sent to {} — subject: {}", maskEmail(toEmail), subject);
        } catch (Exception e) {
            log.error("Failed to send email to {}: {}", maskEmail(toEmail), e.getMessage());
            throw ApiErrors.serviceUnavailable(ErrorCode.EMAIL_UNAVAILABLE);
        }
    }

    private String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 1) return "***";
        return email.charAt(0) + "***" + email.substring(at);
    }
}
