package com.cars.whatsapp;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * Receives Meta's WhatsApp Cloud API webhook — the verification handshake (GET, once, when you
 * paste the Callback URL + Verify Token into the app dashboard) and, after that, delivery-status
 * and incoming-message events (POST). Public — Meta calls this directly, it can't send our
 * session cookie or CSRF token (see SecurityConfig permitAll + CSRF exemption), same as
 * TelegramWebhookController. Not required for outbound sending (WhatsAppService) to work at
 * all — only for Meta to consider the app's webhook "configured" and to receive these events.
 */
@RestController
@RequestMapping("/api/whatsapp")
@Slf4j
public class WhatsAppWebhookController {

    @Value("${app.whatsapp.webhook-verify-token:}")
    private String verifyToken;

    /** Meta's one-time handshake: echoes back hub.challenge only if hub.verify_token matches
     * what you configured on both sides — proves the request actually came from your own app
     * setup, not a random hit on a guessable URL. */
    @GetMapping("/webhook")
    public ResponseEntity<String> verify(
            @RequestParam("hub.mode") String mode,
            @RequestParam("hub.verify_token") String token,
            @RequestParam("hub.challenge") String challenge
    ) {
        if (!"subscribe".equals(mode) || verifyToken.isBlank() || !verifyToken.equals(token)) {
            log.warn("WhatsApp webhook verification rejected (mode={})", mode);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(challenge);
    }

    /** Delivery-status updates (sent/delivered/read/failed) and incoming messages. Logged only
     * for now — nothing in the product depends on this yet. Always 200: Meta retries on
     * non-2xx, and disables the webhook after enough consecutive failures, so an event this
     * handler doesn't recognize should never turn into an error response. */
    @SuppressWarnings("unchecked")
    @PostMapping("/webhook")
    public ResponseEntity<Void> receive(@RequestBody Map<String, Object> payload) {
        try {
            List<Map<String, Object>> entries = (List<Map<String, Object>>) payload.get("entry");
            for (Map<String, Object> entry : entries) {
                List<Map<String, Object>> changes = (List<Map<String, Object>>) entry.get("changes");
                for (Map<String, Object> change : changes) {
                    Map<String, Object> value = (Map<String, Object>) change.get("value");
                    logStatuses((List<Map<String, Object>>) value.get("statuses"));
                    logMessages((List<Map<String, Object>>) value.get("messages"));
                }
            }
        } catch (Exception e) {
            log.warn("WhatsApp webhook payload didn't match the expected shape: {}", e.getMessage());
        }
        return ResponseEntity.ok().build();
    }

    private void logStatuses(List<Map<String, Object>> statuses) {
        if (statuses == null) return;
        for (Map<String, Object> status : statuses) {
            log.info("WhatsApp status: id={} status={} recipient={}",
                    status.get("id"), status.get("status"), status.get("recipient_id"));
        }
    }

    private void logMessages(List<Map<String, Object>> messages) {
        if (messages == null) return;
        for (Map<String, Object> message : messages) {
            log.info("WhatsApp inbound message: id={} from={} type={}",
                    message.get("id"), message.get("from"), message.get("type"));
        }
    }
}
