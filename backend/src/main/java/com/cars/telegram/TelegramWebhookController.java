package com.cars.telegram;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Receives Telegram Bot API updates. Public — Telegram calls this directly, it can't send
 * our session cookies or CSRF token (see SecurityConfig permitAll + CSRF exemption).
 * Always returns 200 regardless of outcome — Telegram retries on non-2xx, and there is
 * nothing a retry would fix here (unknown command, unrecognized phone, etc. are terminal).
 * Exception: while Telegram is switched off (app.telegram.enabled) it answers 404 and does nothing.
 */
@RestController
@RequestMapping("/api/telegram")
@RequiredArgsConstructor
@Slf4j
public class TelegramWebhookController {

    private final TelegramService telegramService;

    @PostMapping("/webhook")
    public ResponseEntity<Void> webhook(@RequestBody TelegramUpdate update) {
        // Off: nothing is read or linked — the call is unauthenticated, so a forged update
        // must not be able to tie a stranger's phone to an attacker's chat.
        if (!telegramService.isEnabled()) {
            return ResponseEntity.notFound().build();
        }
        TelegramUpdate.Message message = update.getMessage();
        if (message == null || message.getChat() == null) {
            return ResponseEntity.ok().build();
        }
        Long chatId = message.getChat().getId();

        TelegramUpdate.Contact contact = message.getContact();
        if (contact != null && contact.getPhoneNumber() != null) {
            handleContactShare(chatId, contact, message.getFrom());
            return ResponseEntity.ok().build();
        }

        String text = message.getText();
        if (text != null && text.startsWith("/start")) {
            telegramService.sendContactRequest(
                    String.valueOf(chatId),
                    "Salam! Avtoline hesabınızı təsdiqləmək üçün aşağıdakı düymə ilə nömrənizi paylaşın."
            );
        }
        return ResponseEntity.ok().build();
    }

    private void handleContactShare(Long chatId, TelegramUpdate.Contact contact, TelegramUpdate.From from) {
        // Only accept a contact the sender shared about themselves — not a forwarded card
        // for someone else, which would otherwise let anyone link a stranger's phone.
        if (from == null || contact.getUserId() == null || !contact.getUserId().equals(from.getId())) {
            log.warn("Telegram contact share rejected — sender/contact mismatch (chat {})", chatId);
            telegramService.sendMessage(String.valueOf(chatId),
                    "Xəta: yalnız öz nömrənizi paylaşa bilərsiniz.");
            return;
        }
        telegramService.linkChatToPhone(chatId, contact.getPhoneNumber());
        telegramService.sendMessage(String.valueOf(chatId),
                "✅ Hesabınız təsdiqləndi! Bundan sonra doğrulama kodları buraya göndəriləcək.");
    }
}
