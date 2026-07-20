package com.cars.vehicle;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import java.util.concurrent.ConcurrentHashMap;

@Component
@RequiredArgsConstructor
@Slf4j
public class ExternalCatalogVariantClient {

    private static final Duration CACHE_TTL = Duration.ofHours(12);
    private static final int MAX_PAGES = 12;

    private final ObjectMapper objectMapper;
    private final ExternalCatalogEndpoints endpoints;

    private final Map<String, CacheEntry> cache = new ConcurrentHashMap<>();

    public ModelProfile fetchModelProfile(String makeId, String modelId) {
        if (!endpoints.isConfigured()) {
            return emptyProfile();
        }
        String key = makeId + ":" + modelId;
        CacheEntry cached = cache.get(key);
        if (cached != null && !cached.isExpired()) {
            return cached.profile();
        }

        Map<String, VariantRef> variants = new LinkedHashMap<>();
        Map<String, CategoryRef> categories = new LinkedHashMap<>();
        Set<Integer> years = new TreeSet<>();

        for (int page = 1; page <= MAX_PAGES; page++) {
            try {
                String url = endpoints.autosUrl()
                        + "?q[make][]=" + encode(makeId)
                        + "&q[model][]=" + encode(modelId)
                        + "&page=" + page;
                JsonNode root = fetchJson(url);
                JsonNode ads = root.path("ads");
                if (!ads.isArray() || ads.isEmpty()) {
                    break;
                }
                int before = variants.size();
                for (JsonNode ad : ads) {
                    if (ad.hasNonNull("year")) {
                        years.add(ad.path("year").asInt());
                    }
                    VariantRef variant = parseVariant(ad);
                    if (variant != null) {
                        variants.putIfAbsent(variant.key(), variant);
                    }
                    CategoryRef category = parseCategory(ad);
                    if (category != null) {
                        categories.putIfAbsent(category.id(), category);
                    }
                }
                if (variants.size() == before && page > 1) {
                    break;
                }
            } catch (Exception ex) {
                log.debug("external catalog profile fetch failed for {}: {}", key, ex.getMessage());
                break;
            }
        }

        ModelProfile profile = new ModelProfile(
                new ArrayList<>(years),
                new ArrayList<>(categories.values()),
                new ArrayList<>(variants.values())
        );
        cache.put(key, new CacheEntry(profile, System.currentTimeMillis() + CACHE_TTL.toMillis()));
        return profile;
    }

    public List<VariantRef> fetchVariantsForModel(String makeId, String modelId) {
        return fetchModelProfile(makeId, modelId).variants();
    }

    private VariantRef parseVariant(JsonNode ad) {
        JsonNode fuelNode = ad.path("fuel_type");
        if (!fuelNode.hasNonNull("id") || !fuelNode.hasNonNull("name")) {
            return null;
        }

        String fuelTypeId = fuelNode.path("id").asText();
        String fuelTypeName = fuelNode.path("name").asText();
        Integer engineVolume = ad.hasNonNull("engine_volume") ? ad.path("engine_volume").asInt() : null;
        Integer power = ad.hasNonNull("power") ? ad.path("power").asInt() : null;
        Double batteryCapacity = ad.hasNonNull("battery_capacity")
                ? ad.path("battery_capacity").asDouble()
                : null;

        JsonNode transmissionNode = ad.path("transmission");
        String transmissionId = transmissionNode.hasNonNull("id")
                ? transmissionNode.path("id").asText()
                : null;
        String transmissionName = transmissionNode.hasNonNull("name")
                ? transmissionNode.path("name").asText()
                : null;

        if (power == null || power <= 0) {
            return null;
        }

        return new VariantRef(
                fuelTypeId,
                fuelTypeName,
                engineVolume,
                power,
                batteryCapacity,
                transmissionId,
                transmissionName
        );
    }

    private CategoryRef parseCategory(JsonNode ad) {
        JsonNode category = ad.path("category");
        if (!category.hasNonNull("id") || !category.hasNonNull("name")) {
            return null;
        }
        return new CategoryRef(
                category.path("id").asText(),
                category.path("name").asText()
        );
    }

    private JsonNode fetchJson(String url) throws Exception {
        var request = java.net.http.HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("User-Agent", "CarsAzCatalog/1.0")
                .header("Accept", "application/json")
                .header("Referer", endpoints.autosReferer())
                .GET()
                .build();
        var response = java.net.http.HttpClient.newHttpClient()
                .send(request, java.net.http.HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() >= 400) {
            throw new IllegalStateException("external catalog HTTP " + response.statusCode());
        }
        return objectMapper.readTree(response.body());
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private static ModelProfile emptyProfile() {
        return new ModelProfile(List.of(), List.of(), List.of());
    }

    record ModelProfile(
            List<Integer> years,
            List<CategoryRef> categories,
            List<VariantRef> variants
    ) {}

    record CategoryRef(String id, String name) {}

    record VariantRef(
            String sourceFuelTypeId,
            String sourceFuelTypeName,
            Integer engineVolume,
            Integer power,
            Double batteryCapacity,
            String sourceTransmissionId,
            String sourceTransmissionName
    ) {
        String key() {
            return sourceFuelTypeId + ":"
                    + Objects.toString(engineVolume, "none") + ":"
                    + power + ":"
                    + Objects.toString(batteryCapacity, "none") + ":"
                    + Objects.toString(sourceTransmissionId, "none");
        }
    }

    private record CacheEntry(ModelProfile profile, long expiresAtMs) {
        boolean isExpired() {
            return System.currentTimeMillis() > expiresAtMs;
        }
    }
}
