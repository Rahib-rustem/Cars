package com.cars.ai;

import com.cars.car.Car;
import com.cars.media.CarMedia;
import com.cars.media.MediaType;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class GeminiModerationClient {

    private static final BigDecimal INPUT_PER_M = new BigDecimal("0.30");
    private static final BigDecimal OUTPUT_PER_M = new BigDecimal("2.50");
    private static final int MAX_IMAGES = 6;
    private static final int MAX_IMAGE_BYTES = 1_500_000;
    /** Inline video for Gemini; larger files are skipped and force REVIEW. */
    private static final int MAX_VIDEO_BYTES = 8_000_000;

    private final ObjectMapper objectMapper;
    private final AiSettingsService aiSettingsService;

    @Value("${app.ai.gemini.api-key:}")
    private String apiKey;

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    public PolicyModerationResult moderate(Car car) {
        if (!isConfigured()) {
            return PolicyModerationResult.unavailable("gemini_flash", "Gemini API key yoxdur");
        }
        String model = aiSettingsService.get("gemini_model", "gemini-2.5-flash");
        long start = System.currentTimeMillis();
        try {
            List<CarMedia> media = car.getMedia() == null ? List.of() : car.getMedia();
            boolean videoPresent = media.stream().anyMatch(m -> m.getMediaType() == MediaType.VIDEO
                    && m.getUrl() != null && !m.getUrl().isBlank());
            boolean videoAttached = false;

            List<Map<String, Object>> parts = new ArrayList<>();
            parts.add(Map.of("text", buildPrompt(car, videoPresent)));

            List<String> imageUrls = media.stream()
                    .filter(m -> m.getMediaType() == MediaType.IMAGE)
                    .sorted((a, b) -> Boolean.compare(b.isPrimary(), a.isPrimary()))
                    .map(CarMedia::getUrl)
                    .filter(u -> u != null && !u.isBlank())
                    .limit(MAX_IMAGES)
                    .toList();

            for (String url : imageUrls) {
                byte[] bytes = fetchBytes(url, MAX_IMAGE_BYTES);
                if (bytes == null || bytes.length == 0) {
                    continue;
                }
                Map<String, Object> inline = new HashMap<>();
                inline.put("mime_type", guessImageMime(url));
                inline.put("data", Base64.getEncoder().encodeToString(bytes));
                parts.add(Map.of("inline_data", inline));
            }

            if (videoPresent) {
                String videoUrl = media.stream()
                        .filter(m -> m.getMediaType() == MediaType.VIDEO)
                        .map(CarMedia::getUrl)
                        .filter(u -> u != null && !u.isBlank())
                        .findFirst()
                        .orElse(null);
                byte[] videoBytes = videoUrl == null ? null : fetchBytes(videoUrl, MAX_VIDEO_BYTES);
                if (videoBytes != null && videoBytes.length > 0) {
                    Map<String, Object> inline = new HashMap<>();
                    inline.put("mime_type", guessVideoMime(videoUrl));
                    inline.put("data", Base64.getEncoder().encodeToString(videoBytes));
                    parts.add(Map.of("inline_data", inline));
                    videoAttached = true;
                } else {
                    log.info("Listing {} has video but it could not be attached for Gemini moderation",
                            car.getId());
                }
            }

            Map<String, Object> body = Map.of(
                    "contents", List.of(Map.of("role", "user", "parts", parts)),
                    "generationConfig", Map.of(
                            "temperature", 0.1,
                            "responseMimeType", "application/json"
                    )
            );

            RestClient client = RestClient.builder()
                    .baseUrl("https://generativelanguage.googleapis.com")
                    .build();

            String response = client.post()
                    .uri(uriBuilder -> uriBuilder
                            .path("/v1beta/models/{model}:generateContent")
                            .queryParam("key", apiKey)
                            .build(model))
                    .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            PolicyModerationResult result = parseResponse(
                    response, (int) (System.currentTimeMillis() - start), "gemini_flash");

            // Never auto-approve when a listing video could not be inspected.
            if (videoPresent && !videoAttached
                    && result.available()
                    && result.decision() == ModerationDecision.APPROVE) {
                List<String> codes = new ArrayList<>(
                        result.reasonCodes() == null ? List.of() : result.reasonCodes());
                codes.add("VIDEO_UNVERIFIED");
                return new PolicyModerationResult(
                        ModerationDecision.REVIEW,
                        result.confidence() == null
                                ? new BigDecimal("0.40")
                                : result.confidence().min(new BigDecimal("0.50")),
                        result.provider(),
                        "Video AI yoxlamasına əlavə edilmədi — REVIEW.",
                        codes,
                        result.rawJson(),
                        result.tokensIn(),
                        result.tokensOut(),
                        result.costUsd(),
                        result.latencyMs(),
                        true
                );
            }
            return result;
        } catch (Exception e) {
            log.warn("Gemini moderation failed: {}", e.getMessage());
            return PolicyModerationResult.unavailable("gemini_flash", "Gemini xətası: " + e.getMessage());
        }
    }

    private byte[] fetchBytes(String url, int maxBytes) {
        try {
            try (InputStream in = URI.create(url).toURL().openStream()) {
                byte[] data = in.readNBytes(maxBytes + 1);
                if (data.length > maxBytes) {
                    return null;
                }
                return data;
            }
        } catch (Exception e) {
            log.debug("Skip media for moderation {}: {}", url, e.getMessage());
            return null;
        }
    }

    private static String guessImageMime(String url) {
        String lower = url.toLowerCase();
        if (lower.contains(".png")) return "image/png";
        if (lower.contains(".webp")) return "image/webp";
        return "image/jpeg";
    }

    private static String guessVideoMime(String url) {
        String lower = url.toLowerCase();
        if (lower.contains(".webm")) return "video/webm";
        if (lower.contains(".mov")) return "video/quicktime";
        return "video/mp4";
    }

    PolicyModerationResult parseResponse(String response, int latencyMs, String provider) throws Exception {
        JsonNode root = objectMapper.readTree(response);
        String text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
        if (text.isBlank()) {
            return PolicyModerationResult.unavailable(provider, "Boş Gemini cavabı");
        }

        JsonNode decisionNode;
        try {
            decisionNode = objectMapper.readTree(text);
        } catch (Exception e) {
            int start = text.indexOf('{');
            int end = text.lastIndexOf('}');
            if (start >= 0 && end > start) {
                decisionNode = objectMapper.readTree(text.substring(start, end + 1));
            } else {
                throw e;
            }
        }

        String decisionStr = decisionNode.path("decision").asText("REVIEW").toUpperCase();
        ModerationDecision decision;
        try {
            decision = ModerationDecision.valueOf(decisionStr);
        } catch (Exception e) {
            decision = ModerationDecision.REVIEW;
        }

        BigDecimal confidence = null;
        if (decisionNode.has("confidence")) {
            confidence = BigDecimal.valueOf(decisionNode.path("confidence").asDouble(0)).setScale(3, RoundingMode.HALF_UP);
        }

        List<String> codes = new ArrayList<>();
        JsonNode reasons = decisionNode.path("reasons");
        if (reasons.isArray()) {
            for (JsonNode r : reasons) {
                if (r.isTextual()) {
                    codes.add(r.asText());
                } else if (r.has("code")) {
                    codes.add(r.path("code").asText());
                }
            }
        }

        String messageAz = decisionNode.path("messageAz").asText(null);
        if (messageAz == null || messageAz.isBlank()) {
            messageAz = decisionNode.path("message").asText(
                    decision == ModerationDecision.REJECT ? "Elan qaydalara uyğun deyil." : null);
        }

        int tokensIn = root.path("usageMetadata").path("promptTokenCount").asInt(0);
        int tokensOut = root.path("usageMetadata").path("candidatesTokenCount").asInt(0);
        BigDecimal cost = estimateCost(tokensIn, tokensOut);

        return new PolicyModerationResult(
                decision,
                confidence,
                provider,
                messageAz,
                codes,
                text,
                tokensIn,
                tokensOut,
                cost,
                latencyMs,
                true
        );
    }

    private static BigDecimal estimateCost(int tokensIn, int tokensOut) {
        BigDecimal in = BigDecimal.valueOf(tokensIn).multiply(INPUT_PER_M)
                .divide(BigDecimal.valueOf(1_000_000), 6, RoundingMode.HALF_UP);
        BigDecimal out = BigDecimal.valueOf(tokensOut).multiply(OUTPUT_PER_M)
                .divide(BigDecimal.valueOf(1_000_000), 6, RoundingMode.HALF_UP);
        return in.add(out);
    }

    private static String buildPrompt(Car car, boolean videoPresent) {
        return """
                You are a car marketplace listing moderator for Azerbaijan (avtoline.az), following Avtoline marketplace rules.
                Decide if this listing may be published. Respond ONLY with JSON:
                {
                  "decision": "APPROVE" | "REJECT" | "REVIEW",
                  "confidence": 0.0-1.0,
                  "messageAz": "user-facing Azerbaijani reason if REJECT/REVIEW — never mention AI, Gemini, OpenAI, or automation",
                  "reasons": [{"code":"CODE","messageAz":"..."}]
                }

                CRITICAL — brand / media consistency (Hard REJECT with code BRAND_MISMATCH):
                - Declared make/model MUST match the vehicle visible in EVERY photo and in the video (if present).
                - Example: listing says Lada but photos or video show Kia (or any other make) → REJECT BRAND_MISMATCH.
                - If photos show one make and the video shows a different make → REJECT BRAND_MISMATCH.
                - If you cannot identify the make in media but it clearly conflicts with the declared make → REJECT BRAND_MISMATCH.
                - messageAz for brand issues: "Şəkil və ya video elanda göstərilən marka/modellə uyğun gəlmir."

                Hard REJECT (use reason code POLICY_VIOLATION or more specific; for NSFW/porn/hate/scam set messageAz exactly:
                "Tələblərə uyğun olmayan kontent paylaşımı"):
                - Pornographic / sexual / NSFW images, videos, or text (including partial nudity used sexually)
                - Hate, insults, threats, discrimination in description or media
                - Scam, phishing, stolen vehicle signals, fake documents
                - Screenshots of other sites, watermarked/logoed photos, phone numbers written on photos
                - Synthetic / fake car photos (not real vehicle photos)
                - Photos that do not show the actual car for sale (stock-only, unrelated objects)
                - Contact info in description (phone, WhatsApp, Instagram, other site URLs)
                - Price that is clearly not the full sale price (deposit-only / "ilkin ödəniş")
                - Duplicate spam / unrelated non-vehicle ads

                REVIEW if uncertain (blurry media, borderline watermark, incomplete exterior angles,
                or declared make is plausible but you are not confident).
                APPROVE only when ALL attached media clearly matches the declared make/model and policy is OK.
                Never write the words AI, Gemini, OpenAI, or "avtomatik" in messageAz.

                Listing media: images attached below; videoPresent=%s
                Listing:
                make=%s model=%s year=%s price=%s mileage=%s fuel=%s transmission=%s
                color=%s body=%s location=%s vin=%s
                description=%s
                """.formatted(
                videoPresent,
                car.getMake(), car.getModel(), car.getYear(), car.getPrice(), car.getMileage(),
                car.getFuelType(), car.getTransmission(), car.getColor(), car.getBodyType(),
                car.getLocation(), car.getVin(),
                car.getDescription() == null ? "" : car.getDescription().replaceAll("<[^>]+>", " ")
        );
    }
}
