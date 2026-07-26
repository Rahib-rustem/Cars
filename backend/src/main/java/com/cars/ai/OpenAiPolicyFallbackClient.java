package com.cars.ai;

import com.cars.car.Car;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class OpenAiPolicyFallbackClient {

    private static final BigDecimal INPUT_PER_M = new BigDecimal("0.15");
    private static final BigDecimal OUTPUT_PER_M = new BigDecimal("0.60");

    private final ObjectMapper objectMapper;

    @Value("${app.ai.openai.api-key:}")
    private String apiKey;

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    public PolicyModerationResult moderate(Car car) {
        if (!isConfigured()) {
            return PolicyModerationResult.unavailable("fallback_gpt", "OpenAI API key yoxdur");
        }
        long start = System.currentTimeMillis();
        try {
            String prompt = """
                    You are a car marketplace listing moderator for Azerbaijan (avtoline.az).
                    Enforce Avtoline posting rules. Respond ONLY with JSON:
                    {"decision":"APPROVE"|"REJECT"|"REVIEW","confidence":0.0,"messageAz":"...","reasons":[{"code":"X"}]}

                    %s

                    You cannot see photos or video — NEVER return APPROVE. Prefer REVIEW when media cannot be verified.
                    Hard REJECT for contact-in-description, deposit-only price language, NSFW text, scam language.
                    Never mention AI/OpenAI/automation or other marketplace brand names in messageAz.

                    Listing: %s %s %s, price=%s, mileage=%s, location=%s
                    description=%s
                    """.formatted(
                    PostingRulesPolicy.CHECKLIST,
                    car.getMake(), car.getModel(), car.getYear(), car.getPrice(),
                    car.getMileage(), car.getLocation(),
                    car.getDescription() == null ? "" : car.getDescription().replaceAll("<[^>]+>", " ")
            );

            Map<String, Object> body = Map.of(
                    "model", "gpt-4o-mini",
                    "temperature", 0.1,
                    "response_format", Map.of("type", "json_object"),
                    "messages", List.of(
                            Map.of("role", "system", "content", "Listing policy moderator. JSON only."),
                            Map.of("role", "user", "content", prompt)
                    )
            );

            RestClient client = RestClient.builder()
                    .baseUrl("https://api.openai.com")
                    .defaultHeader("Authorization", "Bearer " + apiKey)
                    .build();

            String response = client.post()
                    .uri("/v1/chat/completions")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            JsonNode root = objectMapper.readTree(response);
            String text = root.path("choices").path(0).path("message").path("content").asText("");
            JsonNode decisionNode = objectMapper.readTree(text);

            String decisionStr = decisionNode.path("decision").asText("REVIEW").toUpperCase();
            ModerationDecision decision;
            try {
                decision = ModerationDecision.valueOf(decisionStr);
            } catch (Exception e) {
                decision = ModerationDecision.REVIEW;
            }

            BigDecimal confidence = decisionNode.has("confidence")
                    ? BigDecimal.valueOf(decisionNode.path("confidence").asDouble(0)).setScale(3, RoundingMode.HALF_UP)
                    : null;

            List<String> codes = new ArrayList<>();
            JsonNode reasons = decisionNode.path("reasons");
            if (reasons.isArray()) {
                for (JsonNode r : reasons) {
                    if (r.isTextual()) codes.add(r.asText());
                    else if (r.has("code")) codes.add(r.path("code").asText());
                }
            }

            int tokensIn = root.path("usage").path("prompt_tokens").asInt(0);
            int tokensOut = root.path("usage").path("completion_tokens").asInt(0);
            BigDecimal cost = BigDecimal.valueOf(tokensIn).multiply(INPUT_PER_M)
                    .divide(BigDecimal.valueOf(1_000_000), 6, RoundingMode.HALF_UP)
                    .add(BigDecimal.valueOf(tokensOut).multiply(OUTPUT_PER_M)
                            .divide(BigDecimal.valueOf(1_000_000), 6, RoundingMode.HALF_UP));

            return new PolicyModerationResult(
                    decision,
                    confidence,
                    "fallback_gpt",
                    decisionNode.path("messageAz").asText("Elan əlavə yoxlama tələb edir."),
                    codes,
                    text,
                    tokensIn,
                    tokensOut,
                    cost,
                    (int) (System.currentTimeMillis() - start),
                    true
            );
        } catch (Exception e) {
            log.warn("OpenAI policy fallback failed: {}", e.getMessage());
            return PolicyModerationResult.unavailable("fallback_gpt", e.getMessage());
        }
    }
}
