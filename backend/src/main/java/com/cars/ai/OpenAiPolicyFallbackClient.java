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
import java.util.List;
import java.util.Map;

/** Primary GPT multimodal moderator. The legacy class name is kept to avoid migration churn. */
@Slf4j
@Component
@RequiredArgsConstructor
public class OpenAiPolicyFallbackClient {

    private static final BigDecimal INPUT_PER_M = new BigDecimal("0.15");
    private static final BigDecimal OUTPUT_PER_M = new BigDecimal("0.60");
    private static final BigDecimal VERIFIER_INPUT_PER_M = new BigDecimal("2.50");
    private static final BigDecimal VERIFIER_OUTPUT_PER_M = new BigDecimal("10.00");
    private static final int MAX_SOURCE_IMAGE_BYTES = (int) ListingMediaLimits.MAX_IMAGE_BYTES;
    /** Mirrors GeminiModerationClient's MAX_DETAIL_IMAGES: the contact sheet already shows
     * every photo, these are just the primary/front photo(s) in more detail. */
    private static final int MAX_PRIMARY_DETAIL_IMAGES = 2;
    /** Badge/model text concentrates in the front-biased first photos (see the sort above) —
     * sending all 25 photos at "high" detail here would multiply the cost of exactly the step
     * meant to make brand-mismatch decisions cheaper to get right, not more expensive. */
    private static final int MAX_VERIFIER_IMAGES = 6;

    private final ObjectMapper objectMapper;
    private final ModerationVideoFrameExtractor videoFrameExtractor;
    private final AiSettingsService aiSettingsService;

    @Value("${app.ai.openai.api-key:}")
    private String apiKey;

    @Value("${app.ai.openai.brand-verifier-model:gpt-4o}")
    private String brandVerifierModel;

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    public PolicyModerationResult moderate(Car car) {
        if (!isConfigured()) {
            return PolicyModerationResult.unavailable("gpt_vision", "OpenAI API key yoxdur");
        }
        long start = System.currentTimeMillis();
        try {
            List<CarMedia> media = car.getMedia() == null ? List.of() : car.getMedia();
            List<CarMedia> imageMedia = media.stream()
                    .filter(item -> item.getMediaType() == MediaType.IMAGE)
                    .sorted((a, b) -> {
                        int primary = Boolean.compare(b.isPrimary(), a.isPrimary());
                        int aOrder = a.getDisplayOrder() == null ? 0 : a.getDisplayOrder();
                        int bOrder = b.getDisplayOrder() == null ? 0 : b.getDisplayOrder();
                        return primary != 0 ? primary : Integer.compare(aOrder, bOrder);
                    })
                    .filter(item -> item.getUrl() != null && !item.getUrl().isBlank()).toList();
            List<String> imageUrls = imageMedia.stream().map(CarMedia::getUrl).toList();
            List<Integer> systemWatermarkedPhotos = new ArrayList<>();
            for (int i = 0; i < imageMedia.size(); i++) {
                if (imageMedia.get(i).isSystemWatermarked()) {
                    systemWatermarkedPhotos.add(i + 1);
                }
            }

            List<GeminiMediaPreprocessor.PreparedImage> images = new ArrayList<>();
            for (String url : imageUrls) {
                byte[] source = fetchBytes(url, MAX_SOURCE_IMAGE_BYTES);
                var prepared = source == null ? null : GeminiMediaPreprocessor.prepareImage(source);
                if (prepared == null) {
                    return unavailableMedia("photo " + (images.size() + 1) + " could not be inspected");
                }
                images.add(prepared);
            }
            if (images.size() != imageUrls.size() || images.size() < 3) {
                return unavailableMedia("not every photo could be prepared");
            }

            List<String> videoUrls = media.stream()
                    .filter(item -> item.getMediaType() == MediaType.VIDEO)
                    .map(CarMedia::getUrl).filter(url -> url != null && !url.isBlank()).toList();
            List<GeminiMediaPreprocessor.PreparedImage> videoSheets = new ArrayList<>();
            for (String videoUrl : videoUrls) {
                var videoSheet = videoFrameExtractor.extractContactSheet(videoUrl);
                if (videoSheet == null) {
                    return unavailableMedia("video frames could not be inspected");
                }
                videoSheets.add(videoSheet);
            }

            // One numbered contact sheet (every photo, low detail) instead of up to 25
            // separate attachments — same approach GeminiModerationClient already uses.
            // Broad screening (unrelated/NSFW/screenshot/obvious mismatch) doesn't need
            // full-resolution photos; verifyBrandMismatch below is the dedicated, high-detail
            // second look for the one case that does.
            GeminiMediaPreprocessor.PreparedImage contactSheet =
                    GeminiMediaPreprocessor.prepareContactSheet(images);
            if (contactSheet == null) {
                return unavailableMedia("contact sheet could not be built");
            }

            boolean watermarkCheckEnabled = aiSettingsService.getBoolean("moderation_watermark_check_enabled", true);
            List<Map<String, Object>> content = new ArrayList<>();
            content.add(Map.of("type", "text", "text", buildPrompt(
                    car, images.size(), videoSheets.size(), systemWatermarkedPhotos, watermarkCheckEnabled)));
            content.add(imagePart(contactSheet, "low"));
            for (var image : images.stream().limit(MAX_PRIMARY_DETAIL_IMAGES).toList()) {
                content.add(imagePart(image, "low"));
            }
            for (var videoSheet : videoSheets) {
                content.add(imagePart(videoSheet, "high"));
            }

            Map<String, Object> body = Map.of(
                    "model", "gpt-4o-mini",
                    "temperature", 0.1,
                    "max_tokens", 350,
                    "response_format", Map.of("type", "json_object"),
                    "messages", List.of(
                            Map.of("role", "system", "content", "Car listing policy moderator. JSON only."),
                            Map.of("role", "user", "content", content)
                    )
            );

            String response = callChatCompletions(body);
            PolicyModerationResult primary = parseResponse(
                    response, (int) (System.currentTimeMillis() - start));
            if (!isBrandMismatchOnly(primary)) {
                return primary;
            }
            return verifyBrandMismatch(car, images, primary, start);
        } catch (Exception e) {
            log.warn("GPT vision moderation failed for listing {}: {}", car.getId(), e.getMessage());
            return PolicyModerationResult.unavailable("gpt_vision", e.getMessage());
        }
    }

