package com.cars.whatsapp;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** No network call anywhere here — the webhook only ever receives, matching
 * TelegramWebhookControllerTest's own no-real-call boundary. */
class WhatsAppWebhookControllerTest {

    private static final String APP_SECRET = "test-app-secret";

    private MockMvc mockMvc;
    private WhatsAppWebhookController controller;

    @BeforeEach
    void setUp() {
        controller = new WhatsAppWebhookController();
        ReflectionTestUtils.setField(controller, "verifyToken", "avtoline-wa-test-token");
        ReflectionTestUtils.setField(controller, "appSecret", "");
        mockMvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    /** Mirrors WhatsAppWebhookController's own isValidSignature computation — the only way to
     * hand the test a genuinely valid signature without hardcoding a brittle precomputed hex
     * string tied to one exact body. */
    private static String sign(String body, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return "sha256=" + HexFormat.of().formatHex(mac.doFinal(body.getBytes(StandardCharsets.UTF_8)));
    }

    // ── GET /webhook — Meta's one-time verify handshake ───────────────────

    @Test
    void verify_subscribeModeAndMatchingToken_echoesChallenge() throws Exception {
        mockMvc.perform(get("/api/whatsapp/webhook")
                        .param("hub.mode", "subscribe")
                        .param("hub.verify_token", "avtoline-wa-test-token")
                        .param("hub.challenge", "challenge-abc-123"))
                .andExpect(status().isOk())
                .andExpect(content().string("challenge-abc-123"));
    }

    @Test
    void verify_wrongToken_rejectedForbidden() throws Exception {
        mockMvc.perform(get("/api/whatsapp/webhook")
                        .param("hub.mode", "subscribe")
                        .param("hub.verify_token", "someone-elses-guess")
                        .param("hub.challenge", "challenge-abc-123"))
                .andExpect(status().isForbidden());
    }

    @Test
    void verify_wrongMode_rejectedForbidden() throws Exception {
        mockMvc.perform(get("/api/whatsapp/webhook")
                        .param("hub.mode", "unsubscribe")
                        .param("hub.verify_token", "avtoline-wa-test-token")
                        .param("hub.challenge", "challenge-abc-123"))
                .andExpect(status().isForbidden());
    }

    @Test
    void verify_noVerifyTokenConfigured_alwaysRejected() throws Exception {
        // A blank configured token must fail closed, not accidentally accept a blank
        // hub.verify_token as "matching".
        ReflectionTestUtils.setField(controller, "verifyToken", "");

        mockMvc.perform(get("/api/whatsapp/webhook")
                        .param("hub.mode", "subscribe")
                        .param("hub.verify_token", "")
                        .param("hub.challenge", "challenge-abc-123"))
                .andExpect(status().isForbidden());
    }

    // ── POST /webhook — delivery statuses + inbound messages ──────────────

    @Test
    void receive_statusUpdate_returns200() throws Exception {
        String body = """
                {
                  "object": "whatsapp_business_account",
                  "entry": [{
                    "id": "1545622543984851",
                    "changes": [{
                      "value": {
                        "statuses": [{"id": "wamid.123", "status": "delivered", "recipient_id": "994501234567"}]
                      },
                      "field": "messages"
                    }]
                  }]
                }
                """;

        mockMvc.perform(post("/api/whatsapp/webhook").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isOk());
    }

    @Test
    void receive_inboundMessage_returns200() throws Exception {
        String body = """
                {
                  "object": "whatsapp_business_account",
                  "entry": [{
                    "id": "1545622543984851",
                    "changes": [{
                      "value": {
                        "messages": [{"id": "wamid.456", "from": "994501234567", "type": "text"}]
                      },
                      "field": "messages"
                    }]
                  }]
                }
                """;

        mockMvc.perform(post("/api/whatsapp/webhook").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isOk());
    }

    @Test
    void receive_malformedPayload_stillReturns200NotAnError() throws Exception {
        // Meta retries (and eventually disables the webhook) on a non-2xx response — an
        // unrecognized shape must never surface as an error here.
        String body = """
                {"unexpected": "shape"}
                """;

        mockMvc.perform(post("/api/whatsapp/webhook").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isOk());
    }

    @Test
    void receive_emptyEntryList_returns200() throws Exception {
        String body = """
                {"object": "whatsapp_business_account", "entry": []}
                """;

        mockMvc.perform(post("/api/whatsapp/webhook").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isOk());
    }

    @Test
    void receive_emptyBody_returns200() throws Exception {
        mockMvc.perform(post("/api/whatsapp/webhook").contentType(APPLICATION_JSON).content("{}"))
                .andExpect(status().isOk());
    }

    // ── X-Hub-Signature-256 verification ───────────────────────────────────

    @Test
    void receive_noAppSecretConfigured_skipsVerification_stillReturns200() throws Exception {
        // Current default setup (app-secret not yet issued by the user) — must keep working
        // exactly as it did before signature verification existed.
        String body = """
                {"object": "whatsapp_business_account", "entry": []}
                """;

        mockMvc.perform(post("/api/whatsapp/webhook").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isOk());
    }

    @Test
    void receive_appSecretConfigured_validSignature_returns200() throws Exception {
        ReflectionTestUtils.setField(controller, "appSecret", APP_SECRET);
        String body = """
                {"object": "whatsapp_business_account", "entry": []}
                """;

        mockMvc.perform(post("/api/whatsapp/webhook")
                        .contentType(APPLICATION_JSON)
                        .header("X-Hub-Signature-256", sign(body, APP_SECRET))
                        .content(body))
                .andExpect(status().isOk());
    }

    @Test
    void receive_appSecretConfigured_tamperedBody_rejectedForbidden() throws Exception {
        ReflectionTestUtils.setField(controller, "appSecret", APP_SECRET);
        String signedBody = """
                {"object": "whatsapp_business_account", "entry": []}
                """;
        String tamperedBody = """
                {"object": "whatsapp_business_account", "entry": [{"id": "injected"}]}
                """;

        mockMvc.perform(post("/api/whatsapp/webhook")
                        .contentType(APPLICATION_JSON)
                        .header("X-Hub-Signature-256", sign(signedBody, APP_SECRET))
                        .content(tamperedBody))
                .andExpect(status().isForbidden());
    }

    @Test
    void receive_appSecretConfigured_wrongSecret_rejectedForbidden() throws Exception {
        ReflectionTestUtils.setField(controller, "appSecret", APP_SECRET);
        String body = """
                {"object": "whatsapp_business_account", "entry": []}
                """;

        mockMvc.perform(post("/api/whatsapp/webhook")
                        .contentType(APPLICATION_JSON)
                        .header("X-Hub-Signature-256", sign(body, "not-the-real-secret"))
                        .content(body))
                .andExpect(status().isForbidden());
    }

    @Test
    void receive_appSecretConfigured_missingSignatureHeader_rejectedForbidden() throws Exception {
        ReflectionTestUtils.setField(controller, "appSecret", APP_SECRET);
        String body = """
                {"object": "whatsapp_business_account", "entry": []}
                """;

        mockMvc.perform(post("/api/whatsapp/webhook").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
    }

    @Test
    void receive_appSecretConfigured_malformedSignatureHeader_rejectedForbidden() throws Exception {
        ReflectionTestUtils.setField(controller, "appSecret", APP_SECRET);
        String body = """
                {"object": "whatsapp_business_account", "entry": []}
                """;

        mockMvc.perform(post("/api/whatsapp/webhook")
                        .contentType(APPLICATION_JSON)
                        .header("X-Hub-Signature-256", "not-even-hex-prefixed")
                        .content(body))
                .andExpect(status().isForbidden());
    }
}
