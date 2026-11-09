package com.cars.telegram;

import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.util.Map;

/**
 * Thin wrapper around the Telegram Bot API. See docs/TELEGRAM.md — OTP prefers this channel
 * for users who've linked their account, falling back to SMS otherwise (never the reverse:
 * a Telegram failure must not surface as an error to the caller, just a "try SMS instead").
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class TelegramService {

    private final UserRepository userRepository;

    /** Master switch — see application.properties. */
    @Value("${app.telegram.enabled:false}")
    private boolean enabled;

    @Value("${app.telegram.bot-token:}")
    private String botToken;

    /** The secret_token given to setWebhook; Telegram sends it back on every webhook call.
     * Optional for now (owner, 2026-11-09): unset → the webhook is not authenticated. */
    @Value("${app.telegram.webhook-secret:}")
    private String webhookSecret = "";

    @Value("${app.telegram.bot-username:}")
    private String botUsername;

    public boolean isEnabled() {
        return enabled && !botToken.isBlank();
    }

    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    void warnWhenWebhookIsUnauthenticated() {
        if (isEnabled() && webhookSecret.isBlank()) {
            log.warn("Telegram is on without TELEGRAM_WEBHOOK_SECRET — the webhook accepts unauthenticated "
                    + "calls, so a forged update can link any phone to another chat. Set the secret and "
                    + "call setWebhook with secret_token to close this (docs/TELEGRAM.md).");
        }
    }

    /** Whether a webhook call carries our secret (X-Telegram-Bot-Api-Secret-Token), compared in
     * constant time. With no secret configured every call passes — the pre-2026-10-24 behaviour,
     * where a forged update can still link a stranger's phone to an attacker's chat. */
    public boolean isAuthenticWebhook(String secretHeader) {
        if (webhookSecret.isBlank()) {
            return true;
        }
        if (secretHeader == null) {
            return false;
        }
        return java.security.MessageDigest.isEqual(
                webhookSecret.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                secretHeader.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    public String botUsername() {
        return botUsername;
    }

    /** Deep link that opens a chat with the bot and fires its /start handler. */
    public String linkUrl() {
        return "https://t.me/" + botUsername + "?start=link";
    }

    /** @return true if Telegram accepted the message — false (never throws) on any failure,
     * so callers can fall back to another channel without special-casing exceptions. */
    public boolean sendMessage(String chatId, String text) {
        if (!isEnabled()) return false;
        try {
            RestClient.builder()
                    .baseUrl("https://api.telegram.org/bot" + botToken)
                    .build()
                    .post()
                    .uri("/sendMessage")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("chat_id", chatId, "text", text))
                    .retrieve()
                    .toBodilessEntity();
            return true;
        } catch (Exception e) {
            log.warn("Telegram sendMessage failed for chat {}: {}", chatId, e.getMessage());
            return false;
        }
    }

    /** Prompts the user to share their phone via Telegram's native contact button — the only
     * way we can link a chat_id to a phone number without asking them to type it. */
    public boolean sendContactRequest(String chatId, String text) {
        if (!isEnabled()) return false;
        try {
            Map<String, Object> keyboardButton = Map.of(
                    "text", "📱 Nömrəni paylaş",
                    "request_contact", true
            );
            Map<String, Object> replyMarkup = Map.of(
                    "keyboard", new Object[][]{{keyboardButton}},
                    "resize_keyboard", true,
                    "one_time_keyboard", true
            );
            RestClient.builder()
                    .baseUrl("https://api.telegram.org/bot" + botToken)
                    .build()
                    .post()
                    .uri("/sendMessage")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("chat_id", chatId, "text", text, "reply_markup", replyMarkup))
                    .retrieve()
                    .toBodilessEntity();
            return true;
        } catch (Exception e) {
            log.warn("Telegram sendContactRequest failed for chat {}: {}", chatId, e.getMessage());
            return false;
        }
    }

    /** Links a shared Telegram contact to the matching user account by phone number — same
     * "first verified contact creates the account" convention as OtpService#verifyOtp uses
     * for SMS, so sharing a phone here works identically whether or not that phone has ever
     * touched the site before. Telegram already proved phone ownership (native contact
     * share, self-share enforced by the caller), same trust level as a verified SMS code.
     * @return the linked/created user's id. */
    @Transactional
    public Long linkChatToPhone(Long chatId, String rawPhone) {
        String normalized = normalizePhone(rawPhone);
        User user = userRepository.findByPhone(normalized).orElseGet(() -> userRepository.save(
                User.builder()
                        .phone(normalized)
                        .email(normalized + "@otp.placeholder")
                        .password("")
                        .firstName("")
                        .lastName("")
                        .role(Role.BUYER)
                        .phoneVerified(true)
                        .build()
        ));
        user.setTelegramChatId(String.valueOf(chatId));
        userRepository.save(user);
        return user.getId();
    }

    /** Telegram sends contact numbers as digits only (no leading +); our stored format
     * always has one — strip everything but digits, then re-add it, so both shapes match. */
    static String normalizePhone(String raw) {
        String digits = raw.replaceAll("[^0-9]", "");
        return "+" + digits;
    }
}
