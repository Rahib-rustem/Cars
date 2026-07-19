package com.cars.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class OpenAiModerationClient {

    private final ObjectMapper objectMapper;

    @Value("${app.ai.openai.api-key:}")
    private String apiKey;

    public record SafetyResult(boolean flagged, String rawJson, int latencyMs, boolean available) {}

    public SafetyResult check(String text) {
        if (apiKey == null || apiKey.isBlank()) {
            return new SafetyResult(false, null, 0, false);
        }
        long start = System.currentTimeMillis();
        try {
            RestClient client = RestClient.builder()
                    .baseUrl("https://api.openai.com")
                    .defaultHeader("Authorization", "Bearer " + apiKey)
                    .build();

            Map<String, Object> body = Map.of(
                    "model", "omni-moderation-latest",
                    "input", text == null ? "" : text
            );

            String response = client.post()
                    .uri("/v1/moderations")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            JsonNode root = objectMapper.readTree(response);
            boolean flagged = root.path("results").path(0).path("flagged").asBoolean(false);
            return new SafetyResult(flagged, response, (int) (System.currentTimeMillis() - start), true);
        } catch (Exception e) {
            log.warn("OpenAI moderation failed: {}", e.getMessage());
            return new SafetyResult(false, null, (int) (System.currentTimeMillis() - start), false);
        }
    }

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }
}
