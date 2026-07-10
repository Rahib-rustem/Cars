package com.cars.vehicle;

import com.cars.vehicle.dto.VehicleColorResponse;
import com.cars.vehicle.dto.VehicleFuelTypeResponse;
import com.cars.vehicle.dto.VehicleMakeResponse;
import com.cars.vehicle.dto.VehicleMetaResponse;
import com.cars.vehicle.dto.VehicleModelProfileResponse;
import com.cars.vehicle.dto.VehicleModelResponse;
import com.cars.vehicle.dto.VehicleOptionResponse;
import com.cars.vehicle.dto.VehicleVariantResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class VehicleCatalogService {

    private static final int DEFAULT_MAKE_LIMIT = 24;
    private static final int DEFAULT_MODEL_LIMIT = 60;

    private final ObjectMapper objectMapper;
    private final TurboAzCategoryClient turboAzCategoryClient;
    private final TurboAzVariantClient turboAzVariantClient;

    @Getter
    private VehicleCatalogFile catalog;

    private Map<String, VehicleMakeEntry> makesById = Map.of();
    private Map<String, VehicleModelSpecEntry> modelSpecsByKey = Map.of();
    private Set<String> popularMakeIds = Set.of();

    @PostConstruct
    void loadCatalog() throws IOException {
        ClassPathResource resource = new ClassPathResource("data/vehicle-catalog.json");
        try (InputStream in = resource.getInputStream()) {
            catalog = objectMapper.readValue(in, VehicleCatalogFile.class);
        }
        makesById = catalog.getMakes().stream()
                .collect(Collectors.toUnmodifiableMap(VehicleMakeEntry::getId, m -> m));
        popularMakeIds = catalog.getPopularMakeIds() == null
                ? Set.of()
                : new HashSet<>(catalog.getPopularMakeIds());
        modelSpecsByKey = loadModelSpecs();
        log.info(
                "Loaded vehicle catalog: {} makes, {} pre-fetched model specs, source={}",
                makesById.size(),
                modelSpecsByKey.size(),
                catalog.getSource()
        );
    }

    private Map<String, VehicleModelSpecEntry> loadModelSpecs() {
        ClassPathResource resource = new ClassPathResource("data/vehicle-model-specs.json");
        if (!resource.exists()) {
            return Map.of();
        }
        try (InputStream in = resource.getInputStream()) {
            VehicleModelSpecsFile specsFile = objectMapper.readValue(in, VehicleModelSpecsFile.class);
            if (specsFile.getSpecs() == null) {
                return Map.of();
            }
            return Map.copyOf(specsFile.getSpecs());
        } catch (IOException ex) {
            log.warn("Failed to load vehicle-model-specs.json: {}", ex.getMessage());
            return Map.of();
        }
    }

    public List<VehicleMakeResponse> searchMakes(String query, Integer limit, boolean popularOnly) {
        int max = limit != null && limit > 0 ? Math.min(limit, 100) : DEFAULT_MAKE_LIMIT;
        String q = normalizeQuery(query);

        List<VehicleMakeEntry> pool = popularOnly
                ? catalog.getMakes().stream().filter(m -> popularMakeIds.contains(m.getId())).toList()
                : catalog.getMakes();

        List<VehicleMakeEntry> filtered = pool.stream()
                .filter(m -> q.isEmpty() || m.getName().toLowerCase(Locale.ROOT).contains(q))
                .sorted(makeComparator(q))
                .limit(max)
                .toList();

        return filtered.stream().map(this::toMakeResponse).toList();
    }

    public List<VehicleMakeResponse> popularMakes() {
        List<VehicleMakeResponse> results = new ArrayList<>();
        for (String id : catalog.getPopularMakeIds()) {
            VehicleMakeEntry make = makesById.get(id);
            if (make != null) {
                results.add(toMakeResponse(make));
            }
        }
        return results;
    }

    public List<VehicleModelResponse> modelsForMake(String makeId, String query, Integer limit) {
        VehicleMakeEntry make = makesById.get(makeId);
        if (make == null) {
            return List.of();
        }
        int max = limit != null && limit > 0 ? Math.min(limit, 200) : DEFAULT_MODEL_LIMIT;
        String q = normalizeQuery(query);

        return make.getModels().stream()
                .filter(m -> q.isEmpty() || m.getName().toLowerCase(Locale.ROOT).contains(q))
                .sorted(Comparator.comparing(VehicleModelEntry::getName, String.CASE_INSENSITIVE_ORDER))
                .limit(max)
                .map(m -> VehicleModelResponse.builder().id(m.getId()).name(m.getName()).build())
                .toList();
    }

    public VehicleModelProfileResponse modelProfile(String makeId, String modelId, String modelName) {
        if (!StringUtils.hasText(makeId) || !StringUtils.hasText(modelId)) {
            return emptyProfile(makeId, modelId);
        }

        VehicleModelSpecEntry stored = modelSpecsByKey.get(specKey(makeId, modelId));
        if (stored != null && hasStoredProfile(stored)) {
            List<Integer> years = resolveYears(stored);
            return VehicleModelProfileResponse.builder()
                    .makeId(makeId)
                    .modelId(modelId)
                    .years(years)
                    .seats(stored.getSeats() != null ? stored.getSeats() : List.of())
                    .doors(stored.getDoors() != null ? stored.getDoors() : List.of())
                    .categories(toCategoryOptions(stored.getCategories()))
                    .variants(toVariantResponses(stored.getVariants()))
                    .build();
        }

        TurboAzVariantClient.ModelProfile live = turboAzVariantClient.fetchModelProfile(makeId, modelId);
        List<VehicleOptionResponse> categories = mapLiveCategories(live.categories(), makeId, modelId, modelName);

        return VehicleModelProfileResponse.builder()
                .makeId(makeId)
                .modelId(modelId)
                .years(live.years())
                .seats(List.of())
                .doors(List.of())
                .categories(categories)
                .variants(mapLiveVariants(live.variants()))
                .build();
    }

    public List<VehicleOptionResponse> categoriesForModel(String makeId, String modelId, String modelName) {
        return modelProfile(makeId, modelId, modelName).getCategories();
    }

    public List<VehicleVariantResponse> variantsForModel(String makeId, String modelId) {
        return modelProfile(makeId, modelId, null).getVariants();
    }

    private List<VehicleOptionResponse> mapLiveCategories(
            List<TurboAzVariantClient.CategoryRef> fromLive,
            String makeId,
            String modelId,
            String modelName
    ) {
        if (!fromLive.isEmpty()) {
            return fromLive.stream()
                    .map(c -> VehicleOptionResponse.builder().id(c.id()).name(c.name()).build())
                    .toList();
        }
        return categoriesFromTurboOrHeuristic(makeId, modelId, modelName);
    }

    private List<VehicleOptionResponse> categoriesFromTurboOrHeuristic(
            String makeId,
            String modelId,
            String modelName
    ) {
        Set<TurboAzCategoryClient.CategoryRef> fromTurbo =
                turboAzCategoryClient.fetchCategoriesForModel(makeId, modelId);
        if (fromTurbo.isEmpty()) {
            fromTurbo = turboAzCategoryClient.heuristicCategories(modelName);
        }

        Map<String, VehicleOptionEntry> catalogByName = catalog.getCategories().stream()
                .collect(Collectors.toMap(
                        c -> c.getName().toLowerCase(Locale.ROOT),
                        c -> c,
                        (a, b) -> a
                ));

        List<VehicleOptionResponse> results = new ArrayList<>();
        for (TurboAzCategoryClient.CategoryRef ref : fromTurbo) {
            VehicleOptionEntry match = catalogByName.get(ref.name().toLowerCase(Locale.ROOT));
            if (match != null) {
                results.add(VehicleOptionResponse.builder().id(match.getId()).name(match.getName()).build());
            } else {
                results.add(VehicleOptionResponse.builder().id(ref.id()).name(ref.name()).build());
            }
        }

        if (results.isEmpty() && catalog.getCategories() != null) {
            return catalog.getCategories().stream()
                    .limit(6)
                    .map(e -> VehicleOptionResponse.builder().id(e.getId()).name(e.getName()).build())
                    .toList();
        }
        return results;
    }

    private List<VehicleVariantResponse> mapLiveVariants(List<TurboAzVariantClient.VariantRef> refs) {
        return refs.stream()
                .map(ref -> VehicleVariantResponse.builder()
                        .turboFuelTypeId(ref.turboFuelTypeId())
                        .turboFuelTypeName(ref.turboFuelTypeName())
                        .fuelType(TurboAzFuelMapper.toPlatformFuelType(ref.turboFuelTypeName())
                                .map(Enum::name)
                                .orElse(null))
                        .engineVolume(ref.engineVolume())
                        .power(ref.power())
                        .batteryCapacity(ref.batteryCapacity())
                        .turboTransmissionId(ref.turboTransmissionId())
                        .turboTransmissionName(ref.turboTransmissionName())
                        .transmission(TurboAzTransmissionMapper.toPlatformTransmission(ref.turboTransmissionName())
                                .map(Enum::name)
                                .orElse(null))
                        .build())
                .filter(v -> v.getFuelType() != null)
                .toList();
    }

    private static boolean hasStoredProfile(VehicleModelSpecEntry stored) {
        return (stored.getVariants() != null && !stored.getVariants().isEmpty())
                || (stored.getCategories() != null && !stored.getCategories().isEmpty())
                || (stored.getYears() != null && !stored.getYears().isEmpty());
    }

    private static List<Integer> resolveYears(VehicleModelSpecEntry stored) {
        if (stored.getYears() != null && !stored.getYears().isEmpty()) {
            return stored.getYears();
        }
        Integer from = stored.getProductionYearFrom();
        Integer to = stored.getProductionYearTo();
        if (from != null && to != null && from <= to) {
            return java.util.stream.IntStream.rangeClosed(from, to).boxed().toList();
        }
        return List.of();
    }

    private static VehicleModelProfileResponse emptyProfile(String makeId, String modelId) {
        return VehicleModelProfileResponse.builder()
                .makeId(makeId)
                .modelId(modelId)
                .years(List.of())
                .seats(List.of())
                .doors(List.of())
                .categories(List.of())
                .variants(List.of())
                .build();
    }

    private static List<VehicleOptionResponse> toCategoryOptions(List<VehicleOptionEntry> categories) {
        if (categories == null) {
            return List.of();
        }
        return categories.stream()
                .map(c -> VehicleOptionResponse.builder().id(c.getId()).name(c.getName()).build())
                .toList();
    }

    private List<VehicleVariantResponse> toVariantResponses(List<VehicleVariantEntry> entries) {
        if (entries == null) {
            return List.of();
        }
        Map<String, VehicleVariantEntry> deduped = new java.util.LinkedHashMap<>();
        for (VehicleVariantEntry entry : entries) {
            if (entry.getFuelType() == null) {
                continue;
            }
            deduped.putIfAbsent(variantDedupeKey(entry), entry);
        }
        return deduped.values().stream().map(this::toVariantResponse).toList();
    }

    private static String variantDedupeKey(VehicleVariantEntry entry) {
        int cc = entry.getEngineVolume() != null ? entry.getEngineVolume() : 0;
        int roundedCc = cc > 0 ? Math.round(cc / 100f) * 100 : 0;
        return entry.getFuelType()
                + ":" + roundedCc
                + ":" + entry.getPower()
                + ":" + entry.getTransmission();
    }

    private VehicleVariantResponse toVariantResponse(VehicleVariantEntry entry) {
        return VehicleVariantResponse.builder()
                .turboFuelTypeId(entry.getTurboFuelTypeId())
                .turboFuelTypeName(entry.getTurboFuelTypeName())
                .fuelType(entry.getFuelType())
                .engineVolume(entry.getEngineVolume())
                .power(entry.getPower())
                .batteryCapacity(entry.getBatteryCapacity())
                .turboTransmissionId(entry.getTurboTransmissionId())
                .turboTransmissionName(entry.getTurboTransmissionName())
                .transmission(entry.getTransmission())
                .build();
    }

    public VehicleMetaResponse meta() {
        return VehicleMetaResponse.builder()
                .source(catalog.getSource())
                .fetchedAt(catalog.getFetchedAt())
                .years(catalog.getYears())
                .engineVolumes(catalog.getEngineVolumes())
                .categories(toOptions(catalog.getCategories()))
                .colors(catalog.getColors().stream()
                        .map(c -> VehicleColorResponse.builder()
                                .id(c.getId())
                                .name(c.getName())
                                .hex(c.getHex())
                                .build())
                        .toList())
                .fuelTypes(toFuelTypeResponses(catalog.getFuelTypes()))
                .transmissions(toOptions(catalog.getTransmissions()))
                .build();
    }

    private static String specKey(String makeId, String modelId) {
        return makeId + ":" + modelId;
    }

    private Comparator<VehicleMakeEntry> makeComparator(String q) {
        return Comparator
                .comparing((VehicleMakeEntry m) -> !popularMakeIds.contains(m.getId()))
                .thenComparing(m -> nameMatchRank(m.getName(), q))
                .thenComparing(VehicleMakeEntry::getAdCount, Comparator.reverseOrder())
                .thenComparing(VehicleMakeEntry::getName, String.CASE_INSENSITIVE_ORDER);
    }

    private static int nameMatchRank(String name, String q) {
        if (q.isEmpty()) {
            return 0;
        }
        String lower = name.toLowerCase(Locale.ROOT);
        if (lower.startsWith(q)) {
            return 0;
        }
        if (lower.contains(q)) {
            return 1;
        }
        return 2;
    }

    private VehicleMakeResponse toMakeResponse(VehicleMakeEntry make) {
        return VehicleMakeResponse.builder()
                .id(make.getId())
                .name(make.getName())
                .logoUrl(make.getLogoUrl())
                .modelCount(make.getModels().size())
                .popular(popularMakeIds.contains(make.getId()))
                .build();
    }

    private static List<VehicleOptionResponse> toOptions(List<VehicleOptionEntry> entries) {
        if (entries == null) {
            return List.of();
        }
        return entries.stream()
                .map(e -> VehicleOptionResponse.builder().id(e.getId()).name(e.getName()).build())
                .toList();
    }

    private static List<VehicleFuelTypeResponse> toFuelTypeResponses(List<VehicleFuelTypeEntry> entries) {
        if (entries == null) {
            return List.of();
        }
        return entries.stream()
                .map(e -> VehicleFuelTypeResponse.builder()
                        .id(e.getId())
                        .name(e.getName())
                        .dependentFields(e.getDependentFields())
                        .build())
                .toList();
    }

    private static String normalizeQuery(String query) {
        return query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
    }
}