    private String callChatCompletions(Map<String, Object> body) {
        return RestClient.builder()
                .baseUrl("https://api.openai.com")
                .defaultHeader("Authorization", "Bearer " + apiKey)
                .build()
                .post().uri("/v1/chat/completions")
                .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                .body(body).retrieve().body(String.class);
    }

    private static boolean isBrandMismatchOnly(PolicyModerationResult result) {
        if (!result.available() || result.decision() != ModerationDecision.REJECT
                || result.reasonCodes() == null || result.reasonCodes().isEmpty()) {
            return false;
        }
        return result.reasonCodes().stream().allMatch(code ->
                code != null && code.equalsIgnoreCase("BRAND_MISMATCH"));
    }

    private PolicyModerationResult verifyBrandMismatch(
            Car car,
            List<GeminiMediaPreprocessor.PreparedImage> images,
            PolicyModerationResult primary,
            long pipelineStart) throws Exception {
        // images is already sorted primary-photo-first (see moderate() above) — the front/
        // rear/side shots most likely to carry a readable badge come first, so capping here
        // keeps this step's cost bounded without weakening the evidence it can find.
        List<GeminiMediaPreprocessor.PreparedImage> evidenceImages =
                images.stream().limit(MAX_VERIFIER_IMAGES).toList();
        List<Map<String, Object>> content = new ArrayList<>();
        content.add(Map.of("type", "text", "text",
                buildBrandVerifierPrompt(car, evidenceImages.size())));
        for (int i = 0; i < evidenceImages.size(); i++) {
            content.add(Map.of("type", "text", "text", "Photo #" + (i + 1)));
            content.add(imagePart(evidenceImages.get(i), "high"));
        }
        Map<String, Object> body = Map.of(
                "model", brandVerifierModel,
                "temperature", 0,
                "max_tokens", 700,
                "response_format", Map.of("type", "json_object"),
                "messages", List.of(
                        Map.of("role", "system", "content",
                                "Vehicle identity verifier. Inspect evidence conservatively. JSON only."),
                        Map.of("role", "user", "content", content)
                )
        );

        String response = callChatCompletions(body);
        BrandVerification verification = parseBrandVerification(response);
        int tokensIn = value(primary.tokensIn()) + verification.tokensIn();
        int tokensOut = value(primary.tokensOut()) + verification.tokensOut();
        BigDecimal totalCost = nonNull(primary.costUsd()).add(verification.costUsd());
        String rawJson = objectMapper.writeValueAsString(Map.of(
                "primary", parseJsonOrText(primary.rawJson()),
                "brandVerification", parseJsonOrText(verification.rawJson()),
                "brandVerifierModel", brandVerifierModel
        ));
        int latency = (int) (System.currentTimeMillis() - pipelineStart);

        if (verification.decision().equals("MATCH") && verification.confidenceAtLeast("0.80")) {
            return new PolicyModerationResult(ModerationDecision.APPROVE, verification.confidence(),
                    "gpt_vision_brand_verified", null, List.of("BRAND_MATCH_VERIFIED"), rawJson,
                    tokensIn, tokensOut, totalCost, latency, true);
        }
        if (verification.decision().equals("MISMATCH")
                && verification.confidenceAtLeast("0.90") && verification.hasConcreteEvidence()) {
            return new PolicyModerationResult(ModerationDecision.REJECT, verification.confidence(),
                    "gpt_vision_brand_verified",
                    "Şəkil və ya video elanda göstərilən marka/modellə uyğun gəlmir.",
                    List.of("BRAND_MISMATCH", "VISUAL_EVIDENCE_VERIFIED"), rawJson,
                    tokensIn, tokensOut, totalCost, latency, true);
        }
        return new PolicyModerationResult(ModerationDecision.REVIEW, verification.confidence(),
                "gpt_vision_brand_verified", verification.messageAz(),
                List.of("BRAND_IDENTITY_UNCERTAIN"), rawJson,
                tokensIn, tokensOut, totalCost, latency, true);
    }

