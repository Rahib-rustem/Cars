package com.cars.whatsapp;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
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

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    @Value("${app.whatsapp.webhook-verify-token:}")
    private String verifyToken;

    /** App Secret (Meta App Dashboard > App settings > Basic) — HMAC key for X-Hub-Signature-256.
     * Blank means verification is skipped (logged), not that requests are rejected. */
    @Value("${app.whatsapp.app-secret:}")
    private String appSecret;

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
     * for now — nothing in the product depends on this yet. Always 200 once past signature
     * verification: Meta retries on non-2xx, and disables the webhook after enough consecutive
     * failures, so an event this handler doesn't recognize should never turn into an error
     * response. Takes the body as a raw String (not a pre-parsed Map) so the signature can be
     * verified against the exact bytes Meta signed, before any JSON parsing happens. */
    @SuppressWarnings("unchecked")
    @PostMapping("/webhook")
    public ResponseEntity<Void> receive(
            @RequestHeader(value = "X-Hub-Signature-256", required = false) String signatureHeader,
            @RequestBody String rawBody
    ) {
        if (appSecret.isBlank()) {
            log.warn("WhatsApp webhook signature verification skipped — app.whatsapp.app-secret not configured");
        } else if (!isValidSignature(rawBody, signatureHeader)) {
            log.warn("WhatsApp webhook rejected — missing or invalid X-Hub-Signature-256");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        try {
            Map<String, Object> payload = OBJECT_MAPPER.readValue(rawBody, Map.class);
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

    /** Constant-time HMAC-SHA256 comparison of the raw body against Meta's signature header,
     * keyed by the App Secret — the standard way to prove a webhook POST actually came from
     * Meta and wasn't forged against this public, unauthenticated endpoint. */
    private boolean isValidSignature(String rawBody, String signatureHeader) {
        if (signatureHeader == null || !signatureHeader.startsWith("sha256=")) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(appSecret.getBytes(StandardCharsets.UTF_8), HMAC_ALGORITHM));
            byte[] computed = mac.doFinal(rawBody.getBytes(StandardCharsets.UTF_8));
            String computedHex = HexFormat.of().formatHex(computed);
            String providedHex = signatureHeader.substring("sha256=".length());
            return MessageDigest.isEqual(
                    computedHex.getBytes(StandardCharsets.UTF_8),
                    providedHex.getBytes(StandardCharsets.UTF_8)
            );
        } catch (Exception e) {
            log.warn("WhatsApp webhook signature check failed unexpectedly: {}", e.getMessage());
            return false;
        }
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
