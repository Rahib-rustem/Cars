package com.cars.whatsapp;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Covers config-driven gating, phone formatting, and the "never throws — always returns
 * false when disabled" contract that {@link com.cars.auth.OtpService}'s fallback chain
 * depends on. Deliberately does NOT exercise the real outbound HTTP call to Meta's Graph
 * API (same boundary TelegramServiceTest already draws for its own sendMessage) — no test
 * here may ever place a real WhatsApp call. Every send* assertion below relies on
 * {@code isEnabled()} short-circuiting before any network attempt, verified with a blank
 * access token / phone number id (both fields default blank via @Value(...:"")), so there
 * is nothing to point at any real endpoint even by accident.
 */
class WhatsAppServiceTest {

    /** @Value defaults (the ":" fallback in e.g. @Value("${app.whatsapp.access-token:}"))
     * only resolve through Spring's property injection — a plain `new WhatsAppService()`
     * leaves every String field null, not "". Seed every field blank here so tests only
     * need to set what they actually care about. */
    private WhatsAppService newService() {
        WhatsAppService service = new WhatsAppService();
        ReflectionTestUtils.setField(service, "accessToken", "");
        ReflectionTestUtils.setField(service, "phoneNumberId", "");
        ReflectionTestUtils.setField(service, "otpTemplateName", "");
        ReflectionTestUtils.setField(service, "resetTemplateName", "");
        return service;
    }

    // ── isEnabled ──────────────────────────────────────────────────────────

    @Test
    void isEnabled_bothTokenAndPhoneNumberIdSet_true() {
        WhatsAppService service = newService();
        ReflectionTestUtils.setField(service, "accessToken", "token-123");
        ReflectionTestUtils.setField(service, "phoneNumberId", "555");

        assertTrue(service.isEnabled());
    }

    @Test
    void isEnabled_blankAccessToken_false() {
        WhatsAppService service = newService();
        ReflectionTestUtils.setField(service, "accessToken", "");
        ReflectionTestUtils.setField(service, "phoneNumberId", "555");

        assertFalse(service.isEnabled());
    }

    @Test
    void isEnabled_blankPhoneNumberId_false() {
        WhatsAppService service = newService();
        ReflectionTestUtils.setField(service, "accessToken", "token-123");
        ReflectionTestUtils.setField(service, "phoneNumberId", "");

        assertFalse(service.isEnabled());
    }

    @Test
    void isEnabled_neitherSet_false() {
        assertFalse(newService().isEnabled());
    }

    // ── isOtpTemplateConfigured / isResetTemplateConfigured ───────────────

    @Test
    void isOtpTemplateConfigured_enabledWithTemplateName_true() {
        WhatsAppService service = newService();
        ReflectionTestUtils.setField(service, "accessToken", "token-123");
        ReflectionTestUtils.setField(service, "phoneNumberId", "555");
        ReflectionTestUtils.setField(service, "otpTemplateName", "otp_code_v1");

        assertTrue(service.isOtpTemplateConfigured());
    }

    @Test
    void isOtpTemplateConfigured_enabledButNoTemplateName_false() {
        WhatsAppService service = newService();
        ReflectionTestUtils.setField(service, "accessToken", "token-123");
        ReflectionTestUtils.setField(service, "phoneNumberId", "555");
        ReflectionTestUtils.setField(service, "otpTemplateName", "");

        assertFalse(service.isOtpTemplateConfigured());
    }

    @Test
    void isOtpTemplateConfigured_templateNameSetButNotEnabled_false() {
        // A template name alone is useless without real credentials — must not report
        // "configured" and let a caller believe delivery will actually work.
        WhatsAppService service = newService();
        ReflectionTestUtils.setField(service, "accessToken", "");
        ReflectionTestUtils.setField(service, "phoneNumberId", "555");
        ReflectionTestUtils.setField(service, "otpTemplateName", "otp_code_v1");

        assertFalse(service.isOtpTemplateConfigured());
    }

    @Test
    void isResetTemplateConfigured_enabledWithTemplateName_true() {
        WhatsAppService service = newService();
        ReflectionTestUtils.setField(service, "accessToken", "token-123");
        ReflectionTestUtils.setField(service, "phoneNumberId", "555");
        ReflectionTestUtils.setField(service, "resetTemplateName", "reset_link_v1");

        assertTrue(service.isResetTemplateConfigured());
    }

    @Test
    void isResetTemplateConfigured_enabledButNoTemplateName_false() {
        WhatsAppService service = newService();
        ReflectionTestUtils.setField(service, "accessToken", "token-123");
        ReflectionTestUtils.setField(service, "phoneNumberId", "555");
        ReflectionTestUtils.setField(service, "resetTemplateName", "");

        assertFalse(service.isResetTemplateConfigured());
    }

    // ── toWhatsAppFormat ───────────────────────────────────────────────────

    @Test
    void toWhatsAppFormat_stripsLeadingPlus() {
        assertEquals("994501234567", WhatsAppService.toWhatsAppFormat("+994501234567"));
    }

    @Test
    void toWhatsAppFormat_stripsSpacesAndDashes() {
        assertEquals("994501234567", WhatsAppService.toWhatsAppFormat("+994 50-123-45-67"));
    }

    @Test
    void toWhatsAppFormat_alreadyDigitsOnly_unchanged() {
        assertEquals("994501234567", WhatsAppService.toWhatsAppFormat("994501234567"));
    }

    // ── Disabled contract: never throws, always false, never attempts a network call ──

    @Test
    void sendOtpCode_notEnabled_returnsFalseWithoutThrowing() {
        WhatsAppService service = newService();
        assertFalse(service.isEnabled(), "sanity check — fields are blank by default");

        assertFalse(service.sendOtpCode("+994501234567", "123456"));
    }

    @Test
    void sendResetLink_notEnabled_returnsFalseWithoutThrowing() {
        WhatsAppService service = newService();

        assertFalse(service.sendResetLink("+994501234567", "https://avtoline.az/reset/abc"));
    }

    @Test
    void sendText_notEnabled_returnsFalseWithoutThrowing() {
        WhatsAppService service = newService();

        assertFalse(service.sendText("+994501234567", "test"));
    }

    @Test
    void sendTestTemplate_notEnabled_returnsFalseWithoutThrowing() {
        WhatsAppService service = newService();

        assertFalse(service.sendTestTemplate("+994501234567", "jaspers_market_plain_text_v1", "en_US"));
    }

    @Test
    void sendOtpCode_otpTemplateConfiguredButNotEnabled_stillReturnsFalse() {
        // otpTemplateName alone (no real token/phoneNumberId) must not slip past the
        // isEnabled() gate through the template branch either.
        WhatsAppService service = newService();
        ReflectionTestUtils.setField(service, "otpTemplateName", "otp_code_v1");

        assertFalse(service.sendOtpCode("+994501234567", "123456"));
    }
}