    private BrandVerification parseBrandVerification(String response) throws Exception {
        JsonNode root = objectMapper.readTree(response);
        String text = root.path("choices").path(0).path("message").path("content").asText("");
        if (text.isBlank()) {
            return BrandVerification.uncertain("Boş verifier cavabı");
        }
        JsonNode result = objectMapper.readTree(text);
        String decision = result.path("decision").asText("UNCERTAIN").toUpperCase();
        if (!List.of("MATCH", "MISMATCH", "UNCERTAIN").contains(decision)) {
            decision = "UNCERTAIN";
        }
        BigDecimal confidence = result.has("confidence")
                ? BigDecimal.valueOf(result.path("confidence").asDouble()).setScale(3, RoundingMode.HALF_UP)
                : null;
        boolean concreteEvidence = false;
        for (JsonNode evidence : result.path("contradictionEvidence")) {
            concreteEvidence |= evidence.path("photo").asInt(0) > 0
                    && !evidence.path("visibleEvidence").asText("").isBlank()
                    && !evidence.path("observedMakeOrModel").asText("").isBlank();
        }
        int tokensIn = root.path("usage").path("prompt_tokens").asInt(0);
        int tokensOut = root.path("usage").path("completion_tokens").asInt(0);
        BigDecimal cost = calculateCost(tokensIn, tokensOut,
                VERIFIER_INPUT_PER_M, VERIFIER_OUTPUT_PER_M);
        return new BrandVerification(decision, confidence, concreteEvidence,
                result.path("messageAz").asText(null), text, tokensIn, tokensOut, cost);
    }

    private Object parseJsonOrText(String value) {
        if (value == null) return "";
        try {
            return objectMapper.readTree(value);
        } catch (Exception ignored) {
            return value;
        }
    }

    private static int value(Integer value) {
        return value == null ? 0 : value;
    }

