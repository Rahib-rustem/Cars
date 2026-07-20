package com.cars.vehicle;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
@RequiredArgsConstructor
@Slf4j
public class ExternalCatalogCategoryClient {

    private static final Duration CACHE_TTL = Duration.ofHours(12);

    private final ObjectMapper objectMapper;
    private final ExternalCatalogEndpoints endpoints;

    private final Map<String, CacheEntry> cache = new ConcurrentHashMap<>();

    public Set<CategoryRef> fetchCategoriesForModel(String makeId, String modelId) {
        if (!endpoints.isConfigured()) {
            return Set.of();
        }
        String key = makeId + ":" + modelId;
        CacheEntry cached = cache.get(key);
        if (cached != null && !cached.isExpired()) {
            return cached.categories();
        }

        Set<CategoryRef> found = new LinkedHashSet<>();
        for (int page = 1; page <= 3 && found.size() < 8; page++) {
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
                for (JsonNode ad : ads) {
                    JsonNode category = ad.path("category");
                    if (category.hasNonNull("id") && category.hasNonNull("name")) {
                        found.add(new CategoryRef(
                                category.path("id").asText(),
                                category.path("name").asText()
                        ));
                    }
                }
            } catch (Exception ex) {
                log.debug("external catalog category fetch failed for {}: {}", key, ex.getMessage());
                break;
            }
        }

        cache.put(key, new CacheEntry(found, System.currentTimeMillis() + CACHE_TTL.toMillis()));
        return found;
    }

    public Set<CategoryRef> heuristicCategories(String modelName) {
        String model = modelName == null ? "" : modelName.toLowerCase(Locale.ROOT);
        Set<String> keywords = new LinkedHashSet<>();

        if (containsAny(model, "suv", "rav4", "x5", "x3", "x1", "q5", "q7", "tucson", "sportage", "sorento", "patrol", "land cruiser", "prado", "pajero", "cx-5", "cx-9", "tiguan", "touareg", "cayenne", "macan", "compass", "cherokee", "grand cherokee")) {
            keywords.addAll(Set.of("suv", "offroader", "pikap"));
        } else if (containsAny(model, "pickup", "amarok", "ranger", "navara", "l200", "hilux", "d-max")) {
            keywords.add("pikap");
        } else if (containsAny(model, "cabrio", "roadster", "spider", "convertible")) {
            keywords.addAll(Set.of("kabriolet", "rodster", "spidster"));
        } else if (containsAny(model, "coupe", "kupe", "911", "mustang")) {
            keywords.add("kupe");
        } else if (containsAny(model, "van", "transit", "sprinter", "vito", "starex", "h1")) {
            keywords.addAll(Set.of("van", "minivan", "mikrovan", "kompakt-van", "karvan"));
        } else {
            keywords.addAll(Set.of("sedan", "liftbek", "kupe", "universal", "fastbek", "offroader / suv, 5 qapı"));
        }

        Set<CategoryRef> results = new LinkedHashSet<>();
        int id = 1;
        for (String keyword : keywords) {
            results.add(new CategoryRef(String.valueOf(id++), titleCaseKeyword(keyword)));
        }
        return results;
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

    private static boolean containsAny(String haystack, String... needles) {
        for (String needle : needles) {
            if (haystack.contains(needle)) {
                return true;
            }
        }
        return false;
    }

    private static String titleCaseKeyword(String keyword) {
        if (keyword.contains("suv") || keyword.contains("offroader")) {
            return "Offroader / SUV, 5 qapı";
        }
        if (keyword.contains("pikap")) {
            return "Pikap, ikiqat kabin";
        }
        if (keyword.contains("kabriolet")) {
            return "Kabriolet";
        }
        if (keyword.contains("rodster") || keyword.contains("spidster")) {
            return "Rodster";
        }
        if (keyword.contains("kupe")) {
            return "Kupe";
        }
        if (keyword.equals("van")) {
            return "Van";
        }
        if (keyword.contains("minivan") || keyword.contains("mikrovan")) {
            return "Minivan";
        }
        if (keyword.contains("kompakt-van")) {
            return "Kompakt-Van";
        }
        if (keyword.contains("karvan")) {
            return "Karvan";
        }
        if (keyword.contains("liftbek")) {
            return "Liftbek";
        }
        if (keyword.contains("universal")) {
            return "Universal, 5 qapı";
        }
        if (keyword.contains("fastbek")) {
            return "Fastbek";
        }
        return "Sedan";
    }

    record CategoryRef(String id, String name) {}

    private record CacheEntry(Set<CategoryRef> categories, long expiresAtMs) {
        boolean isExpired() {
            return System.currentTimeMillis() > expiresAtMs;
        }
    }
}
