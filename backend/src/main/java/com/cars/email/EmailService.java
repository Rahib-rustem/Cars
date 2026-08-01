package com.cars.email;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Service
@Slf4j
public class EmailService {

    @Value("${app.email.enabled:false}")
    private boolean emailEnabled;

    @Value("${app.email.from:noreply@avtoline.az}")
    private String fromAddress;

    @Value("${app.email.from-name:Avtoline}")
    private String fromName;

    @Value("${app.email.zeptomail.token:}")
    private String zeptoMailToken;

    private static final String ZEPTOMAIL_URL = "https://api.zeptomail.com/v1.1/email";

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

    private void send(String toEmail, String subject, String textBody, String htmlBody) {
        if (!emailEnabled || zeptoMailToken.isBlank()) {
            log.info("[DEV] Email to {} — subject: {}\n{}", maskEmail(toEmail), subject, textBody);
            return;
        }

        try {
            RestClient client = RestClient.builder()
                    .baseUrl(ZEPTOMAIL_URL)
                    .defaultHeader("Authorization", "Zoho-enczapikey " + zeptoMailToken)
                    .defaultHeader("Accept", MediaType.APPLICATION_JSON_VALUE)
                    .build();

            Map<String, Object> body = Map.of(
                    "from", Map.of("address", fromAddress, "name", fromName),
                    "to", List.of(Map.of("email_address", Map.of("address", toEmail))),
                    "subject", subject,
                    "htmlbody", htmlBody,
                    "textbody", textBody
            );

            client.post()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .toBodilessEntity();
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