    private static BigDecimal nonNull(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private record BrandVerification(
            String decision,
            BigDecimal confidence,
            boolean hasConcreteEvidence,
            String messageAz,
            String rawJson,
            int tokensIn,
            int tokensOut,
            BigDecimal costUsd) {
        private boolean confidenceAtLeast(String threshold) {
            return confidence != null && confidence.compareTo(new BigDecimal(threshold)) >= 0;
        }

        private static BrandVerification uncertain(String detail) {
            return new BrandVerification("UNCERTAIN", null, false, detail, detail,
                    0, 0, BigDecimal.ZERO);
        }
    }

    private PolicyModerationResult unavailableMedia(String detail) {
        log.warn("GPT vision moderation unavailable: {}", detail);
        return PolicyModerationResult.unavailable("gpt_vision", "MEDIA_PREPROCESSING_FAILED: " + detail);
    }

    private byte[] fetchBytes(String url, int maxBytes) {
        try (InputStream input = URI.create(url).toURL().openStream()) {
            byte[] data = input.readNBytes(maxBytes + 1);
            return data.length <= maxBytes ? data : null;
        } catch (Exception e) {
            log.debug("Media download failed for moderation {}: {}", url, e.getMessage());
            return null;
        }
    }

    private static Map<String, Object> imagePart(
            GeminiMediaPreprocessor.PreparedImage image, String detail) {
        String dataUrl = "data:" + image.mimeType() + ";base64,"
                + Base64.getEncoder().encodeToString(image.bytes());
        return Map.of("type", "image_url", "image_url", Map.of("url", dataUrl, "detail", detail));
    }

    PolicyModerationResult parseResponse(String response, int latencyMs) throws Exception {
        JsonNode root = objectMapper.readTree(response);
        String text = root.path("choices").path(0).path("message").path("content").asText("");
        if (text.isBlank()) return PolicyModerationResult.unavailable("gpt_vision", "Boş GPT cavabı");
        JsonNode result = objectMapper.readTree(text);
        ModerationDecision decision;
        try {
            decision = ModerationDecision.valueOf(result.path("decision").asText("REVIEW").toUpperCase());
        } catch (Exception ignored) {
            decision = ModerationDecision.REVIEW;
        }
        BigDecimal confidence = result.has("confidence")
                ? BigDecimal.valueOf(result.path("confidence").asDouble()).setScale(3, RoundingMode.HALF_UP)
                : null;
        List<String> codes = new ArrayList<>();
        for (JsonNode reason : result.path("reasons")) {
            if (reason.isTextual()) codes.add(reason.asText());
            else if (reason.has("code")) codes.add(reason.path("code").asText());
        }
        int tokensIn = root.path("usage").path("prompt_tokens").asInt(0);
        int tokensOut = root.path("usage").path("completion_tokens").asInt(0);
        BigDecimal cost = calculateCost(tokensIn, tokensOut, INPUT_PER_M, OUTPUT_PER_M);
        return new PolicyModerationResult(decision, confidence, "gpt_vision",
                result.path("messageAz").asText(null), codes, text, tokensIn, tokensOut,
                cost, latencyMs, true);
    }

    private static BigDecimal calculateCost(
            int tokensIn, int tokensOut, BigDecimal inputPerM, BigDecimal outputPerM) {
        return BigDecimal.valueOf(tokensIn).multiply(inputPerM)
                .add(BigDecimal.valueOf(tokensOut).multiply(outputPerM))
                .divide(BigDecimal.valueOf(1_000_000), 6, RoundingMode.HALF_UP);
    }

    private static String buildBrandVerifierPrompt(Car car, int photoCount) {
        return """
                This is a SECOND-PASS identity check because a cheaper model alleged a brand/model
                mismatch. Independently inspect these %d photos (the listing's front/primary
                shots, most likely to carry a readable badge) at high detail — content safety
                and every other photo were already cleared in the prior pass; this check is
                identity-only.

                Declared vehicle: make=%s, model=%s, year=%s.

                Normalize model-family aliases before deciding. Examples: C200, C 200, C-Class and
                W206 can all describe a Mercedes-Benz C-Class family; 320, 320d, 3 Series and G20
                can all describe a BMW 3 Series family. Trim, engine, facelift and model year are not
                visually provable unless a clear badge/text supplies direct evidence.
                Judge only the primary advertised vehicle. Ignore background cars and reflections.

                Return ONLY JSON:
                {"decision":"MATCH|MISMATCH|UNCERTAIN","confidence":0.0,"messageAz":"...",
                 "photos":[{"photo":1,"observedMake":"","observedModelFamily":"",
                 "visibleEvidence":"","compatible":true}],
                 "contradictionEvidence":[{"photo":1,"visibleEvidence":"exact readable badge/text or
                 uniquely identifying body feature","observedMakeOrModel":"","declaredMakeOrModel":""}]}

                MISMATCH is allowed only if at least one photo contains concrete, positive visual
                evidence proving a different make/model. An unreadable/missing badge, uncertainty,
                or generic body resemblance is never contradiction evidence. Use MATCH when the
                primary vehicles are compatible with the declared family. Use UNCERTAIN if identity
                cannot be established reliably. Never invent badge text or visual evidence.
                """.formatted(photoCount, car.getMake(), car.getModel(), car.getYear());
    }

    private static String buildPrompt(
            Car car, int photoCount, int videoCount, List<Integer> systemWatermarkedPhotos,
            boolean watermarkCheckEnabled) {
        // Temporarily disabled via ai_settings.moderation_watermark_check_enabled=false for QA
        // batches whose real photos legitimately carry a source-marketplace watermark — re-enable
        // before any real seller submission flow relies on this again.
        String watermarkBlock = watermarkCheckEnabled ? """
                A single unrelated, screenshot, watermark, decorative/frame, NSFW, fake, or different
                vehicle image/frame is enough to REJECT. Declared make/model must match the vehicle
                in every photo and video frame; otherwise REJECT with BRAND_MISMATCH.
                Photos already watermarked by this backend are numbered: %s.
                ONLY those numbered photos may contain the translucent "Avtoline.az" watermark.
                Any watermark, logo, or site mark on every other/new original photo — including
                "Avtoline.az" copied from an older listing — must be REJECTED with WATERMARK.
                A permitted system watermark is never a brand mismatch.
                This check is mandatory regardless of how clean/realistic a photo otherwise looks:
                actively scan every tile, including corners, center, and repeated occurrences, for
                any text/brand/site name burned into the pixels (semi-transparent or solid) — a
                marketplace or website name overlaid diagonally, centered, or repeated across the
                photo is a WATERMARK violation even when the vehicle itself is real and correctly
                identified.
                """.formatted(systemWatermarkedPhotos.isEmpty() ? "none" : systemWatermarkedPhotos)
                : """
                A single unrelated, screenshot, decorative/frame, NSFW, fake, or different vehicle
                image/frame is enough to REJECT. Declared make/model must match the vehicle in
                every photo and video frame; otherwise REJECT with BRAND_MISMATCH. Do not flag
                ordinary marketplace/site watermarks — that check is temporarily disabled.
                """;
        return """
                You moderate vehicle listings for Azerbaijan. Enforce every rule below.
                Return ONLY JSON: {"decision":"APPROVE|REJECT|REVIEW","confidence":0.0,
                "messageAz":"Azerbaijani user-facing reason","reasons":[{"code":"CODE"}]}

                %s

                The first image is a numbered contact sheet of EVERY one of the %d listing
                photos; inspect every numbered tile. The following image(s) are the primary/
                front photo(s) in more detail. After those, there are %d numbered video-frame
                sheets, each sampled across the video.
                %s
                Judge the PRIMARY vehicle being advertised in each image. Incidental vehicles,
                posters, reflections, or showroom background objects do not create BRAND_MISMATCH.
                Model suffixes/trims are compatible when they belong to the declared model family
                (for example BMW 3 Series, 320, and 320d). Exact trim, engine, or model year often
                cannot be proven visually. Never infer BRAND_MISMATCH merely because a suffix is
                unreadable or absent. Use BRAND_MISMATCH only when a clearly readable emblem/badge
                or unmistakable body design positively proves a different make/model. If genuinely
                uncertain, return REVIEW rather than REJECT.
                Reject severely blurry/unidentifiable media. REVIEW only for genuine ambiguity.
                APPROVE only when all media is a real consistent vehicle and all rules pass.
                confidence means certainty in your chosen decision. Never return REJECT with low or
                zero confidence; use REVIEW for uncertainty and explain the uncertainty precisely.
                Never mention AI, GPT, OpenAI, automation, or another marketplace in messageAz.
                For unrelated/watermarked media use: "Şəkil və ya video elan məlumatlarına uyğun deyil. Orijinal media yükləyin."
                For brand mismatch use: "Şəkil və ya video elanda göstərilən marka/modellə uyğun gəlmir."

                Listing: make=%s model=%s year=%s price=%s mileage=%s fuel=%s transmission=%s
                color=%s body=%s location=%s vin=%s description=%s
                """.formatted(PostingRulesPolicy.CHECKLIST, photoCount, videoCount,
                watermarkBlock,
                car.getMake(), car.getModel(), car.getYear(), car.getPrice(), car.getMileage(),
                car.getFuelType(), car.getTransmission(), car.getColor(), car.getBodyType(),
                car.getLocation(), car.getVin(),
                car.getDescription() == null ? "" : car.getDescription().replaceAll("<[^>]+>", " "));
    }
}
