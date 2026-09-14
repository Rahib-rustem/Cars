package com.cars.whatsapp;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

/**
 * Thin wrapper around Meta's WhatsApp Cloud API. Temporary/experimental — being tried as a
 * possible stand-in for TelegramService: unlike Telegram, no "user must message the bot first"
 * linking step is needed, since any phone number can be messaged directly. The catch is Meta's
 * template requirement — outside a customer-initiated 24h session, only a pre-approved template
 * can be sent, and Meta's own sample template (e.g. "jaspers_market_plain_text_v1", handed out
 * with every test number) has fixed text and no variable slot, so it can never actually carry an
 * OTP code. Never throws — returns false on any failure so callers fall back to another channel,
 * same contract as TelegramService#sendMessage.
 */
@Service
@Slf4j
public class WhatsAppService {

    @Value("${app.whatsapp.access-token:}")
    private String accessToken;

    @Value("${app.whatsapp.phone-number-id:}")
    private String phoneNumberId;

    @Value("${app.whatsapp.otp-template-name:}")
    private String otpTemplateName;

    @Value("${app.whatsapp.otp-template-lang:az}")
    private String otpTemplateLang;

    @Value("${app.whatsapp.reset-template-name:}")
    private String resetTemplateName;

    @Value("${app.whatsapp.reset-template-lang:az}")
    private String resetTemplateLang;

    public boolean isEnabled() {
        return !accessToken.isBlank() && !phoneNumberId.isBlank();
    }

    /** True only once a real, parameterized OTP template is configured — see class javadoc on
     * why the default sample template must never be treated as "OTP delivered". */
    public boolean isOtpTemplateConfigured() {
        return isEnabled() && !otpTemplateName.isBlank();
    }

    /** True only once a real, parameterized password-reset template is configured. */
    public boolean isResetTemplateConfigured() {
        return isEnabled() && !resetTemplateName.isBlank();
    }

    /** Sends the configured OTP template with {@code code} as its first body parameter — falls
     * back to a freeform text message (see {@link #sendText}) when no template is configured
     * yet, which only works inside a 24h customer-initiated session (recipient must have
     * messaged this WhatsApp number first) but needs no Meta template approval, so it's usable
     * for testing today.
     * @return true if WhatsApp accepted the message — never throws. */
    public boolean sendOtpCode(String phoneE164, String code) {
        if (isOtpTemplateConfigured()) {
            return sendTemplate(phoneE164, otpTemplateName, otpTemplateLang, List.of(bodyParam(code)));
        }
        return sendText(phoneE164, "Avtoline - Doğrulama kodu: " + code + ". 5 dəqiqə ərzində etibarlıdır.");
    }

    /** Sends the configured password-reset template with {@code resetUrl} as its first body
     * parameter — falls back to freeform text (see {@link #sendText}) when no template is
     * configured yet, same as {@link #sendOtpCode}. */
    public boolean sendResetLink(String phoneE164, String resetUrl) {
        if (isResetTemplateConfigured()) {
            return sendTemplate(phoneE164, resetTemplateName, resetTemplateLang, List.of(bodyParam(resetUrl)));
        }
        return sendText(phoneE164, "Avtoline — Şifrə sıfırlama sorğusu.\n\n"
                + "Aşağıdakı linkə klik edərək yeni şifrə təyin edin (1 saat ərzində etibarlıdır):\n\n"
                + resetUrl + "\n\n"
                + "Bu sorğunu siz göndərməmisinizsə, bu mesajı nəzərə almayın.");
    }

    private static Map<String, Object> bodyParam(String text) {
        return Map.of("type", "body", "parameters", List.of(Map.of("type", "text", "text", text)));
    }

    /** Sends a template with no parameters — for connectivity/credential testing with Meta's
     * default sample template, or any approved template that takes none. */
    public boolean sendTestTemplate(String phoneE164, String templateName, String languageCode) {
        return sendTemplate(phoneE164, templateName, languageCode, null);
    }

    /** Freeform text — only deliverable inside a 24h window opened by the recipient messaging
     * this WhatsApp number first (Meta rejects it otherwise); needs no template/approval, so
     * it's how OTP delivery gets tested today before a real approved template exists.
     * @return true if WhatsApp accepted the message — never throws. */
    public boolean sendText(String phoneE164, String text) {
        if (!isEnabled()) return false;
        try {
            RestClient.builder()
                    .baseUrl("https://graph.facebook.com/v25.0/" + phoneNumberId)
                    .defaultHeader("Authorization", "Bearer " + accessToken)
                    .build()
                    .post()
                    .uri("/messages")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "messaging_product", "whatsapp",
                            "to", toWhatsAppFormat(phoneE164),
                            "type", "text",
                            "text", Map.of("body", text)
                    ))
                    .retrieve()
                    .toBodilessEntity();
            return true;
        } catch (Exception e) {
            log.warn("WhatsApp sendText failed for {}: {}", phoneE164, e.getMessage());
            return false;
        }
    }

    private boolean sendTemplate(String phoneE164, String templateName, String languageCode, List<Map<String, Object>> components) {
        if (!isEnabled()) return false;
        try {
            Map<String, Object> template = components == null
                    ? Map.of("name", templateName, "language", Map.of("code", languageCode))
                    : Map.of("name", templateName, "language", Map.of("code", languageCode), "components", components);
            RestClient.builder()
                    .baseUrl("https://graph.facebook.com/v25.0/" + phoneNumberId)
                    .defaultHeader("Authorization", "Bearer " + accessToken)
                    .build()
                    .post()
                    .uri("/messages")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "messaging_product", "whatsapp",
                            "to", toWhatsAppFormat(phoneE164),
                            "type", "template",
                            "template", template
                    ))
                    .retrieve()
                    .toBodilessEntity();
            return true;
        } catch (Exception e) {
            log.warn("WhatsApp sendTemplate failed for {}: {}", phoneE164, e.getMessage());
            return false;
        }
    }

    /** The Cloud API expects digits only (country code + number, no "+") — our stored phone
     * format is E.164 with a leading "+" (see TelegramService#normalizePhone for the mirror
     * conversion on that side). */
    static String toWhatsAppFormat(String phoneE164) {
        return phoneE164.replaceAll("[^0-9]", "");
    }
}
