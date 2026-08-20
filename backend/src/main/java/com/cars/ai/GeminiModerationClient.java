package com.cars.ai;

import com.cars.car.Car;
import com.cars.media.CarMedia;
import com.cars.media.ListingMediaLimits;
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
    /** One all-photo contact sheet plus two detailed photos keeps cost bounded. */
    private static final int MAX_DETAIL_IMAGES = 2;
    private static final int MIN_ATTACHED_IMAGES = 3;
    /** Source upload limit; every selected image is resized before it reaches Gemini. */
    private static final int MAX_SOURCE_IMAGE_BYTES = (int) ListingMediaLimits.MAX_IMAGE_BYTES;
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
        // "-latest" alias, not a dated snapshot — Google retires dated model IDs for new
        // projects (confirmed live: gemini-2.5-flash now 404s "no longer available to new
        // users"). Any environment whose ai_settings table has no gemini_model row falls
        // through to this default, so it needs to keep working on its own.
        String model = aiSettingsService.get("gemini_model", "gemini-flash-latest");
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
                    .sorted((a, b) -> {
                        int primary = Boolean.compare(b.isPrimary(), a.isPrimary());
                        int aOrder = a.getDisplayOrder() == null ? 0 : a.getDisplayOrder();
                        int bOrder = b.getDisplayOrder() == null ? 0 : b.getDisplayOrder();
                        return primary != 0 ? primary : Integer.compare(aOrder, bOrder);
                    })
                    .map(CarMedia::getUrl)
                    .filter(u -> u != null && !u.isBlank())
                    .toList();

            List<GeminiMediaPreprocessor.PreparedImage> preparedImages = new ArrayList<>();
            for (String url : imageUrls) {
                byte[] source = fetchBytes(url, MAX_SOURCE_IMAGE_BYTES);
                GeminiMediaPreprocessor.PreparedImage prepared = source == null
                        ? null
                        : GeminiMediaPreprocessor.prepareImage(source);
                if (prepared == null) {
                    continue;
                }
                preparedImages.add(prepared);
            }

            // Every uploaded photo must be inspectable before a trusted seller can be
            // auto-approved. A single failed download/decoding therefore forces REVIEW.
            GeminiMediaPreprocessor.PreparedImage contactSheet =
                    GeminiMediaPreprocessor.prepareContactSheet(preparedImages);
            if (preparedImages.size() != imageUrls.size() || contactSheet == null) {
                log.warn("Gemini moderation skipped for listing {}: prepared {}/{} images",
                        car.getId(), preparedImages.size(), imageUrls.size());
                return PolicyModerationResult.unavailable(
                        "gemini_flash",
                        "MEDIA_PREPROCESSING_FAILED: prepared=" + preparedImages.size()
                                + "/" + imageUrls.size()
                );
            }

            int attachedImages = 0;
            // The numbered sheet contains all 3-25 photos, including any unrelated image
            // hidden late in the gallery.
            parts.add(inlineImagePart(contactSheet));
            attachedImages++;
            // Add the primary/front photos in more detail for make/model identification.
            for (GeminiMediaPreprocessor.PreparedImage prepared : preparedImages.stream()
                    .limit(MAX_DETAIL_IMAGES).toList()) {
                parts.add(inlineImagePart(prepared));
                attachedImages++;
            }

            // Never ask the model to infer MIN_IMAGES from an attachment failure. The listing
            // already passed the database rule; a media preparation outage belongs in manual
            // review, not in an automatic seller rejection.
            if (attachedImages < MIN_ATTACHED_IMAGES) {
                log.warn("Gemini moderation skipped for listing {}: attached {}/{} required images",
                        car.getId(), attachedImages, MIN_ATTACHED_IMAGES);
                return PolicyModerationResult.unavailable(
                        "gemini_flash",
                        "MEDIA_PREPROCESSING_FAILED: attached=" + attachedImages
                );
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

    private static Map<String, Object> inlineImagePart(
            GeminiMediaPreprocessor.PreparedImage prepared) {
        Map<String, Object> inline = new HashMap<>();
        inline.put("mime_type", prepared.mimeType());
        inline.put("data", Base64.getEncoder().encodeToString(prepared.bytes()));
        return Map.of("inline_data", inline);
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
                You are a car marketplace listing moderator for Azerbaijan (avtoline.az).
                You MUST enforce Avtoline public posting rules. Violations must not be APPROVED.
                Respond ONLY with JSON:
                {
                  "decision": "APPROVE" | "REJECT" | "REVIEW",
                  "confidence": 0.0-1.0,
                  "messageAz": "user-facing Azerbaijani reason if REJECT/REVIEW — never mention AI, Gemini, OpenAI, automation, or any other marketplace brand name",
                  "reasons": [{"code":"CODE","messageAz":"..."}]
                }

                %s

                CRITICAL — brand / media consistency (Hard REJECT with code BRAND_MISMATCH):
                - Declared make/model MUST match the vehicle visible in EVERY photo and in the video (if present).
                - Example: listing says Lada but photos or video show Kia → REJECT BRAND_MISMATCH.
                - messageAz for brand issues: "Şəkil və ya video elanda göstərilən marka/modellə uyğun gəlmir."

                For NSFW/porn/hate/scam set messageAz exactly: "Tələblərə uyğun olmayan kontent paylaşımı"

                Hard REJECT screenshots, framed/decorative photos, unrelated non-car media, and videos
                that are not of the listed car (codes: SCREENSHOT, WATERMARK, UNRELATED, FAKE_PHOTOS).
                messageAz for those: "Şəkillərdə digər saytların loqosu və ya su nişanı olmamalıdır. Orijinal şəkillər yükləyin."
                Never name other marketplace brands in messageAz — only say "digər sayt".

                Severely blurry photos/video where the car cannot be identified → REJECT (not APPROVE).
                REVIEW only if media is mildly unclear but still likely the declared car.
                Incomplete required angles with fewer than 3 usable car photos → REJECT MIN_IMAGES (not APPROVE).
                APPROVE only when media clearly shows a real car matching declared make/model AND
                all posting rules above are satisfied.
                Never write the words AI, Gemini, OpenAI, or "avtomatik" in messageAz.

                Listing media: the FIRST attached image is a numbered contact sheet containing
                EVERY uploaded photo. You MUST inspect every numbered tile; one unrelated,
                mismatching, screenshot, or prohibited tile is enough to REJECT. The following
                attachments are detailed views of the first/primary photos. videoPresent=%s
                Listing:
                make=%s model=%s year=%s price=%s mileage=%s fuel=%s transmission=%s
                color=%s body=%s location=%s vin=%s
                description=%s
                """.formatted(
                PostingRulesPolicy.CHECKLIST,
                videoPresent,
                car.getMake(), car.getModel(), car.getYear(), car.getPrice(), car.getMileage(),
                car.getFuelType(), car.getTransmission(), car.getColor(), car.getBodyType(),
                car.getLocation(), car.getVin(),
                car.getDescription() == null ? "" : car.getDescription().replaceAll("<[^>]+>", " ")
        );
    }
}
