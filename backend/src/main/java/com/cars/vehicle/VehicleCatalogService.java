package com.cars.vehicle;

import com.cars.vehicle.dto.VehicleColorResponse;
import com.cars.vehicle.dto.VehicleFuelTypeResponse;
import com.cars.vehicle.dto.VehicleGenerationResponse;
import com.cars.vehicle.dto.VehicleMakeResponse;
import com.cars.vehicle.dto.VehicleMakesGroupedResponse;
import com.cars.vehicle.dto.VehicleMetaResponse;
import com.cars.vehicle.dto.VehicleModificationResponse;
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
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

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
    private final Map<String, VehicleGenerationsFile> generationsByMakeId = new ConcurrentHashMap<>();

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

    public VehicleMakesGroupedResponse groupedMakes() {
        List<VehicleMakeResponse> popular = popularMakes();
        Set<String> popularIds = new LinkedHashSet<>(catalog.getPopularMakeIds());

        List<VehicleMakeResponse> other = catalog.getMakes().stream()
                .filter(m -> !popularIds.contains(m.getId()))
                .sorted(Comparator.comparing(VehicleMakeEntry::getName, String.CASE_INSENSITIVE_ORDER))
                .map(this::toMakeResponse)
                .toList();

        return VehicleMakesGroupedResponse.builder()
                .popular(popular)
                .other(other)
                .totalCount(popular.size() + other.size())
                .build();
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

    public VehicleModelProfileResponse modelProfile(String makeId, String modelId, VehicleProfileFilter filter) {
        if (!StringUtils.hasText(makeId) || !StringUtils.hasText(modelId)) {
            return emptyProfile(makeId, modelId);
        }

        VehicleModelGenerationsEntry generationsEntry = findModelGenerations(makeId, modelId);
        if (generationsEntry != null && generationsEntry.getGenerations() != null
                && !generationsEntry.getGenerations().isEmpty()) {
            return buildCascadeProfile(makeId, modelId, generationsEntry, filter);
        }

        return buildLegacyProfile(makeId, modelId, filter != null ? filter.getModelName() : null);
    }

    public VehicleModelProfileResponse modelProfile(String makeId, String modelId, String modelName) {
        return modelProfile(makeId, modelId, VehicleProfileFilter.builder().modelName(modelName).build());
    }

    public List<VehicleOptionResponse> categoriesForModel(String makeId, String modelId, String modelName) {
        return modelProfile(makeId, modelId, modelName).getCategories();
    }

    public List<VehicleVariantResponse> variantsForModel(String makeId, String modelId) {
        return modelProfile(makeId, modelId, VehicleProfileFilter.builder().build()).getVariants();
    }

    private VehicleModelProfileResponse buildCascadeProfile(
            String makeId,
            String modelId,
            VehicleModelGenerationsEntry modelEntry,
            VehicleProfileFilter filter
    ) {
        VehicleProfileFilter f = filter != null ? filter : VehicleProfileFilter.builder().build();
        List<VehicleModificationEntry> allMods = collectModifications(modelEntry.getGenerations());

        List<Integer> years = computeYears(modelEntry.getGenerations());
        List<VehicleGenerationEntry> generationPool = filterGenerationsByYear(
                modelEntry.getGenerations(),
                f.getYear()
        );

        List<VehicleGenerationResponse> generationResponses = generationPool.stream()
                .map(this::toGenerationResponse)
                .toList();

        List<VehicleModificationEntry> afterGeneration = filterModsByGeneration(allMods, f.getGenerationId());
        if (f.getYear() != null && !StringUtils.hasText(f.getGenerationId())) {
            afterGeneration = filterModsByGenerations(allMods, generationPool);
        }

        List<VehicleModificationEntry> afterCategory = filterModsByCategory(
                afterGeneration,
                f.getCategoryId(),
                f.getCategoryName()
        );

        List<VehicleOptionResponse> categoryOptions = distinctCategories(afterGeneration);

        List<VehicleModificationEntry> afterFuel = filterModsByFuel(afterCategory, f.getFuelTypeId());
        List<VehicleFuelTypeResponse> fuelOptions = distinctFuelTypes(afterCategory);

        List<VehicleModificationEntry> afterGear = filterModsByGear(afterFuel, f.getGearId());
        List<VehicleOptionResponse> gearOptions = distinctGears(afterFuel);

        List<VehicleModificationEntry> afterTransmission = filterModsByTransmission(afterGear, f.getTransmissionId());
        List<VehicleOptionResponse> transmissionOptions = distinctTransmissions(afterGear);

        List<VehicleModificationResponse> modificationResponses = afterTransmission.stream()
                .map(this::toModificationResponse)
                .toList();

        Set<Integer> seatSet = new LinkedHashSet<>();
        Set<Integer> doorSet = new LinkedHashSet<>();
        for (VehicleModificationEntry mod : afterTransmission) {
            if (mod.getSeats() != null) {
                seatSet.add(mod.getSeats());
            }
            if (mod.getDoors() != null) {
                doorSet.add(mod.getDoors());
            }
        }

        return VehicleModelProfileResponse.builder()
                .makeId(makeId)
                .modelId(modelId)
                .years(years)
                .generations(generationResponses)
                .categories(categoryOptions)
                .fuelTypes(fuelOptions)
                .gears(gearOptions)
                .transmissions(transmissionOptions)
                .modifications(modificationResponses)
                .seats(seatSet.stream().sorted().toList())
                .doors(doorSet.stream().sorted().toList())
                .variants(List.of())
                .build();
    }

    private VehicleModelProfileResponse buildLegacyProfile(String makeId, String modelId, String modelName) {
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
                    .generations(List.of())
                    .fuelTypes(List.of())
                    .gears(List.of())
                    .transmissions(List.of())
                    .modifications(List.of())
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
                .generations(List.of())
                .fuelTypes(List.of())
                .gears(List.of())
                .transmissions(List.of())
                .modifications(List.of())
                .build();
    }

    private VehicleModelGenerationsEntry findModelGenerations(String makeId, String modelId) {
        VehicleGenerationsFile file = loadGenerationsForMake(makeId);
        if (file == null || file.getModels() == null) {
            return null;
        }
        return file.getModels().stream()
                .filter(m -> modelId.equals(m.getModelId()))
                .findFirst()
                .orElse(null);
    }

    private VehicleGenerationsFile loadGenerationsForMake(String makeId) {
        return generationsByMakeId.computeIfAbsent(makeId, id -> {
            ClassPathResource resource = new ClassPathResource("data/vehicle-generations/" + id + ".json");
            if (!resource.exists()) {
                return null;
            }
            try (InputStream in = resource.getInputStream()) {
                return objectMapper.readValue(in, VehicleGenerationsFile.class);
            } catch (IOException ex) {
                log.warn("Failed to load vehicle-generations/{}.json: {}", id, ex.getMessage());
                return null;
            }
        });
    }

    private static List<VehicleModificationEntry> collectModifications(List<VehicleGenerationEntry> generations) {
        List<VehicleModificationEntry> mods = new ArrayList<>();
        for (VehicleGenerationEntry generation : generations) {
            if (generation.getCategories() == null) {
                continue;
            }
            for (VehicleGenerationCategoryEntry category : generation.getCategories()) {
                if (category.getModifications() == null) {
                    continue;
                }
                mods.addAll(category.getModifications());
            }
        }
        return mods;
    }

    private static List<Integer> computeYears(List<VehicleGenerationEntry> generations) {
        Set<Integer> years = new LinkedHashSet<>();
        for (VehicleGenerationEntry generation : generations) {
            Integer from = generation.getYearFrom();
            Integer to = generation.getYearTo();
            if (from != null && to != null && from <= to) {
                IntStream.rangeClosed(from, to).forEach(years::add);
            }
        }
        return years.stream().sorted(Comparator.reverseOrder()).toList();
    }

    private static List<VehicleGenerationEntry> filterGenerationsByYear(
            List<VehicleGenerationEntry> generations,
            Integer year
    ) {
        if (year == null) {
            return generations;
        }
        return generations.stream()
                .filter(g -> yearInRange(year, g.getYearFrom(), g.getYearTo()))
                .toList();
    }

    private static boolean yearInRange(int year, Integer from, Integer to) {
        if (from == null || to == null) {
            return true;
        }
        return year >= from && year <= to;
    }

    private static List<VehicleModificationEntry> filterModsByGenerations(
            List<VehicleModificationEntry> mods,
            List<VehicleGenerationEntry> generations
    ) {
        Set<String> generationIds = generations.stream()
                .map(VehicleGenerationEntry::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        return mods.stream()
                .filter(m -> generationIds.contains(m.getGenerationId()))
                .toList();
    }

    private static List<VehicleModificationEntry> filterModsByGeneration(
            List<VehicleModificationEntry> mods,
            String generationId
    ) {
        if (!StringUtils.hasText(generationId)) {
            return mods;
        }
        return mods.stream()
                .filter(m -> generationId.equals(m.getGenerationId()))
                .toList();
    }

    private static List<VehicleModificationEntry> filterModsByCategory(
            List<VehicleModificationEntry> mods,
            String categoryId,
            String categoryName
    ) {
        if (StringUtils.hasText(categoryId)) {
            return mods.stream()
                    .filter(m -> categoryId.equals(m.getCategoryId()))
                    .toList();
        }
        if (StringUtils.hasText(categoryName)) {
            String normalized = categoryName.trim().toLowerCase(Locale.ROOT);
            return mods.stream()
                    .filter(m -> m.getCategoryName() != null
                            && m.getCategoryName().trim().toLowerCase(Locale.ROOT).equals(normalized))
                    .toList();
        }
        return mods;
    }

    private static List<VehicleModificationEntry> filterModsByFuel(
            List<VehicleModificationEntry> mods,
            String fuelTypeId
    ) {
        if (!StringUtils.hasText(fuelTypeId)) {
            return mods;
        }
        return mods.stream()
                .filter(m -> fuelTypeId.equals(m.getFuelTypeId()))
                .toList();
    }

    private static List<VehicleModificationEntry> filterModsByGear(
            List<VehicleModificationEntry> mods,
            String gearId
    ) {
        if (!StringUtils.hasText(gearId)) {
            return mods;
        }
        return mods.stream()
                .filter(m -> gearId.equals(m.getGearId()))
                .toList();
    }

    private static List<VehicleModificationEntry> filterModsByTransmission(
            List<VehicleModificationEntry> mods,
            String transmissionId
    ) {
        if (!StringUtils.hasText(transmissionId)) {
            return mods;
        }
        return mods.stream()
                .filter(m -> transmissionId.equals(m.getTransmissionId()))
                .toList();
    }

    private List<VehicleOptionResponse> distinctCategories(List<VehicleModificationEntry> mods) {
        Map<String, VehicleOptionResponse> byId = new LinkedHashMap<>();
        for (VehicleModificationEntry mod : mods) {
            String id = mod.getCategoryId();
            if (!StringUtils.hasText(id)) {
                continue;
            }
            byId.putIfAbsent(id, VehicleOptionResponse.builder()
                    .id(id)
                    .name(mod.getCategoryName())
                    .build());
        }
        return new ArrayList<>(byId.values());
    }

    private List<VehicleFuelTypeResponse> distinctFuelTypes(List<VehicleModificationEntry> mods) {
        Map<String, VehicleFuelTypeResponse> byId = new LinkedHashMap<>();
        for (VehicleModificationEntry mod : mods) {
            String id = mod.getFuelTypeId();
            if (!StringUtils.hasText(id)) {
                continue;
            }
            byId.putIfAbsent(id, VehicleFuelTypeResponse.builder()
                    .id(id)
                    .name(mod.getFuelTypeName())
                    .dependentFields(List.of("engine_volume"))
                    .build());
        }
        return new ArrayList<>(byId.values());
    }

    private List<VehicleOptionResponse> distinctGears(List<VehicleModificationEntry> mods) {
        Map<String, VehicleOptionResponse> byId = new LinkedHashMap<>();
        for (VehicleModificationEntry mod : mods) {
            String id = mod.getGearId();
            if (!StringUtils.hasText(id)) {
                continue;
            }
            byId.putIfAbsent(id, VehicleOptionResponse.builder()
                    .id(id)
                    .name(mod.getGearName())
                    .build());
        }
        return new ArrayList<>(byId.values());
    }

    private List<VehicleOptionResponse> distinctTransmissions(List<VehicleModificationEntry> mods) {
        Map<String, VehicleOptionResponse> byId = new LinkedHashMap<>();
        for (VehicleModificationEntry mod : mods) {
            String id = mod.getTransmissionId();
            if (!StringUtils.hasText(id)) {
                continue;
            }
            byId.putIfAbsent(id, VehicleOptionResponse.builder()
                    .id(id)
                    .name(mod.getTransmissionName())
                    .build());
        }
        return new ArrayList<>(byId.values());
    }

    private VehicleGenerationResponse toGenerationResponse(VehicleGenerationEntry entry) {
        return VehicleGenerationResponse.builder()
                .id(entry.getId())
                .name(entry.getName())
                .yearsLabel(entry.getYearsLabel())
                .yearFrom(entry.getYearFrom())
                .yearTo(entry.getYearTo())
                .photoUrl(entry.getPhotoUrl())
                .thumbnailUrl(entry.getThumbnailUrl())
                .build();
    }

    private VehicleModificationResponse toModificationResponse(VehicleModificationEntry entry) {
        String liters = entry.getEngineCapacityLiters() != null
                ? formatLiters(entry.getEngineCapacityLiters())
                : null;
        String hp = entry.getPowerHp() != null ? entry.getPowerHp() + " a.g." : null;
        String label;
        if (liters != null && hp != null) {
            label = liters + " / " + hp;
        } else if (liters != null) {
            label = liters;
        } else if (hp != null) {
            label = hp;
        } else {
            label = entry.getOptionName() != null ? entry.getOptionName() : entry.getId();
        }

        return VehicleModificationResponse.builder()
                .id(entry.getId())
                .label(label)
                .optionName(entry.getOptionName())
                .generationId(entry.getGenerationId())
                .generationName(entry.getGenerationName())
                .categoryId(entry.getCategoryId())
                .categoryName(entry.getCategoryName())
                .fuelTypeId(entry.getFuelTypeId())
                .fuelTypeName(entry.getFuelTypeName())
                .fuelType(TurboAzFuelMapper.toPlatformFuelType(entry.getFuelTypeName())
                        .map(Enum::name)
                        .orElse(null))
                .gearId(entry.getGearId())
                .gearName(entry.getGearName())
                .transmissionId(entry.getTransmissionId())
                .transmissionName(entry.getTransmissionName())
                .transmission(TurboAzTransmissionMapper.toPlatformTransmission(entry.getTransmissionName())
                        .map(Enum::name)
                        .orElse(null))
                .engineCapacityLiters(entry.getEngineCapacityLiters())
                .engineVolumeCc(entry.getEngineVolumeCc())
                .powerHp(entry.getPowerHp())
                .seats(entry.getSeats())
                .doors(entry.getDoors())
                .build();
    }

    private static String formatLiters(double liters) {
        if (Math.abs(liters - Math.rint(liters)) < 0.05) {
            return String.format(Locale.ROOT, "%.0f l", liters);
        }
        return String.format(Locale.ROOT, "%.1f l", liters);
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
            return IntStream.rangeClosed(from, to).boxed().toList();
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
                .generations(List.of())
                .fuelTypes(List.of())
                .gears(List.of())
                .transmissions(List.of())
                .modifications(List.of())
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
        Map<String, VehicleVariantEntry> deduped = new LinkedHashMap<>();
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
                .gears(toOptions(catalog.getGears()))
                .markets(toOptions(catalog.getMarkets()))
                .extras(toOptions(catalog.getExtras()))
                .seats(toOptions(catalog.getSeats()))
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
