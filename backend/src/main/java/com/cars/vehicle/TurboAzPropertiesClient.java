package com.cars.vehicle;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Fetches make/model trees from turbo.az properties API — same source as turbo.az listing form (Minik / cars).
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class TurboAzPropertiesClient {

    private static final String PROPERTIES_URL = "https://turbo.az/api/v2/properties?property=make";
    private static final Duration CACHE_TTL = Duration.ofHours(6);

    private final ObjectMapper objectMapper;

    @Value("${app.vehicle-catalog.live-sync:true}")
    private boolean liveSyncEnabled;

    private volatile CacheEntry cache;

    public VehicleCatalogFile fetchCatalog() {
        if (!liveSyncEnabled) {
            return null;
        }
        CacheEntry cached = cache;
        if (cached != null && !cached.isExpired()) {
            return cached.catalog();
        }
        try {
            VehicleCatalogFile catalog = parseCatalog(fetchJson(PROPERTIES_URL));
            cache = new CacheEntry(catalog, Instant.now().plus(CACHE_TTL));
            log.info("Synced vehicle catalog from turbo.az properties API ({} makes)", catalog.getMakes().size());
            return catalog;
        } catch (Exception ex) {
            log.warn("turbo.az properties API unavailable: {}", ex.getMessage());
            return cached != null ? cached.catalog() : null;
        }
    }

    VehicleCatalogFile parseCatalog(JsonNode root) {
        VehicleCatalogFile file = new VehicleCatalogFile();
        file.setVersion(3);
        file.setSource("turbo.az-properties");
        file.setFetchedAt(Instant.now().toString());

        List<String> popularIds = new ArrayList<>();
        for (JsonNode node : root.path("makes_popular")) {
            popularIds.add(node.path("id").asText());
        }
        file.setPopularMakeIds(popularIds);

        List<VehicleMakeEntry> makes = new ArrayList<>();
        for (JsonNode rawMake : root.path("makes")) {
            VehicleMakeEntry make = parseMake(rawMake);
            if (make != null) {
                makes.add(make);
            }
        }
        file.setMakes(makes);

        file.setCategories(parseOptions(root.path("categories"), true));
        file.setColors(parseColors(root.path("colors")));
        file.setYears(parseIntList(root.path("reg_years")));
        file.setEngineVolumes(parseIntList(root.path("engine_volumes")));
        file.setFuelTypes(parseFuelTypes(root.path("fuel_types")));
        file.setTransmissions(parseOptions(root.path("transmissions"), false));
        file.setGears(parseOptions(root.path("gears"), false));
        file.setMarkets(parseOptions(root.path("markets"), false));
        file.setExtras(parseOptions(root.path("extras"), false));
        file.setSeats(parseOptions(root.path("seats_number"), false));
        return file;
    }

    private static VehicleMakeEntry parseMake(JsonNode rawMake) {
        List<VehicleModelEntry> models = new ArrayList<>();
        List<VehicleModelGroupEntry> modelGroups = new ArrayList<>();
        Set<String> seen = new LinkedHashSet<>();

        for (JsonNode rawGroup : rawMake.path("models")) {
            VehicleModelGroupEntry group = parseModelGroup(rawGroup);
            if (group == null) {
                continue;
            }
            modelGroups.add(group);
            for (VehicleModelEntry model : group.getModels()) {
                if (seen.add(model.getId())) {
                    models.add(model);
                }
            }
        }
        if (models.isEmpty()) {
            return null;
        }

        VehicleMakeEntry make = new VehicleMakeEntry();
        make.setId(rawMake.path("id").asText());
        make.setName(rawMake.path("name").asText());
        make.setLogoUrl(textOrNull(rawMake.path("logo_url")));
        make.setAdCount(rawMake.path("ad_count").asInt(0));
        make.setModels(models);
        make.setModelGroups(modelGroups);
        return make;
    }

    private static VehicleModelGroupEntry parseModelGroup(JsonNode rawGroup) {
        List<VehicleModelEntry> groupModels = new ArrayList<>();
        Set<String> seen = new LinkedHashSet<>();
        for (JsonNode rawModel : rawGroup.path("models")) {
            VehicleModelEntry model = parseCarModel(rawModel);
            if (model != null && seen.add(model.getId())) {
                groupModels.add(model);
            }
        }
        if (groupModels.isEmpty()) {
            return null;
        }

        JsonNode groupInfo = rawGroup.path("group");
        VehicleModelGroupEntry group = new VehicleModelGroupEntry();
        if (groupInfo.hasNonNull("id")) {
            group.setId(groupInfo.path("id").asText());
        }
        group.setName(textOrNull(groupInfo.path("name")));
        group.setModels(groupModels);
        return group;
    }

    private static VehicleModelEntry parseCarModel(JsonNode rawModel) {
        if (!"cars".equalsIgnoreCase(rawModel.path("kind").asText())) {
            return null;
        }
        VehicleModelEntry model = new VehicleModelEntry();
        model.setId(rawModel.path("id").asText());
        model.setName(rawModel.path("name").asText());
        return model;
    }

    private static List<VehicleOptionEntry> parseOptions(JsonNode array, boolean carsOnly) {
        List<VehicleOptionEntry> results = new ArrayList<>();
        if (!array.isArray()) {
            return results;
        }
        for (JsonNode node : array) {
            if (carsOnly && node.hasNonNull("kind") && !"cars".equalsIgnoreCase(node.path("kind").asText())) {
                continue;
            }
            VehicleOptionEntry entry = new VehicleOptionEntry();
            entry.setId(node.path("id").asText());
            entry.setName(node.path("name").asText());
            results.add(entry);
        }
        return results;
    }

    private static List<VehicleColorEntry> parseColors(JsonNode array) {
        List<VehicleColorEntry> results = new ArrayList<>();
        if (!array.isArray()) {
            return results;
        }
        for (JsonNode node : array) {
            VehicleColorEntry entry = new VehicleColorEntry();
            entry.setId(node.path("id").asText());
            entry.setName(node.path("name").asText());
            entry.setHex(node.hasNonNull("hex_code") ? node.path("hex_code").asText() : "#808080");
            results.add(entry);
        }
        return results;
    }

    private static List<VehicleFuelTypeEntry> parseFuelTypes(JsonNode array) {
        List<VehicleFuelTypeEntry> results = new ArrayList<>();
        if (!array.isArray()) {
            return results;
        }
        for (JsonNode node : array) {
            VehicleFuelTypeEntry entry = new VehicleFuelTypeEntry();
            entry.setId(node.path("id").asText());
            entry.setName(node.path("name").asText());
            List<String> deps = new ArrayList<>();
            for (JsonNode dep : node.path("dependent_fields")) {
                deps.add(dep.asText());
            }
            entry.setDependentFields(deps);
            results.add(entry);
        }
        return results;
    }

    private static List<Integer> parseIntList(JsonNode array) {
        List<Integer> results = new ArrayList<>();
        if (!array.isArray()) {
            return results;
        }
        for (JsonNode node : array) {
            results.add(node.asInt());
        }
        return results;
    }

    private JsonNode fetchJson(String url) throws Exception {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(90))
                .header("User-Agent", "Mozilla/5.0 (compatible; CarsAzCatalog/1.0)")
                .header("Accept", "application/json")
                .header("Referer", "https://turbo.az/autos")
                .GET()
                .build();
        HttpResponse<String> response = HttpClient.newHttpClient()
                .send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() >= 400) {
            throw new IllegalStateException("turbo.az HTTP " + response.statusCode());
        }
        return objectMapper.readTree(response.body());
    }

    private static String textOrNull(JsonNode node) {
        if (node == null || node.isNull() || node.isMissingNode()) {
            return null;
        }
        String text = node.asText();
        return text.isBlank() ? null : text;
    }

    private record CacheEntry(VehicleCatalogFile catalog, Instant expiresAt) {
        boolean isExpired() {
            return Instant.now().isAfter(expiresAt);
        }
    }
}
