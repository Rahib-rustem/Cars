package com.cars.email;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.services.ses.SesClient;
import software.amazon.awssdk.services.ses.model.Body;
import software.amazon.awssdk.services.ses.model.Content;
import software.amazon.awssdk.services.ses.model.Destination;
import software.amazon.awssdk.services.ses.model.Message;
import software.amazon.awssdk.services.ses.model.SendEmailRequest;

@Service
@Slf4j
public class EmailService {

    private final SesClient sesClient;

    public EmailService(@Autowired(required = false) SesClient sesClient) {
        this.sesClient = sesClient;
    }

    @Value("${app.email.enabled:false}")
    private boolean emailEnabled;

    @Value("${app.email.from:noreply@avtoline.az}")
    private String fromAddress;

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

        if (!emailEnabled || sesClient == null) {
            log.info("[DEV] Password reset link for {}: {}", maskEmail(toEmail), resetUrl);
            return;
        }

        try {
            sesClient.sendEmail(SendEmailRequest.builder()
                    .source(fromAddress)
                    .destination(Destination.builder().toAddresses(toEmail).build())
                    .message(Message.builder()
                            .subject(Content.builder().charset("UTF-8").data(subject).build())
                            .body(Body.builder()
                                    .text(Content.builder().charset("UTF-8").data(textBody).build())
                                    .html(Content.builder().charset("UTF-8").data(htmlBody).build())
                                    .build())
                            .build())
                    .build());
            log.info("Password reset email sent to {}", maskEmail(toEmail));
        } catch (Exception e) {
            log.error("Failed to send password reset email to {}: {}", maskEmail(toEmail), e.getMessage());
            throw ApiErrors.serviceUnavailable(ErrorCode.EMAIL_UNAVAILABLE);
        }
    }

    private String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 1) return "***";
        return email.charAt(0) + "***" + email.substring(at);
    }
}
