package com.cars.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class OpenAiModerationClient {

    private final ObjectMapper objectMapper;

    @Value("${app.ai.openai.api-key:}")
    private String apiKey;

    public record SafetyResult(boolean flagged, String rawJson, int latencyMs, boolean available) {}

    /** Text only — kept for callers that don't have photos (e.g. free-text checks elsewhere). */
    public SafetyResult check(String text) {
        return check(text, List.of());
    }

    /**
     * Free, purpose-built content-safety classifier (omni-moderation-latest) — unlike the
     * Gemini/GPT vision pass, this always runs regardless of Gemini's clean-approval shortcut,
     * so a listing can never skip it. The endpoint caps each request at exactly one image (a
     * second image_url item makes the whole call fail with "too_many_images"), so this issues
     * one text-only request plus one request per photo and aggregates: flagged=true if ANY of
     * them — description or any single photo — trips it. No monetary cost either way.
     */
    public SafetyResult check(String text, List<String> imageUrls) {
        if (apiKey == null || apiKey.isBlank()) {
            return new SafetyResult(false, null, 0, false);
        }
        long start = System.currentTimeMillis();
        RestClient client = RestClient.builder()
                .baseUrl("https://api.openai.com")
                .defaultHeader("Authorization", "Bearer " + apiKey)
                .build();

        List<List<Map<String, Object>>> requests = new ArrayList<>();
        requests.add(List.of(Map.of("type", "text", "text", text == null ? "" : text)));
        for (String url : imageUrls) {
            if (url == null || url.isBlank()) continue;
            requests.add(List.of(Map.of("type", "image_url", "image_url", Map.of("url", url))));
        }

        boolean flagged = false;
        boolean anyAvailable = false;
        String lastRawJson = null;
        for (List<Map<String, Object>> input : requests) {
            try {
                Map<String, Object> body = Map.of("model", "omni-moderation-latest", "input", input);
                String response = client.post()
                        .uri("/v1/moderations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(String.class);
                anyAvailable = true;
                lastRawJson = response;
                JsonNode root = objectMapper.readTree(response);
                for (JsonNode result : root.path("results")) {
                    if (result.path("flagged").asBoolean(false)) {
                        flagged = true;
                    }
                }
                if (flagged) break;
            } catch (Exception e) {
                log.warn("OpenAI moderation call failed for one input, continuing: {}", e.getMessage());
            }
        }
        return new SafetyResult(flagged, lastRawJson, (int) (System.currentTimeMillis() - start), anyAvailable);
    }

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }
}
