package com.cars.vehicle;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Fetches listing-form model picker items from the external catalog ({@code GET /api/v2/makes/{id}/models}).
 * Series names (E-Class, C-Class) have no model id; standalone models have numeric ids.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class ExternalCatalogMakeModelsClient {

    private static final Duration CACHE_TTL = Duration.ofHours(6);

    private final ObjectMapper objectMapper;
    private final ExternalCatalogEndpoints endpoints;

    private final Map<String, CacheEntry> cache = new ConcurrentHashMap<>();

    public List<PickerModelRef> fetchPickerModels(String makeId) {
        if (!endpoints.isConfigured()) {
            return List.of();
        }
        CacheEntry cached = cache.get(makeId);
        if (cached != null && !cached.isExpired()) {
            return cached.models();
        }
        try {
            String url = endpoints.makeModelsUrl(makeId);
            JsonNode root = fetchJson(url);
            List<PickerModelRef> models = parseResults(root.path("results"));
            cache.put(makeId, new CacheEntry(models, Instant.now().plus(CACHE_TTL)));
            return models;
        } catch (Exception ex) {
            log.warn("external catalog make models API unavailable for make {}: {}", makeId, ex.getMessage());
            return cached != null ? cached.models() : List.of();
        }
    }

    private static List<PickerModelRef> parseResults(JsonNode results) {
        List<PickerModelRef> models = new ArrayList<>();
        if (!results.isArray()) {
            return models;
        }
        for (JsonNode node : results) {
            String text = node.path("text").asText(null);
            if (!StringUtils.hasText(text)) {
                continue;
            }
            String id = node.hasNonNull("id") ? node.path("id").asText() : null;
            models.add(new PickerModelRef(text.trim(), id));
        }
        return models;
    }

    private JsonNode fetchJson(String url) throws Exception {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(45))
                .header("User-Agent", "Mozilla/5.0 (compatible; CarsAzCatalog/1.0)")
                .header("Accept", "application/json")
                .header("Referer", endpoints.newListingReferer())
                .GET()
                .build();
        HttpResponse<String> response = HttpClient.newHttpClient()
                .send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() >= 400) {
            throw new IllegalStateException("external catalog HTTP " + response.statusCode());
        }
        return objectMapper.readTree(response.body());
    }

    record PickerModelRef(String text, String id) {}

    private record CacheEntry(List<PickerModelRef> models, Instant expiresAt) {
        boolean isExpired() {
            return Instant.now().isAfter(expiresAt);
        }
    }
}
