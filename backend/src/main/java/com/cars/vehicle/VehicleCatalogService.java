package com.cars.vehicle;

import com.cars.vehicle.catalog.VehicleCategory;
import com.cars.vehicle.catalog.VehicleCategoryRepository;
import com.cars.vehicle.catalog.VehicleGeneration;
import com.cars.vehicle.catalog.VehicleGenerationRepository;
import com.cars.vehicle.catalog.VehicleMake;
import com.cars.vehicle.catalog.VehicleMakeRepository;
import com.cars.vehicle.catalog.VehicleModel;
import com.cars.vehicle.catalog.VehicleModelGroup;
import com.cars.vehicle.catalog.VehicleModelGroupRepository;
import com.cars.vehicle.catalog.VehicleModelRepository;
import com.cars.vehicle.catalog.VehicleModification;
import com.cars.vehicle.catalog.VehicleModificationRepository;
import com.cars.vehicle.catalog.VehicleReferenceOption;
import com.cars.vehicle.catalog.VehicleReferenceOptionRepository;
import com.cars.vehicle.catalog.VehicleReferenceOptionType;
import com.cars.vehicle.dto.ListingCatalogDisplay;
import com.cars.vehicle.dto.VehicleColorResponse;
import com.cars.vehicle.dto.VehicleFuelTypeResponse;
import com.cars.vehicle.dto.VehicleGenerationResponse;
import com.cars.vehicle.dto.VehicleMakeResponse;
import com.cars.vehicle.dto.VehicleMakesGroupedResponse;
import com.cars.vehicle.dto.VehicleMetaResponse;
import com.cars.vehicle.dto.VehicleModificationResponse;
import com.cars.vehicle.dto.VehicleModelProfileResponse;
import com.cars.vehicle.dto.VehicleModelGroupResponse;
import com.cars.vehicle.dto.VehicleModelResponse;
import com.cars.vehicle.dto.VehiclePickerModelResponse;
import com.cars.vehicle.dto.VehicleOptionResponse;
import com.cars.vehicle.dto.VehicleVariantResponse;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.io.InputStream;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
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
    private final ExternalCatalogCategoryClient externalCatalogCategoryClient;
    private final ExternalCatalogVariantClient externalCatalogVariantClient;
    private final ExternalCatalogPropertiesClient externalCatalogPropertiesClient;
    private final ExternalCatalogMakeModelsClient externalCatalogMakeModelsClient;
    private final VehiclePickerSuggestions vehiclePickerSuggestions;
    private final VehicleMakeRepository vehicleMakeRepository;
    private final VehicleModelGroupRepository vehicleModelGroupRepository;
    private final VehicleModelRepository vehicleModelRepository;
    private final VehicleGenerationRepository vehicleGenerationRepository;
    private final VehicleModificationRepository vehicleModificationRepository;
    private final VehicleCategoryRepository vehicleCategoryRepository;
    private final VehicleReferenceOptionRepository vehicleReferenceOptionRepository;

    /** Fallback when AWS is off: {@code catalog/photos/…} → /media/files/catalog/photos/… */
    @Value("${app.media.local.public-url:http://localhost:8080/media/files}")
    private String mediaPublicUrl;

    @Value("${app.aws.enabled:false}")
    private boolean awsEnabled;

    @Value("${app.aws.s3.bucket-name:}")
    private String s3BucketName;

    @Value("${app.aws.region:}")
    private String awsRegion;

    /**
     * Optional CDN/base override for catalog assets.
     * Empty + AWS on → {@code https://{bucket}.s3.{region}.amazonaws.com/uploads}
     */
    @Value("${app.media.catalog.public-base-url:}")
    private String catalogPublicBaseUrl;

    @Getter
    private VehicleCatalogFile catalog;

    private Map<String, VehicleMakeEntry> makesById = Map.of();
    private Map<String, VehicleModelSpecEntry> modelSpecsByKey = Map.of();
    private Set<String> popularMakeIds = Set.of();

    /** DB-sourced per-make generation trees, lazily populated; cleared wholesale on admin writes. */
    private final Map<String, Optional<VehicleGenerationsFile>> generationsCache = new ConcurrentHashMap<>();

    @PostConstruct
    void loadCatalog() throws IOException {
        VehicleCatalogFile jsonCatalog = loadCatalogFromClasspath();
        VehicleCatalogFile dbCatalog = loadCatalogFromDatabase(jsonCatalog);
        catalog = dbCatalog != null ? dbCatalog : jsonCatalog;
        applyCatalogIndexes();

        VehicleCatalogFile live = externalCatalogPropertiesClient.fetchCatalog();
        if (live != null && live.getMakes() != null && !live.getMakes().isEmpty()) {
            catalog = live;
            applyCatalogIndexes();
        }

        log.info(
                "Vehicle catalog ready: {} makes, {} model specs, source={}",
                makesById.size(),
                modelSpecsByKey.size(),
                catalog.getSource()
        );
    }

    /**
     * Reloads the eager catalog indexes (makes/models/categories/reference-options) and clears
     * the per-make generations cache. Called by the admin catalog service after any write so
     * public endpoints see the change immediately.
     */
    public synchronized void refreshCache() {
        generationsCache.clear();
        try {
            loadCatalog();
        } catch (IOException ex) {
            log.error("Failed to refresh vehicle catalog cache", ex);
        }
    }

    private VehicleCatalogFile loadCatalogFromClasspath() throws IOException {
        ClassPathResource resource = new ClassPathResource("data/vehicle-catalog.json");
        try (InputStream in = resource.getInputStream()) {
            return objectMapper.readValue(in, VehicleCatalogFile.class);
        }
    }

    /**
     * Builds the same {@link VehicleCatalogFile} shape the rest of this service already knows
     * how to process, but sourced from the admin-managed DB tables. Returns null when the DB
     * has no makes yet (pre-backfill), so callers fall back to the classpath JSON untouched.
     * years/engineVolumes stay JSON-sourced — they're plain filter option lists, out of the
     * make/model/generation/modification admin-CRUD scope.
     */
    private VehicleCatalogFile loadCatalogFromDatabase(VehicleCatalogFile jsonFallback) {
        List<VehicleMake> dbMakes = vehicleMakeRepository.findAll();
        if (dbMakes.isEmpty()) {
            return null;
        }
        List<VehicleModelGroup> dbGroups = vehicleModelGroupRepository.findAllByOrderByPopularDescSortOrderAscNameAsc();
        List<VehicleModel> dbModels = vehicleModelRepository.findAllByOrderByPopularDescSortOrderAscNameAsc();
        List<VehicleCategory> dbCategories = vehicleCategoryRepository.findAll();
        List<VehicleReferenceOption> dbOptions = vehicleReferenceOptionRepository.findAll();

        Map<Long, List<VehicleModelGroup>> groupsByMakeId = dbGroups.stream()
                .collect(Collectors.groupingBy(g -> g.getMake().getId()));
        Map<Long, List<VehicleModel>> modelsByMakeId = dbModels.stream()
                .collect(Collectors.groupingBy(m -> m.getMake().getId()));
        Map<Long, List<VehicleModel>> modelsByGroupId = dbModels.stream()
                .filter(m -> m.getModelGroup() != null)
                .collect(Collectors.groupingBy(m -> m.getModelGroup().getId()));

        VehicleCatalogFile file = new VehicleCatalogFile();
        file.setVersion(1);
        file.setSource("db");
        file.setFetchedAt(Instant.now().toString());
        file.setPopularMakeIds(dbMakes.stream()
                .filter(m -> Boolean.TRUE.equals(m.getPopular()))
                .sorted(Comparator.comparing(
                        m -> m.getSortOrder() == null ? 0 : m.getSortOrder()))
                .map(m -> publicId(m.getLegacySourceId(), m.getId()))
                .toList());

        List<VehicleMakeEntry> makeEntries = new ArrayList<>();
        for (VehicleMake dbMake : dbMakes) {
            VehicleMakeEntry makeEntry = new VehicleMakeEntry();
            makeEntry.setId(publicId(dbMake.getLegacySourceId(), dbMake.getId()));
            makeEntry.setName(dbMake.getName());
            makeEntry.setLogoUrl(dbMake.getLogoUrl());
            makeEntry.setAdCount(dbMake.getAdCount() == null ? 0 : dbMake.getAdCount());

            List<VehicleModelGroupEntry> groupEntries = new ArrayList<>();
            for (VehicleModelGroup dbGroup : groupsByMakeId.getOrDefault(dbMake.getId(), List.of())) {
                VehicleModelGroupEntry groupEntry = new VehicleModelGroupEntry();
                groupEntry.setId(publicId(dbGroup.getLegacySourceId(), dbGroup.getId()));
                groupEntry.setName(dbGroup.getName());
                groupEntry.setModels(toModelEntries(modelsByGroupId.getOrDefault(dbGroup.getId(), List.of())));
                groupEntry.setPopular(Boolean.TRUE.equals(dbGroup.getPopular()));
                groupEntry.setSortOrder(dbGroup.getSortOrder() == null ? 0 : dbGroup.getSortOrder());
                groupEntries.add(groupEntry);
            }

            List<VehicleModel> ungrouped = modelsByMakeId.getOrDefault(dbMake.getId(), List.of()).stream()
                    .filter(m -> m.getModelGroup() == null)
                    .toList();
            makeEntry.setModels(toModelEntries(ungrouped));

            // The source JSON always wraps every model in a modelGroup — real ones for grouped
            // models, and a blank id/name pseudo-group for ungrouped ones. Several existing
            // algorithms (e.g. the picker-models cascade) only ever read modelGroups, and
            // flatten a pseudo-group's *entire* model list inline at that group's position —
            // so a popular ungrouped model (e.g. BMW X5) needs its OWN single-model
            // pseudo-group to be individually rankable; lumping it into one big pseudo-group
            // with everything else would drag ~170 unrelated ungrouped models along with it.
            List<VehicleModel> popularUngrouped = ungrouped.stream()
                    .filter(m -> Boolean.TRUE.equals(m.getPopular()))
                    .toList();
            List<VehicleModel> restUngrouped = ungrouped.stream()
                    .filter(m -> !Boolean.TRUE.equals(m.getPopular()))
                    .toList();
            for (VehicleModel model : popularUngrouped) {
                VehicleModelGroupEntry soloGroup = new VehicleModelGroupEntry();
                soloGroup.setModels(toModelEntries(List.of(model)));
                soloGroup.setPopular(true);
                soloGroup.setSortOrder(model.getSortOrder() == null ? 0 : model.getSortOrder());
                groupEntries.add(soloGroup);
            }
            if (!restUngrouped.isEmpty()) {
                VehicleModelGroupEntry pseudoGroup = new VehicleModelGroupEntry();
                pseudoGroup.setModels(toModelEntries(restUngrouped));
                groupEntries.add(pseudoGroup);
            }
            // groupsByMakeId/modelsByMakeId already arrive popular-first from the repository
            // query below, so this only has to interleave the new solo pseudo-groups into
            // their correct rank among the (already-sorted) real groups — stable sort leaves
            // everything else exactly as it was.
            groupEntries.sort(Comparator
                    .comparing((VehicleModelGroupEntry g) -> !g.isPopular())
                    .thenComparingInt(VehicleModelGroupEntry::getSortOrder));
            makeEntry.setModelGroups(groupEntries);

            makeEntries.add(makeEntry);
        }
        file.setMakes(makeEntries);

        file.setCategories(dbCategories.stream().map(c -> {
            VehicleOptionEntry e = new VehicleOptionEntry();
            e.setId(publicId(c.getLegacySourceId(), c.getId()));
            e.setName(c.getName());
            return e;
        }).toList());

        file.setColors(optionsOfType(dbOptions, VehicleReferenceOptionType.COLOR).stream().map(o -> {
            VehicleColorEntry e = new VehicleColorEntry();
            e.setId(publicId(o.getLegacySourceId(), o.getId()));
            e.setName(o.getName());
            e.setHex(o.getHex());
            return e;
        }).toList());

        file.setFuelTypes(optionsOfType(dbOptions, VehicleReferenceOptionType.FUEL_TYPE).stream().map(o -> {
            VehicleFuelTypeEntry e = new VehicleFuelTypeEntry();
            e.setId(publicId(o.getLegacySourceId(), o.getId()));
            e.setName(o.getName());
            e.setDependentFields(fromJsonStringList(o.getDependentFields()));
            return e;
        }).toList());

        file.setTransmissions(toOptionEntries(optionsOfType(dbOptions, VehicleReferenceOptionType.TRANSMISSION)));
        file.setGears(toOptionEntries(optionsOfType(dbOptions, VehicleReferenceOptionType.GEAR)));
        file.setMarkets(toOptionEntries(optionsOfType(dbOptions, VehicleReferenceOptionType.MARKET)));
        file.setExtras(toOptionEntries(optionsOfType(dbOptions, VehicleReferenceOptionType.EXTRA)));
        file.setSeats(toOptionEntries(optionsOfType(dbOptions, VehicleReferenceOptionType.SEAT_OPTION)));

        file.setYears(jsonFallback != null && jsonFallback.getYears() != null ? jsonFallback.getYears() : List.of());
        file.setEngineVolumes(jsonFallback != null && jsonFallback.getEngineVolumes() != null
                ? jsonFallback.getEngineVolumes() : List.of());

        return file;
    }

    private static List<VehicleModelEntry> toModelEntries(List<VehicleModel> models) {
        return models.stream().map(m -> {
            VehicleModelEntry e = new VehicleModelEntry();
            e.setId(publicId(m.getLegacySourceId(), m.getId()));
            e.setName(m.getName());
            e.setPopular(Boolean.TRUE.equals(m.getPopular()));
            e.setSortOrder(m.getSortOrder() == null ? 0 : m.getSortOrder());
            return e;
        }).toList();
    }

    private static List<VehicleReferenceOption> optionsOfType(
            List<VehicleReferenceOption> options,
            VehicleReferenceOptionType type
    ) {
        return options.stream().filter(o -> o.getOptionType() == type).toList();
    }

    private static List<VehicleOptionEntry> toOptionEntries(List<VehicleReferenceOption> options) {
        return options.stream().map(o -> {
            VehicleOptionEntry e = new VehicleOptionEntry();
            e.setId(publicId(o.getLegacySourceId(), o.getId()));
            e.setName(o.getName());
            return e;
        }).toList();
    }

    private List<String> fromJsonStringList(String json) {
        if (!StringUtils.hasText(json)) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>() {
            });
        } catch (IOException ex) {
            return List.of();
        }
    }

    /** Preserves legacy scrape IDs for backward compatibility with existing car listings/URLs. */
    private static String publicId(String legacySourceId, Long dbId) {
        return StringUtils.hasText(legacySourceId) ? legacySourceId : String.valueOf(dbId);
    }

    /**
     * A generation's API id: its own public_id when it shares the source id with another
     * generation of the same model (K2, "32-2024"), otherwise the source id as before.
     */
    static String generationPublicId(com.cars.vehicle.catalog.VehicleGeneration generation) {
        return StringUtils.hasText(generation.getPublicId())
                ? generation.getPublicId()
                : publicId(generation.getLegacySourceId(), generation.getId());
    }

    /**
     * K2 twins (two generations of a model with the same source id, e.g. Tiida "II (C12)" and
     * "II (China Market)") share their modifications on the source — it lists the same ones under
     * both. A modification row can hang under only one generation, so the twin left without any
     * shows its sibling's, re-pointed at its own id; otherwise it would offer nothing to pick.
     */
    static void shareModificationsBetweenSourceTwins(
            List<com.cars.vehicle.catalog.VehicleGeneration> gens,
            List<VehicleGenerationEntry> entries
    ) {
        Map<String, List<Integer>> bySourceId = new LinkedHashMap<>();
        for (int i = 0; i < gens.size(); i++) {
            String source = gens.get(i).getLegacySourceId();
            if (StringUtils.hasText(source)) {
                bySourceId.computeIfAbsent(source, k -> new ArrayList<>()).add(i);
            }
        }
        for (List<Integer> twins : bySourceId.values()) {
            if (twins.size() < 2) {
                continue;
            }
            VehicleGenerationEntry donor = twins.stream().map(entries::get)
                    .filter(e -> e.getCategories() != null && !e.getCategories().isEmpty())
                    .findFirst().orElse(null);
            if (donor == null) {
                continue;
            }
            for (int i : twins) {
                VehicleGenerationEntry twin = entries.get(i);
                if (twin == donor || (twin.getCategories() != null && !twin.getCategories().isEmpty())
                        || (twin.getSharedModifications() != null && !twin.getSharedModifications().isEmpty())) {
                    continue; // has its own, or the source's exact list (V121) — no guessing from the sibling
                }
                List<VehicleGenerationCategoryEntry> copies = new ArrayList<>();
                for (VehicleGenerationCategoryEntry c : donor.getCategories()) {
                    VehicleGenerationCategoryEntry copy = new VehicleGenerationCategoryEntry();
                    copy.setId(c.getId());
                    copy.setName(c.getName());
                    copy.setIcon(c.getIcon());
                    List<VehicleModificationEntry> mods = new ArrayList<>();
                    for (VehicleModificationEntry m : c.getModifications() == null ? List.<VehicleModificationEntry>of() : c.getModifications()) {
                        VehicleModificationEntry mc = objectMapperCopy(m);
                        mc.setGenerationId(twin.getId());
                        mc.setGenerationName(twin.getName());
                        mods.add(mc);
                    }
                    copy.setModifications(mods);
                    copies.add(copy);
                }
                twin.setCategories(copies);
            }
        }
    }

    /**
     * The source lists some modifications under both variants of a split generation (same source id),
     * each with its own years (V121, Ford Granada «I» / «I (US)»). The row hangs under one variant; the
     * other carries {@code sharedModifications}. Each listed one is shown under that variant as well —
     * same id (listings keep resolving), this generation's id and name, the years listed here — in the
     * body it belongs to. Before 2026-11-21 these were offered under one variant only: Granada «I» lost
     * its 1972–1974 sedan.
     */
    static void applySharedModifications(List<VehicleGenerationEntry> entries) {
        if (entries == null) {
            return;
        }
        Map<String, VehicleModificationEntry> byId = new HashMap<>();
        Map<String, VehicleGenerationCategoryEntry> categoryOf = new HashMap<>();
        for (VehicleGenerationEntry g : entries) {
            for (VehicleGenerationCategoryEntry c : g.getCategories() == null ? List.<VehicleGenerationCategoryEntry>of() : g.getCategories()) {
                for (VehicleModificationEntry m : c.getModifications() == null ? List.<VehicleModificationEntry>of() : c.getModifications()) {
                    if (m.getId() != null && !byId.containsKey(m.getId())) {
                        byId.put(m.getId(), m);
                        categoryOf.put(m.getId(), c);
                    }
                }
            }
        }
        for (VehicleGenerationEntry g : entries) {
            if (g.getSharedModifications() == null || g.getSharedModifications().isEmpty()) {
                continue;
            }
            List<VehicleGenerationCategoryEntry> cats = g.getCategories() == null
                    ? new ArrayList<>() : new ArrayList<>(g.getCategories());
            for (VehicleSharedModificationEntry shared : g.getSharedModifications()) {
                VehicleModificationEntry source = byId.get(shared.getId());
                if (source == null) {
                    log.warn("Generation {} lists shared modification {} that no sibling has — skipped", g.getId(), shared.getId());
                    continue;
                }
                if (source.getGenerationId() != null && source.getGenerationId().equals(g.getId())) {
                    continue; // already its own
                }
                VehicleGenerationCategoryEntry sourceCat = categoryOf.get(shared.getId());
                VehicleGenerationCategoryEntry target = cats.stream()
                        .filter(c -> java.util.Objects.equals(c.getId(), sourceCat.getId()))
                        .findFirst().orElse(null);
                if (target == null) {
                    target = new VehicleGenerationCategoryEntry();
                    target.setId(sourceCat.getId());
                    target.setName(sourceCat.getName());
                    target.setIcon(sourceCat.getIcon());
                    target.setModifications(new ArrayList<>());
                    cats.add(target);
                } else if (!(target.getModifications() instanceof ArrayList)) {
                    target.setModifications(new ArrayList<>(target.getModifications() == null ? List.of() : target.getModifications()));
                }
                VehicleModificationEntry copy = objectMapperCopy(source);
                copy.setGenerationId(g.getId());
                copy.setGenerationName(g.getName());
                copy.setOfferedYears(shared.getOfferedYears());
                target.getModifications().add(copy);
            }
            g.setCategories(cats);
        }
    }

    static List<VehicleSharedModificationEntry> toSharedEntries(List<Map<String, Object>> stored) {
        if (stored == null || stored.isEmpty()) {
            return null;
        }
        return stored.stream().map(m -> COPY_MAPPER.convertValue(m, VehicleSharedModificationEntry.class)).toList();
    }

    private static final com.fasterxml.jackson.databind.ObjectMapper COPY_MAPPER = new com.fasterxml.jackson.databind.ObjectMapper();

    private static VehicleModificationEntry objectMapperCopy(VehicleModificationEntry m) {
        return COPY_MAPPER.convertValue(m, VehicleModificationEntry.class);
    }

    /**
     * Same rule for generations read from the classpath JSON (no DB row to carry a public_id):
     * the first generation with a source id keeps it, a later one in the same model becomes
     * "<id>-<yearFrom>", and its modifications point at that id. Without this the two shared one
     * id and the picker mixed their modifications (K50 2020 offered PHEV).
     */
    static void disambiguateDuplicateGenerationIds(VehicleModelGenerationsEntry model) {
        if (model == null || model.getGenerations() == null) {
            return;
        }
        Set<String> taken = new HashSet<>();
        for (VehicleGenerationEntry g : model.getGenerations()) {
            if (StringUtils.hasText(g.getId())) {
                taken.add(g.getId());
            }
        }
        Set<String> seen = new HashSet<>();
        for (VehicleGenerationEntry g : model.getGenerations()) {
            String id = g.getId();
            if (!StringUtils.hasText(id) || seen.add(id)) {
                continue;
            }
            String base = id + "-" + (g.getYearFrom() != null ? g.getYearFrom() : "2");
            String unique = base;
            for (int n = 2; taken.contains(unique); n++) {
                unique = base + "-" + n;
            }
            taken.add(unique);
            g.setId(unique);
            final String assigned = unique;
            if (g.getCategories() != null) {
                for (VehicleGenerationCategoryEntry c : g.getCategories()) {
                    if (c.getModifications() != null) {
                        c.getModifications().forEach(m -> m.setGenerationId(assigned));
                    }
                }
            }
        }
    }

    private void applyCatalogIndexes() {
        makesById = catalog.getMakes().stream()
                .collect(Collectors.toUnmodifiableMap(VehicleMakeEntry::getId, m -> m));
        popularMakeIds = catalog.getPopularMakeIds() == null
                ? Set.of()
                : new HashSet<>(catalog.getPopularMakeIds());
        modelSpecsByKey = loadModelSpecs();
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
                .map(this::toModelResponse)
                .toList();
    }

    public List<VehiclePickerModelResponse> pickerModelsForMake(String makeId, String query) {
        VehicleMakeEntry make = makesById.get(makeId);
        if (make == null) {
            return List.of();
        }
        String q = normalizeQuery(query);
        Set<String> suggestedNames = vehiclePickerSuggestions.suggestedNames(makeId);
        Map<String, String> groupIdByName = groupIdByName(make);

        List<VehiclePickerModelResponse> items = new ArrayList<>();
        List<ExternalCatalogMakeModelsClient.PickerModelRef> fromExternal = externalCatalogMakeModelsClient.fetchPickerModels(makeId);
        if (!fromExternal.isEmpty()) {
            for (ExternalCatalogMakeModelsClient.PickerModelRef ref : fromExternal) {
                items.add(toPickerModel(ref, groupIdByName, suggestedNames));
            }
        } else {
            // Already popular-first, DB-sorted (vehicle_models/vehicle_model_groups.popular +
            // sort_order, see V76/V77) — pickerModelsFromCatalog() below just carries that
            // order through, no separate sort step needed here.
            items.addAll(pickerModelsFromCatalog(make, groupIdByName, suggestedNames));
        }

        if (suggestedNames.isEmpty()) {
            assignDefaultSuggestions(items);
        }

        // A model inside a named group is offered only as the group (as on the source's posting
        // form), so before 2026-11-16 «C 300» or BMW «320» found nothing. Now the group carries its
        // members (mobile searches locally) and a search finds it through them, naming the match.
        Map<String, List<String>> memberNames = memberNamesByGroupName(make);
        for (VehiclePickerModelResponse item : items) {
            if (item.isSeries()) {
                item.setMemberModels(memberNames.getOrDefault(item.getName(), List.of()));
            }
        }
        if (q.isEmpty()) {
            return items;
        }
        List<VehiclePickerModelResponse> found = new ArrayList<>();
        for (VehiclePickerModelResponse item : items) {
            if (normalizeLabel(item.getName()).contains(q)) {
                found.add(item);
                continue;
            }
            if (!item.isSeries()) {
                continue;
            }
            memberNames.getOrDefault(item.getName(), List.of()).stream()
                    .filter(name -> normalizeLabel(name).contains(q))
                    .findFirst()
                    .ifPresent(name -> {
                        item.setMatchedModel(name);
                        found.add(item);
                    });
        }
        return found;
    }

    private static Map<String, List<String>> memberNamesByGroupName(VehicleMakeEntry make) {
        Map<String, List<String>> byName = new LinkedHashMap<>();
        if (make.getModelGroups() == null) {
            return byName;
        }
        for (VehicleModelGroupEntry group : make.getModelGroups()) {
            if (StringUtils.hasText(group.getName()) && group.getModels() != null) {
                List<String> names = byName.computeIfAbsent(group.getName(), k -> new ArrayList<>());
                group.getModels().forEach(model -> names.add(model.getName()));
            }
        }
        return byName;
    }

    private static Map<String, String> groupIdByName(VehicleMakeEntry make) {
        Map<String, String> byName = new LinkedHashMap<>();
        if (make.getModelGroups() == null) {
            return byName;
        }
        for (VehicleModelGroupEntry group : make.getModelGroups()) {
            if (StringUtils.hasText(group.getName()) && StringUtils.hasText(group.getId())) {
                byName.putIfAbsent(group.getName(), group.getId());
            }
        }
        return byName;
    }

    private VehiclePickerModelResponse toPickerModel(
            ExternalCatalogMakeModelsClient.PickerModelRef ref,
            Map<String, String> groupIdByName,
            Set<String> suggestedNames
    ) {
        if (!StringUtils.hasText(ref.id())) {
            String groupId = groupIdByName.get(ref.text());
            return VehiclePickerModelResponse.builder()
                    .id(groupId != null ? groupPickerId(groupId) : slugPickerId(ref.text()))
                    .name(ref.text())
                    .series(true)
                    .suggested(isSuggested(ref.text(), suggestedNames, true))
                    .build();
        }
        return VehiclePickerModelResponse.builder()
                .id(ref.id())
                .name(ref.text())
                .series(false)
                .suggested(isSuggested(ref.text(), suggestedNames, false))
                .build();
    }

    private List<VehiclePickerModelResponse> pickerModelsFromCatalog(
            VehicleMakeEntry make,
            Map<String, String> groupIdByName,
            Set<String> suggestedNames
    ) {
        List<VehiclePickerModelResponse> items = new ArrayList<>();
        if (make.getModelGroups() != null) {
            for (VehicleModelGroupEntry group : make.getModelGroups()) {
                if (!StringUtils.hasText(group.getName()) || !StringUtils.hasText(group.getId())) {
                    for (VehicleModelEntry model : group.getModels()) {
                        items.add(VehiclePickerModelResponse.builder()
                                .id(model.getId())
                                .name(model.getName())
                                .series(false)
                                // Curated-popular models (V77) must show up in the picker's
                                // default "suggested only" view too, not just win the DB sort
                                // above — otherwise they're still stuck behind "show all".
                                .suggested(model.isPopular() || isSuggested(model.getName(), suggestedNames, false))
                                .build());
                    }
                    continue;
                }
                items.add(VehiclePickerModelResponse.builder()
                        .id(groupPickerId(group.getId()))
                        .name(group.getName())
                        .series(true)
                        .suggested(group.isPopular() || isSuggested(group.getName(), suggestedNames, true))
                        .build());
            }
        }
        return items;
    }

    private static boolean isSuggested(String name, Set<String> suggestedNames, boolean series) {
        if (!suggestedNames.isEmpty()) {
            return suggestedNames.contains(name);
        }
        return false;
    }

    private static void assignDefaultSuggestions(List<VehiclePickerModelResponse> items) {
        int assigned = 0;
        for (VehiclePickerModelResponse item : items) {
            if (assigned >= 20) {
                break;
            }
            if (item.isSeries()) {
                item.setSuggested(true);
                assigned++;
            }
        }
    }

    public static String groupPickerId(String groupId) {
        return "group-" + groupId;
    }

    public static boolean isGroupPickerId(String modelId) {
        return StringUtils.hasText(modelId) && modelId.startsWith("group-");
    }

    public static String groupIdFromPickerId(String modelId) {
        return modelId.substring("group-".length());
    }

    private static String slugPickerId(String name) {
        return "group-name-" + name.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-");
    }

    public List<VehicleModelGroupResponse> modelGroupsForMake(String makeId, String query) {
        VehicleMakeEntry make = makesById.get(makeId);
        if (make == null) {
            return List.of();
        }
        String q = normalizeQuery(query);

        List<VehicleModelGroupEntry> groups = make.getModelGroups();
        if (groups == null || groups.isEmpty()) {
            List<VehicleModelResponse> flat = make.getModels().stream()
                    .filter(m -> q.isEmpty() || m.getName().toLowerCase(Locale.ROOT).contains(q))
                    .map(this::toModelResponse)
                    .toList();
            if (flat.isEmpty()) {
                return List.of();
            }
            return List.of(VehicleModelGroupResponse.builder()
                    .id(null)
                    .name(null)
                    .models(flat)
                    .build());
        }

        List<VehicleModelGroupResponse> results = new ArrayList<>();
        for (VehicleModelGroupEntry group : groups) {
            boolean groupMatches = groupNameMatchesQuery(group.getName(), q);
            List<VehicleModelResponse> models = (group.getModels() == null ? List.<VehicleModelEntry>of() : group.getModels())
                    .stream()
                    .filter(m -> groupMatches || modelNameMatchesQuery(m.getName(), q))
                    .map(this::toModelResponse)
                    .toList();
            if (models.isEmpty()) {
                continue;
            }
            results.add(VehicleModelGroupResponse.builder()
                    .id(group.getId())
                    .name(group.getName())
                    .models(models)
                    .build());
        }
        return results;
    }

    private static boolean groupNameMatchesQuery(String groupName, String q) {
        if (q.isEmpty() || !StringUtils.hasText(groupName)) {
            return false;
        }
        return normalizeLabel(groupName).contains(q);
    }

    private static boolean modelNameMatchesQuery(String modelName, String q) {
        if (q.isEmpty()) {
            return true;
        }
        return StringUtils.hasText(modelName) && normalizeLabel(modelName).contains(q);
    }

    private static String normalizeLabel(String value) {
        return value.trim().toLowerCase(Locale.ROOT).replace('-', ' ').replaceAll("\\s+", " ");
    }

    private VehicleModelResponse toModelResponse(VehicleModelEntry entry) {
        return VehicleModelResponse.builder().id(entry.getId()).name(entry.getName()).build();
    }

    public VehicleModelProfileResponse modelProfile(String makeId, String modelId, VehicleProfileFilter filter) {
        if (!StringUtils.hasText(makeId) || !StringUtils.hasText(modelId)) {
            return emptyProfile(makeId, modelId);
        }

        if (isGroupPickerId(modelId)) {
            return buildGroupProfile(makeId, modelId, filter);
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
        List<VehicleModificationEntry> allMods = supplementModificationsFromSpecs(
                makeId,
                modelId,
                collectModifications(modelEntry.getGenerations()),
                modelEntry.getGenerations()
        );

        List<Integer> years = computeYears(modelEntry.getGenerations());
        List<VehicleGenerationEntry> generationPool = filterGenerationsByYear(
                modelEntry.getGenerations(),
                f.getYear()
        );

        String chosenCategoryId = resolveCategoryId(allMods, f.getCategoryId(), f.getCategoryName());
        List<VehicleGenerationResponse> generationResponses = filterGenerationsByCategory(
                generationPool, allMods, f.getYear(), f.getCategoryId(), f.getCategoryName()).stream()
                .map(g -> toGenerationResponse(g, chosenCategoryId))
                .toList();

        List<VehicleModificationEntry> afterGeneration = filterModsByGeneration(allMods, f.getGenerationId());
        if (f.getYear() != null && !StringUtils.hasText(f.getGenerationId())) {
            afterGeneration = filterModsByGenerations(allMods, generationPool);
        }
        afterGeneration = filterModsByOfferedYear(afterGeneration, f.getYear());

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
            seatSet.addAll(seatsOptions(mod));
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

        ExternalCatalogVariantClient.ModelProfile live = externalCatalogVariantClient.fetchModelProfile(makeId, modelId);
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

    private VehicleModelProfileResponse buildGroupProfile(
            String makeId,
            String groupModelId,
            VehicleProfileFilter filter
    ) {
        VehicleModelGroupEntry group = resolveGroup(makeId, groupModelId, filter);
        if (group == null) {
            return emptyProfile(makeId, groupModelId);
        }

        Map<String, VehicleGenerationEntry> generationsById = new LinkedHashMap<>();
        for (VehicleModelEntry model : group.getModels()) {
            VehicleModelGenerationsEntry entry = findModelGenerations(makeId, model.getId());
            if (entry == null || entry.getGenerations() == null) {
                continue;
            }
            mergeGenerationsById(generationsById, entry.getGenerations());
        }

        if (generationsById.isEmpty()) {
            for (VehicleModelEntry model : group.getModels()) {
                VehicleModelProfileResponse legacy = buildLegacyProfile(makeId, model.getId(), model.getName());
                if (!legacy.getYears().isEmpty() || !legacy.getCategories().isEmpty()) {
                    return VehicleModelProfileResponse.builder()
                            .makeId(makeId)
                            .modelId(groupModelId)
                            .years(legacy.getYears())
                            .seats(legacy.getSeats())
                            .doors(legacy.getDoors())
                            .categories(legacy.getCategories())
                            .variants(legacy.getVariants())
                            .generations(List.of())
                            .fuelTypes(List.of())
                            .gears(List.of())
                            .transmissions(List.of())
                            .modifications(List.of())
                            .build();
                }
            }
            return emptyProfile(makeId, groupModelId);
        }

        VehicleModelGenerationsEntry synthetic = new VehicleModelGenerationsEntry();
        synthetic.setModelId(groupModelId);
        synthetic.setGenerations(new ArrayList<>(generationsById.values()));
        return buildCascadeProfile(makeId, groupModelId, synthetic, filter);
    }

    private static void mergeGenerationsById(
            Map<String, VehicleGenerationEntry> generationsById,
            List<VehicleGenerationEntry> fromModel
    ) {
        for (VehicleGenerationEntry generation : fromModel) {
            if (!StringUtils.hasText(generation.getId())) {
                continue;
            }
            VehicleGenerationEntry existing = generationsById.get(generation.getId());
            if (existing == null) {
                generationsById.put(generation.getId(), copyGeneration(generation));
            } else {
                mergeGenerationCategories(existing, generation);
            }
        }
    }

    private static VehicleGenerationEntry copyGeneration(VehicleGenerationEntry source) {
        VehicleGenerationEntry copy = new VehicleGenerationEntry();
        copy.setId(source.getId());
        copy.setName(source.getName());
        copy.setYearsLabel(source.getYearsLabel());
        copy.setYearFrom(source.getYearFrom());
        copy.setYearTo(source.getYearTo());
        copy.setOfferedYears(source.getOfferedYears());
        copy.setYearsLabelByCategory(source.getYearsLabelByCategory());
        copy.setNameByCategory(source.getNameByCategory());
        copy.setSharedModifications(source.getSharedModifications());
        copy.setPhotoUrl(source.getPhotoUrl());
        copy.setThumbnailUrl(source.getThumbnailUrl());
        if (source.getCategories() == null) {
            return copy;
        }
        List<VehicleGenerationCategoryEntry> categories = new ArrayList<>();
        for (VehicleGenerationCategoryEntry category : source.getCategories()) {
            categories.add(copyCategory(category));
        }
        copy.setCategories(categories);
        return copy;
    }

    private static VehicleGenerationCategoryEntry copyCategory(VehicleGenerationCategoryEntry source) {
        VehicleGenerationCategoryEntry copy = new VehicleGenerationCategoryEntry();
        copy.setId(source.getId());
        copy.setName(source.getName());
        copy.setIcon(source.getIcon());
        if (source.getModifications() != null) {
            copy.setModifications(new ArrayList<>(source.getModifications()));
        }
        return copy;
    }

    private static void mergeGenerationCategories(
            VehicleGenerationEntry target,
            VehicleGenerationEntry source
    ) {
        if (source.getCategories() == null || source.getCategories().isEmpty()) {
            return;
        }
        if (target.getCategories() == null) {
            target.setCategories(new ArrayList<>());
        }
        Map<String, VehicleGenerationCategoryEntry> byId = new LinkedHashMap<>();
        for (VehicleGenerationCategoryEntry category : target.getCategories()) {
            if (StringUtils.hasText(category.getId())) {
                byId.put(category.getId(), category);
            }
        }
        for (VehicleGenerationCategoryEntry category : source.getCategories()) {
            if (!StringUtils.hasText(category.getId())) {
                target.getCategories().add(copyCategory(category));
                continue;
            }
            VehicleGenerationCategoryEntry existing = byId.get(category.getId());
            if (existing == null) {
                VehicleGenerationCategoryEntry copy = copyCategory(category);
                target.getCategories().add(copy);
                byId.put(category.getId(), copy);
            } else {
                mergeCategoryModifications(existing, category);
            }
        }
        if (!StringUtils.hasText(target.getPhotoUrl()) && StringUtils.hasText(source.getPhotoUrl())) {
            target.setPhotoUrl(source.getPhotoUrl());
            target.setThumbnailUrl(source.getThumbnailUrl());
        }
    }

    private static void mergeCategoryModifications(
            VehicleGenerationCategoryEntry target,
            VehicleGenerationCategoryEntry source
    ) {
        if (source.getModifications() == null || source.getModifications().isEmpty()) {
            return;
        }
        if (target.getModifications() == null) {
            target.setModifications(new ArrayList<>());
        }
        Set<String> seen = target.getModifications().stream()
                .map(VehicleModificationEntry::getId)
                .filter(StringUtils::hasText)
                .collect(Collectors.toCollection(LinkedHashSet::new));
        for (VehicleModificationEntry modification : source.getModifications()) {
            if (!StringUtils.hasText(modification.getId()) || !seen.contains(modification.getId())) {
                target.getModifications().add(modification);
                if (StringUtils.hasText(modification.getId())) {
                    seen.add(modification.getId());
                }
            }
        }
    }

    private VehicleModelGroupEntry resolveGroup(
            String makeId,
            String groupModelId,
            VehicleProfileFilter filter
    ) {
        String raw = groupIdFromPickerId(groupModelId);
        VehicleModelGroupEntry group = findGroup(makeId, raw);
        if (group != null) {
            return group;
        }
        if (raw.startsWith("name-") && filter != null && StringUtils.hasText(filter.getModelName())) {
            return findGroupByName(makeId, filter.getModelName());
        }
        if (filter != null && StringUtils.hasText(filter.getModelName())) {
            return findGroupByName(makeId, filter.getModelName());
        }
        return null;
    }

    private VehicleModelGroupEntry findGroupByName(String makeId, String groupName) {
        VehicleMakeEntry make = makesById.get(makeId);
        if (make == null || make.getModelGroups() == null) {
            return null;
        }
        String normalized = normalizeLabel(groupName);
        return make.getModelGroups().stream()
                .filter(g -> StringUtils.hasText(g.getName()) && normalizeLabel(g.getName()).equals(normalized))
                .findFirst()
                .orElse(null);
    }

    private VehicleModelGroupEntry findGroup(String makeId, String groupId) {
        VehicleMakeEntry make = makesById.get(makeId);
        if (make == null || make.getModelGroups() == null) {
            return null;
        }
        return make.getModelGroups().stream()
                .filter(group -> groupId.equals(group.getId()))
                .findFirst()
                .orElse(null);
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
        return generationsCache.computeIfAbsent(makeId, this::computeGenerationsForMake).orElse(null);
    }

    private Optional<VehicleGenerationsFile> computeGenerationsForMake(String makeId) {
        VehicleGenerationsFile fromDb = loadGenerationsFromDatabase(makeId);
        if (fromDb != null) {
            return Optional.of(fromDb);
        }
        return Optional.ofNullable(loadGenerationsFromClasspath(makeId));
    }

    private VehicleGenerationsFile loadGenerationsFromClasspath(String makeId) {
        ClassPathResource resource = new ClassPathResource("data/vehicle-generations/" + makeId + ".json");
        if (!resource.exists()) {
            return null;
        }
        try (InputStream in = resource.getInputStream()) {
            VehicleGenerationsFile file = objectMapper.readValue(in, VehicleGenerationsFile.class);
            if (file.getModels() != null) {
                file.getModels().forEach(VehicleCatalogService::disambiguateDuplicateGenerationIds);
                file.getModels().forEach(m -> applySharedModifications(m.getGenerations()));
            }
            return file;
        } catch (IOException ex) {
            log.warn("Failed to load vehicle-generations/{}.json: {}", makeId, ex.getMessage());
            return null;
        }
    }

    /**
     * Mirrors loadGenerationsFromClasspath's shape but sourced from vehicle_generations /
     * vehicle_modifications. Returns null when this make has no DB-side generation data yet, so
     * the caller falls back to the classpath shard (and from there, the external live client).
     */
    private VehicleGenerationsFile loadGenerationsFromDatabase(String makeId) {
        VehicleMake make = resolveDbMakeByPublicId(makeId);
        if (make == null) {
            return null;
        }
        List<VehicleModel> dbModels = vehicleModelRepository.findAllByMakeIdOrderByNameAsc(make.getId());
        if (dbModels.isEmpty()) {
            return null;
        }
        List<Long> modelIds = dbModels.stream().map(VehicleModel::getId).toList();
        List<VehicleGeneration> dbGenerations = vehicleGenerationRepository.findAllByModelIdIn(modelIds);
        if (dbGenerations.isEmpty()) {
            return null;
        }
        List<Long> generationIds = dbGenerations.stream().map(VehicleGeneration::getId).toList();
        List<VehicleModification> dbModifications =
                vehicleModificationRepository.findAllByGenerationIdInWithAssociations(generationIds);

        Map<Long, List<VehicleModification>> modsByGenerationId = dbModifications.stream()
                .collect(Collectors.groupingBy(m -> m.getGeneration().getId()));
        Map<Long, List<VehicleGeneration>> gensByModelId = dbGenerations.stream()
                .collect(Collectors.groupingBy(g -> g.getModel().getId()));

        VehicleGenerationsFile file = new VehicleGenerationsFile();
        file.setVersion(1);
        file.setSource("db");
        file.setMakeId(makeId);
        file.setMakeName(make.getName());
        file.setFetchedAt(Instant.now().toString());

        List<VehicleModelGenerationsEntry> modelEntries = new ArrayList<>();
        for (VehicleModel dbModel : dbModels) {
            List<VehicleGeneration> gens = gensByModelId.get(dbModel.getId());
            if (gens == null || gens.isEmpty()) {
                continue;
            }
            VehicleModelGenerationsEntry modelEntry = new VehicleModelGenerationsEntry();
            modelEntry.setModelId(publicId(dbModel.getLegacySourceId(), dbModel.getId()));
            modelEntry.setModelName(dbModel.getName());
            List<VehicleGenerationEntry> genEntries = gens.stream()
                    .map(dbGen -> toGenerationEntry(dbGen, dbModel, modsByGenerationId.getOrDefault(dbGen.getId(), List.of())))
                    .toList();
            // the source's own list first: a twin that carries it is not a guess any more
            applySharedModifications(genEntries);
            shareModificationsBetweenSourceTwins(gens, genEntries);
            modelEntry.setGenerations(genEntries);
            modelEntries.add(modelEntry);
        }
        file.setModels(modelEntries);
        file.setModelCount(modelEntries.size());
        return file;
    }

    private VehicleGenerationEntry toGenerationEntry(
            VehicleGeneration dbGen,
            VehicleModel dbModel,
            List<VehicleModification> mods
    ) {
        VehicleGenerationEntry genEntry = new VehicleGenerationEntry();
        genEntry.setId(generationPublicId(dbGen));
        genEntry.setName(dbGen.getName());
        genEntry.setYearsLabel(dbGen.getYearsLabel());
        genEntry.setYearFrom(dbGen.getYearFrom());
        genEntry.setYearTo(dbGen.getYearTo());
        genEntry.setOfferedYears(dbGen.getOfferedYears());
        genEntry.setYearsLabelByCategory(dbGen.getYearsLabelByCategory());
        genEntry.setNameByCategory(dbGen.getNameByCategory());
        genEntry.setSharedModifications(toSharedEntries(dbGen.getSharedModifications()));
        genEntry.setPhotoUrl(dbGen.getPhotoUrl());
        genEntry.setThumbnailUrl(dbGen.getThumbnailUrl());

        Map<Long, List<VehicleModification>> modsByCategory = mods.stream()
                .collect(Collectors.groupingBy(m -> m.getCategory() != null ? m.getCategory().getId() : -1L));

        List<VehicleGenerationCategoryEntry> catEntries = new ArrayList<>();
        for (List<VehicleModification> categoryMods : modsByCategory.values()) {
            VehicleCategory dbCategory = categoryMods.get(0).getCategory();
            VehicleGenerationCategoryEntry catEntry = new VehicleGenerationCategoryEntry();
            if (dbCategory != null) {
                catEntry.setId(publicId(dbCategory.getLegacySourceId(), dbCategory.getId()));
                catEntry.setName(dbCategory.getName());
                catEntry.setIcon(dbCategory.getIconUrl());
            }
            catEntry.setModifications(categoryMods.stream()
                    .map(mod -> toModificationEntry(mod, dbModel, dbGen, catEntry))
                    .toList());
            catEntries.add(catEntry);
        }
        genEntry.setCategories(catEntries);
        return genEntry;
    }

    private VehicleModificationEntry toModificationEntry(
            VehicleModification mod,
            VehicleModel model,
            VehicleGeneration generation,
            VehicleGenerationCategoryEntry catEntry
    ) {
        VehicleModificationEntry e = new VehicleModificationEntry();
        e.setId(publicId(mod.getLegacySourceId(), mod.getId()));
        e.setOptionName(mod.getOptionName());
        e.setModelId(publicId(model.getLegacySourceId(), model.getId()));
        e.setModelName(model.getName());
        e.setGenerationId(generationPublicId(generation));
        e.setGenerationName(StringUtils.hasText(mod.getGenerationNameSnapshot())
                ? mod.getGenerationNameSnapshot()
                : generation.getName());
        e.setCategoryId(catEntry.getId());
        e.setCategoryName(catEntry.getName());
        e.setCategoryIcon(catEntry.getIcon());
        if (mod.getFuelTypeOption() != null) {
            e.setFuelTypeId(publicId(mod.getFuelTypeOption().getLegacySourceId(), mod.getFuelTypeOption().getId()));
            e.setFuelTypeName(mod.getFuelTypeOption().getName());
        }
        if (mod.getGearOption() != null) {
            e.setGearId(publicId(mod.getGearOption().getLegacySourceId(), mod.getGearOption().getId()));
            e.setGearName(mod.getGearOption().getName());
        }
        if (mod.getTransmissionOption() != null) {
            e.setTransmissionId(publicId(
                    mod.getTransmissionOption().getLegacySourceId(), mod.getTransmissionOption().getId()));
            e.setTransmissionName(mod.getTransmissionOption().getName());
        }
        e.setEngineCapacityLiters(mod.getEngineCapacityLiters() != null
                ? mod.getEngineCapacityLiters().doubleValue() : null);
        e.setEngineVolumeCc(mod.getEngineVolumeCc());
        e.setPowerHp(mod.getPowerHp());
        e.setSeats(mod.getSeats());
        e.setSeatsOptions(mod.getSeatsOptions());
        e.setOfferedYears(mod.getOfferedYears());
        e.setDoors(mod.getDoors());
        e.setPhotoUrl(mod.getPhotoUrl());
        e.setThumbnailUrl(mod.getThumbnailUrl());
        return e;
    }

    private VehicleMake resolveDbMakeByPublicId(String makeId) {
        Optional<VehicleMake> byLegacyId = vehicleMakeRepository.findByLegacySourceId(makeId);
        if (byLegacyId.isPresent()) {
            return byLegacyId.get();
        }
        try {
            return vehicleMakeRepository.findById(Long.parseLong(makeId)).orElse(null);
        } catch (NumberFormatException ex) {
            return null;
        }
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

    /**
     * Autocatalog shards may only include the default fuel per category.
     * Merge listing-derived variants from vehicle-model-specs when fuel/trans combos are missing.
     */
    private List<VehicleModificationEntry> supplementModificationsFromSpecs(
            String makeId,
            String modelId,
            List<VehicleModificationEntry> existing,
            List<VehicleGenerationEntry> generations
    ) {
        VehicleModelSpecEntry spec = modelSpecsByKey.get(specKey(makeId, modelId));
        if (spec == null || spec.getVariants() == null || spec.getVariants().isEmpty()) {
            return existing;
        }

        Set<String> existingKeys = existing.stream()
                .map(VehicleCatalogService::modificationVariantKey)
                .collect(Collectors.toCollection(LinkedHashSet::new));

        List<VehicleModificationEntry> enriched = new ArrayList<>(existing);
        VehicleGenerationCategoryEntry templateCategory = findTemplateCategory(generations);
        if (templateCategory == null) {
            return existing;
        }

        for (VehicleGenerationEntry generation : generations) {
            // Specs are listing-derived and model-wide (no years per variant). Fanning them into a
            // generation that already has real catalog modifications injected other generations'
            // engines — e.g. 2020+ Sorento hybrids into the 2012 Sorento (665 generations / 213
            // models, found 2026-10-18). Only fill a generation the catalog has nothing for.
            if (hasRealModifications(generation)) {
                continue;
            }
            for (VehicleVariantEntry variant : spec.getVariants()) {
                if (!StringUtils.hasText(variant.getSourceFuelTypeId())
                        || !StringUtils.hasText(variant.getSourceTransmissionId())) {
                    continue;
                }
                VehicleModificationEntry synthetic = toSyntheticModification(
                        makeId,
                        modelId,
                        spec.getModelName(),
                        generation,
                        templateCategory,
                        variant
                );
                String key = modificationVariantKey(synthetic);
                if (!existingKeys.contains(key)) {
                    existingKeys.add(key);
                    enriched.add(synthetic);
                }
            }
        }
        return enriched;
    }

    private static boolean hasRealModifications(VehicleGenerationEntry generation) {
        if (generation.getCategories() == null) {
            return false;
        }
        return generation.getCategories().stream()
                .anyMatch(c -> c.getModifications() != null && !c.getModifications().isEmpty());
    }

    private static VehicleGenerationCategoryEntry findTemplateCategory(List<VehicleGenerationEntry> generations) {
        for (VehicleGenerationEntry generation : generations) {
            if (generation.getCategories() == null) {
                continue;
            }
            for (VehicleGenerationCategoryEntry category : generation.getCategories()) {
                if (category.getModifications() != null && !category.getModifications().isEmpty()) {
                    return category;
                }
            }
        }
        return null;
    }

    private static VehicleModificationEntry toSyntheticModification(
            String makeId,
            String modelId,
            String modelName,
            VehicleGenerationEntry generation,
            VehicleGenerationCategoryEntry category,
            VehicleVariantEntry variant
    ) {
        VehicleModificationEntry template = category.getModifications().getFirst();
        Double liters = variant.getEngineVolume() != null
                ? variant.getEngineVolume() / 1000.0
                : null;

        String syntheticId = "spec:"
                + generation.getId() + ":"
                + variant.getSourceFuelTypeId() + ":"
                + Objects.toString(variant.getEngineVolume(), "0") + ":"
                + Objects.toString(variant.getPower(), "0") + ":"
                + variant.getSourceTransmissionId();

        VehicleModificationEntry entry = new VehicleModificationEntry();
        entry.setId(syntheticId);
        entry.setOptionName("");
        entry.setModelId(modelId);
        entry.setModelName(modelName != null ? modelName : template.getModelName());
        entry.setGenerationId(generation.getId());
        entry.setGenerationName(generation.getName());
        entry.setCategoryId(category.getId() != null ? category.getId() : template.getCategoryId());
        entry.setCategoryName(category.getName() != null ? category.getName() : template.getCategoryName());
        entry.setCategoryIcon(template.getCategoryIcon());
        entry.setFuelTypeId(variant.getSourceFuelTypeId());
        entry.setFuelTypeName(variant.getSourceFuelTypeName());
        entry.setTransmissionId(variant.getSourceTransmissionId());
        entry.setTransmissionName(variant.getSourceTransmissionName());
        entry.setGearId(template.getGearId());
        entry.setGearName(template.getGearName());
        entry.setEngineCapacityLiters(liters);
        entry.setEngineVolumeCc(variant.getEngineVolume());
        entry.setPowerHp(variant.getPower());
        entry.setSeats(template.getSeats());
        entry.setDoors(template.getDoors());
        entry.setPhotoUrl(template.getPhotoUrl());
        entry.setThumbnailUrl(template.getThumbnailUrl());
        return entry;
    }

    private static String modificationVariantKey(VehicleModificationEntry mod) {
        int cc = mod.getEngineVolumeCc() != null ? mod.getEngineVolumeCc() : 0;
        int roundedCc = cc > 0 ? Math.round(cc / 100f) * 100 : 0;
        return Objects.toString(mod.getGenerationId(), "")
                + ":" + Objects.toString(mod.getFuelTypeId(), "")
                + ":" + roundedCc
                + ":" + Objects.toString(mod.getPowerHp(), "")
                + ":" + Objects.toString(mod.getTransmissionId(), "");
    }

    private static final java.util.regex.Pattern LABEL_YEAR = java.util.regex.Pattern.compile("\\b(19|20)\\d{2}\\b");

    /**
     * {from, to} production years of a generation; either may be null. The numeric columns win;
     * when they are empty (158 DB rows came over without them) the label "2011 – 2016" is used.
     * A label ending in "i.z." (still in production) runs to the current year — the stored yearTo
     * is the year the data was fetched and would freeze the picker at that year.
     */
    static Integer[] effectiveYears(VehicleGenerationEntry g, int currentYear) {
        Integer from = g.getYearFrom();
        Integer to = g.getYearTo();
        String label = g.getYearsLabel();
        if ((from == null || to == null) && StringUtils.hasText(label)) {
            List<Integer> nums = LABEL_YEAR.matcher(label).results()
                    .map(m -> Integer.valueOf(m.group()))
                    .toList();
            if (from == null && !nums.isEmpty()) from = nums.get(0);
            if (to == null && nums.size() >= 2) to = nums.get(1);
        }
        boolean inProduction = label != null && label.contains("i.z.");
        if (from != null && (inProduction || to == null)) {
            to = Math.max(to != null ? to : from, currentYear);
        }
        return new Integer[]{from, to};
    }

    static List<Integer> computeYears(List<VehicleGenerationEntry> generations) {
        int currentYear = java.time.Year.now().getValue();
        Set<Integer> years = new LinkedHashSet<>();
        for (VehicleGenerationEntry generation : generations) {
            if (hasOfferedYears(generation)) {
                years.addAll(generation.getOfferedYears());
                continue;
            }
            Integer[] range = effectiveYears(generation, currentYear);
            if (range[0] != null && range[1] != null && range[0] <= range[1]) {
                IntStream.rangeClosed(range[0], range[1]).forEach(years::add);
            }
        }
        return years.stream().sorted(Comparator.reverseOrder()).toList();
    }

    /**
     * Modifications the source's form offers in {@code year}: one with {@code offeredYears} only in
     * those years (a generation's engines can change from year to year), one without in every year.
     */
    static List<VehicleModificationEntry> filterModsByOfferedYear(List<VehicleModificationEntry> mods, Integer year) {
        if (year == null) {
            return mods;
        }
        return mods.stream()
                .filter(m -> m.getOfferedYears() == null || m.getOfferedYears().isEmpty()
                        || m.getOfferedYears().contains(year))
                .toList();
    }

    /** The source's posting form lists this generation under exactly these years (V108). */
    static boolean hasOfferedYears(VehicleGenerationEntry g) {
        return g.getOfferedYears() != null && !g.getOfferedYears().isEmpty();
    }

    /**
     * Generations offered for {@code year}. When the source's form told us the years it lists a
     * generation under ({@code offeredYears}), exactly those — the source does not follow the
     * production range (2018 Palisade also lists the 2022 / 2024 restyles), and the catalog must
     * offer what the source offers. Otherwise: produced in {@code year}. A generation without any year used to match EVERY year
     * (BMW 5-series 2019 offered E12 1976–81 because a group member had no years). Now an undated
     * generation is left out whenever the list has dated ones; only a model with no dates at all
     * keeps everything, because there is nothing to filter by.
     */
    static List<VehicleGenerationEntry> filterGenerationsByYear(
            List<VehicleGenerationEntry> generations,
            Integer year
    ) {
        if (year == null) {
            return generations;
        }
        int currentYear = java.time.Year.now().getValue();
        boolean anyDated = generations.stream()
                .anyMatch(g -> hasOfferedYears(g)
                        || effectiveYears(g, currentYear)[0] != null || effectiveYears(g, currentYear)[1] != null);
        if (!anyDated) {
            return generations;
        }
        return generations.stream()
                .filter(g -> {
                    if (hasOfferedYears(g)) {
                        return g.getOfferedYears().contains(year);
                    }
                    Integer[] range = effectiveYears(g, currentYear);
                    return yearInRange(year, range[0], range[1]);
                })
                .toList();
    }

    static boolean yearInRange(int year, Integer from, Integer to) {
        if (from == null && to == null) {
            return false;
        }
        return (from == null || year >= from) && (to == null || year <= to);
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

    /**
     * The generation step comes after the body step on the source's form (year → body → generation),
     * and it lists only the generations that have that body in that year. Before, the body was
     * ignored here: Range Rover 1972 + "3 qapı" offered every generation of 1972 (II … IV) although
     * the source offers only I (LH). A generation with no modifications at all is kept — there is
     * nothing to tell its bodies by.
     */
    static List<VehicleGenerationEntry> filterGenerationsByCategory(
            List<VehicleGenerationEntry> generations,
            List<VehicleModificationEntry> allMods,
            Integer year,
            String categoryId,
            String categoryName
    ) {
        if (!StringUtils.hasText(categoryId) && !StringUtils.hasText(categoryName)) {
            return generations;
        }
        Set<String> withAnyMod = allMods.stream()
                .map(VehicleModificationEntry::getGenerationId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Set<String> withBody = filterModsByCategory(filterModsByOfferedYear(allMods, year), categoryId, categoryName)
                .stream()
                .map(VehicleModificationEntry::getGenerationId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        return generations.stream()
                .filter(g -> g.getId() == null || withBody.contains(g.getId()) || !withAnyMod.contains(g.getId()))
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
            byId.compute(id, (key, existing) -> {
                if (existing == null) {
                    return VehicleOptionResponse.builder()
                            .id(id)
                            .name(mod.getCategoryName())
                            .iconUrl(resolveCatalogMediaUrl(mod.getCategoryIcon()))
                            .build();
                }
                if (!StringUtils.hasText(existing.getIconUrl()) && StringUtils.hasText(mod.getCategoryIcon())) {
                    existing.setIconUrl(resolveCatalogMediaUrl(mod.getCategoryIcon()));
                }
                return existing;
            });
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

    /** The chosen body's id — given directly, or found by name among the model's modifications. */
    private static String resolveCategoryId(List<VehicleModificationEntry> mods, String categoryId, String categoryName) {
        if (StringUtils.hasText(categoryId)) {
            return categoryId;
        }
        if (!StringUtils.hasText(categoryName)) {
            return null;
        }
        String normalized = categoryName.trim().toLowerCase(Locale.ROOT);
        return mods.stream()
                .filter(m -> m.getCategoryName() != null
                        && m.getCategoryName().trim().toLowerCase(Locale.ROOT).equals(normalized))
                .map(VehicleModificationEntry::getCategoryId)
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(null);
    }

    /**
     * The years label the source's form shows for this generation under the chosen body: one
     * generation can read "1995 – 2019" as a 3-door and "1991 – 2019" as a 5-door (V111).
     */
    static String yearsLabelFor(VehicleGenerationEntry entry, String categoryId) {
        if (categoryId != null && entry.getYearsLabelByCategory() != null) {
            String byBody = entry.getYearsLabelByCategory().get(categoryId);
            if (StringUtils.hasText(byBody)) {
                return byBody;
            }
        }
        return entry.getYearsLabel();
    }

    /**
     * The name the source's form shows for this generation under the chosen body: Kia K3 gen 45 is
     * "II (China Market)" as a sedan but "II (BD)" as a 5-door hatchback (V112).
     */
    static String nameFor(VehicleGenerationEntry entry, String categoryId) {
        if (categoryId != null && entry.getNameByCategory() != null) {
            String byBody = entry.getNameByCategory().get(categoryId);
            if (StringUtils.hasText(byBody)) {
                return byBody;
            }
        }
        return entry.getName();
    }

    private VehicleGenerationResponse toGenerationResponse(VehicleGenerationEntry entry, String categoryId) {
        return VehicleGenerationResponse.builder()
                .id(entry.getId())
                .name(nameFor(entry, categoryId))
                .yearsLabel(yearsLabelFor(entry, categoryId))
                .yearFrom(entry.getYearFrom())
                .yearTo(entry.getYearTo())
                .photoUrl(resolveCatalogMediaUrl(entry.getPhotoUrl()))
                .thumbnailUrl(resolveCatalogMediaUrl(entry.getThumbnailUrl()))
                .build();
    }

    /**
     * Relative keys ({@code catalog/photos/…}) become absolute URLs.
     * With AWS: {@code https://{bucket}.s3.{region}.amazonaws.com/uploads/catalog/…}
     * Without AWS: {@code {MEDIA_LOCAL_PUBLIC_URL}/catalog/…}
     */
    /** Public for the admin catalog module, which stores/returns the same relative media keys. */
    public String resolveCatalogMediaUrl(String url) {
        if (!StringUtils.hasText(url)) {
            return url;
        }
        String trimmed = url.trim();
        if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("//")) {
            return trimmed;
        }
        String base = catalogMediaPublicBase();
        if (trimmed.startsWith("/")) {
            if (trimmed.startsWith("/media/files")) {
                String origin = base.contains("/media/files")
                        ? base.substring(0, base.indexOf("/media/files"))
                        : base.replaceAll("/uploads$", "");
                return origin + trimmed;
            }
            return base + trimmed;
        }
        return base + "/" + trimmed;
    }

    private String catalogMediaPublicBase() {
        if (StringUtils.hasText(catalogPublicBaseUrl)) {
            return catalogPublicBaseUrl.replaceAll("/$", "");
        }
        if (awsEnabled && StringUtils.hasText(s3BucketName) && StringUtils.hasText(awsRegion)) {
            return String.format(
                    "https://%s.s3.%s.amazonaws.com/uploads",
                    s3BucketName.trim(),
                    awsRegion.trim()
            );
        }
        return mediaPublicUrl == null ? "" : mediaPublicUrl.replaceAll("/$", "");
    }

    private VehicleModificationResponse toModificationResponse(VehicleModificationEntry entry) {
        String liters = entry.getEngineCapacityLiters() != null
                ? formatLiters(entry.getEngineCapacityLiters())
                : null;
        String hp = entry.getPowerHp() != null ? entry.getPowerHp() + " a.g." : null;
        String label;
        if (StringUtils.hasText(entry.getOptionName())) {
            // the source's own text for the option ("2.5 l / 165.0 kWh / 334 a.g.") — the seller must
            // read what the source's form shows; the composed "2.5 l / 334 a.g." dropped the battery
            label = entry.getOptionName();
        } else if (liters != null && hp != null) {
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
                .fuelType(CatalogFuelMapper.toPlatformFuelType(entry.getFuelTypeName())
                        .map(Enum::name)
                        .orElse(null))
                .gearId(entry.getGearId())
                .gearName(entry.getGearName())
                .transmissionId(entry.getTransmissionId())
                .transmissionName(entry.getTransmissionName())
                .transmission(CatalogTransmissionMapper.toPlatformTransmission(entry.getTransmissionName())
                        .map(Enum::name)
                        .orElse(null))
                .engineCapacityLiters(entry.getEngineCapacityLiters())
                .engineVolumeCc(entry.getEngineVolumeCc())
                .powerHp(entry.getPowerHp())
                .seats(entry.getSeats())
                .seatsOptions(seatsOptions(entry))
                .doors(entry.getDoors())
                .build();
    }

    /** Seat counts a seller can pick for this modification: the source's list, else the one value. */
    static List<Integer> seatsOptions(VehicleModificationEntry entry) {
        if (entry.getSeatsOptions() != null && !entry.getSeatsOptions().isEmpty()) {
            return entry.getSeatsOptions().stream().filter(Objects::nonNull).distinct().sorted().toList();
        }
        return entry.getSeats() != null ? List.of(entry.getSeats()) : List.of();
    }

    private static String formatLiters(double liters) {
        if (Math.abs(liters - Math.rint(liters)) < 0.05) {
            return String.format(Locale.ROOT, "%.0f l", liters);
        }
        return String.format(Locale.ROOT, "%.1f l", liters);
    }

    private List<VehicleOptionResponse> mapLiveCategories(
            List<ExternalCatalogVariantClient.CategoryRef> fromLive,
            String makeId,
            String modelId,
            String modelName
    ) {
        if (!fromLive.isEmpty()) {
            return fromLive.stream()
                    .map(c -> VehicleOptionResponse.builder().id(c.id()).name(c.name()).build())
                    .toList();
        }
        return categoriesFromExternalOrHeuristic(makeId, modelId, modelName);
    }

    private List<VehicleOptionResponse> categoriesFromExternalOrHeuristic(
            String makeId,
            String modelId,
            String modelName
    ) {
        Set<ExternalCatalogCategoryClient.CategoryRef> fromExternal =
                externalCatalogCategoryClient.fetchCategoriesForModel(makeId, modelId);
        if (fromExternal.isEmpty()) {
            fromExternal = externalCatalogCategoryClient.heuristicCategories(modelName);
        }

        Map<String, VehicleOptionEntry> catalogByName = catalog.getCategories().stream()
                .collect(Collectors.toMap(
                        c -> c.getName().toLowerCase(Locale.ROOT),
                        c -> c,
                        (a, b) -> a
                ));

        List<VehicleOptionResponse> results = new ArrayList<>();
        for (ExternalCatalogCategoryClient.CategoryRef ref : fromExternal) {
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

    private List<VehicleVariantResponse> mapLiveVariants(List<ExternalCatalogVariantClient.VariantRef> refs) {
        return refs.stream()
                .map(ref -> VehicleVariantResponse.builder()
                        .sourceFuelTypeId(ref.sourceFuelTypeId())
                        .sourceFuelTypeName(ref.sourceFuelTypeName())
                        .fuelType(CatalogFuelMapper.toPlatformFuelType(ref.sourceFuelTypeName())
                                .map(Enum::name)
                                .orElse(null))
                        .engineVolume(ref.engineVolume())
                        .power(ref.power())
                        .batteryCapacity(ref.batteryCapacity())
                        .sourceTransmissionId(ref.sourceTransmissionId())
                        .sourceTransmissionName(ref.sourceTransmissionName())
                        .transmission(CatalogTransmissionMapper.toPlatformTransmission(ref.sourceTransmissionName())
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
                .sourceFuelTypeId(entry.getSourceFuelTypeId())
                .sourceFuelTypeName(entry.getSourceFuelTypeName())
                .fuelType(entry.getFuelType())
                .engineVolume(entry.getEngineVolume())
                .power(entry.getPower())
                .batteryCapacity(entry.getBatteryCapacity())
                .sourceTransmissionId(entry.getSourceTransmissionId())
                .sourceTransmissionName(entry.getSourceTransmissionName())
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
                .logoUrl(resolveCatalogMediaUrl(make.getLogoUrl()))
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
        if (query == null) {
            return "";
        }
        return query.trim().toLowerCase(Locale.ROOT).replace('-', ' ').replaceAll("\\s+", " ");
    }

    /**
     * Resolve generation / modification / market display names for a listing.
     * Safe to call on every detail view — in-memory catalog + optional generation shard.
     */
    public ListingCatalogDisplay resolveListingCatalogDisplay(
            String makeName,
            String modelName,
            String generationId,
            String modificationId,
            String marketId,
            java.util.List<String> extras
    ) {
        String marketName = resolveOptionName(catalog != null ? catalog.getMarkets() : null, marketId);
        List<String> extraNames = resolveExtraNames(extras);

        String makeId = findMakeIdByName(makeName);
        if (makeId == null) {
            return new ListingCatalogDisplay(null, null, null, null, marketName, extraNames);
        }

        String modelId = findModelIdByName(makeId, modelName);
        if (!StringUtils.hasText(generationId) && !StringUtils.hasText(modificationId)) {
            return new ListingCatalogDisplay(makeId, modelId, null, null, marketName, extraNames);
        }

        VehicleGenerationsFile file = loadGenerationsForMake(makeId);
        if (file == null || file.getModels() == null || file.getModels().isEmpty()) {
            return new ListingCatalogDisplay(makeId, modelId, null, null, marketName, extraNames);
        }

        List<VehicleModelGenerationsEntry> pool = new ArrayList<>();
        if (StringUtils.hasText(modelId)) {
            VehicleModelGenerationsEntry matched = findModelGenerations(makeId, modelId);
            if (matched != null && matched.getGenerations() != null && !matched.getGenerations().isEmpty()) {
                pool.add(matched);
            }
        }
        if (pool.isEmpty() && !StringUtils.hasText(modelId)) {
            // modelId only stays unresolved for a named series group (e.g. "E-Class") — those
            // have no flat modelId of their own, so the only way to label a saved generation/
            // modification is to search every member model's entry in this make's shard.
            // A known, single modelId that simply has no generations of its own (a genuine
            // catalog gap) must NOT fall through here — guessing from an unrelated model in the
            // same make risks showing a flat-out wrong generation/modification name.
            pool.addAll(file.getModels());
        }

        String generationName = null;
        String modificationName = null;

        for (VehicleModelGenerationsEntry modelEntry : pool) {
            if (modelEntry.getGenerations() == null) {
                continue;
            }
            for (VehicleGenerationEntry generation : modelEntry.getGenerations()) {
                if (StringUtils.hasText(generationId) && generationId.equals(generation.getId())) {
                    generationName = generation.getName();
                }
                if (StringUtils.hasText(modificationId) && generation.getCategories() != null) {
                    for (VehicleGenerationCategoryEntry category : generation.getCategories()) {
                        if (category.getModifications() == null) {
                            continue;
                        }
                        for (VehicleModificationEntry mod : category.getModifications()) {
                            if (modificationId.equals(mod.getId())) {
                                modificationName = StringUtils.hasText(mod.getOptionName())
                                        ? mod.getOptionName()
                                        : buildModificationLabel(mod);
                                if (!StringUtils.hasText(generationName) && StringUtils.hasText(mod.getGenerationName())) {
                                    generationName = mod.getGenerationName();
                                }
                                if (!StringUtils.hasText(generationName)
                                        && StringUtils.hasText(generation.getName())) {
                                    generationName = generation.getName();
                                }
                                if (!StringUtils.hasText(generationId) || generationId.equals(generation.getId())) {
                                    // the body the listing was posted under names the generation (V112)
                                    String byBody = nameFor(generation, category.getId());
                                    if (StringUtils.hasText(byBody)) {
                                        generationName = byBody;
                                    }
                                }
                            }
                        }
                    }
                }
            }
            if (generationName != null && (modificationName != null || !StringUtils.hasText(modificationId))) {
                break;
            }
        }

        return new ListingCatalogDisplay(
                makeId,
                modelId,
                generationName,
                modificationName,
                marketName,
                extraNames
        );
    }

    private List<String> resolveExtraNames(List<String> extras) {
        if (extras == null || extras.isEmpty()) {
            return List.of();
        }
        List<VehicleOptionEntry> catalogExtras = catalog != null ? catalog.getExtras() : null;
        List<String> names = new ArrayList<>();
        for (String raw : extras) {
            if (!StringUtils.hasText(raw)) {
                continue;
            }
            String trimmed = raw.trim();
            String name = resolveOptionName(catalogExtras, trimmed);
            if (name != null && name.equals(trimmed) && catalogExtras != null) {
                name = catalogExtras.stream()
                        .filter(o -> trimmed.equalsIgnoreCase(o.getName()))
                        .map(VehicleOptionEntry::getName)
                        .findFirst()
                        .orElse(name);
            }
            if (StringUtils.hasText(name)) {
                names.add(name);
            }
        }
        return names;
    }

    /**
     * Each selected extra becomes a group of aliases (catalog id + display name) so search
     * matches listings stored with either form. Groups are AND; aliases within a group are OR.
     */
    public List<List<String>> extraSearchAliases(List<String> extras) {
        if (extras == null || extras.isEmpty()) {
            return List.of();
        }
        List<VehicleOptionEntry> catalogExtras =
                catalog != null && catalog.getExtras() != null ? catalog.getExtras() : List.of();
        List<List<String>> groups = new ArrayList<>();
        for (String raw : extras) {
            if (!StringUtils.hasText(raw)) {
                continue;
            }
            String trimmed = raw.trim();
            LinkedHashSet<String> aliases = new LinkedHashSet<>();
            aliases.add(trimmed);
            for (VehicleOptionEntry option : catalogExtras) {
                if (option == null) {
                    continue;
                }
                boolean same = trimmed.equals(option.getId())
                        || (StringUtils.hasText(option.getName())
                            && trimmed.equalsIgnoreCase(option.getName()));
                if (!same) {
                    continue;
                }
                if (StringUtils.hasText(option.getId())) {
                    aliases.add(option.getId());
                }
                if (StringUtils.hasText(option.getName())) {
                    aliases.add(option.getName());
                }
            }
            groups.add(List.copyOf(aliases));
        }
        return groups;
    }

    /**
     * Bulk import: a make / model a dealer typed → the catalog's own spelling. A name that is not
     * in the catalog stays unmatched (never guessed); {@code *Suggestion} carries the closest
     * catalog name within 2 edits, only as a hint for the error message.
     */
    public record CatalogNameMatch(String make, String model, String makeSuggestion, String modelSuggestion) {
    }

    public CatalogNameMatch matchMakeModel(String makeName, String modelName) {
        if (catalog == null || catalog.getMakes() == null) {
            return new CatalogNameMatch(null, null, null, null);
        }
        String makeId = findMakeIdByName(makeName);
        if (makeId == null) {
            String suggestion = closestName(makeName, catalog.getMakes().stream().map(VehicleMakeEntry::getName).toList());
            return new CatalogNameMatch(null, null, suggestion, null);
        }
        VehicleMakeEntry make = makesById.get(makeId);
        List<String> modelNames = new ArrayList<>();
        if (make.getModels() != null) {
            make.getModels().forEach(m -> modelNames.add(m.getName()));
        }
        if (make.getModelGroups() != null) {
            make.getModelGroups().stream().filter(g -> g.getModels() != null)
                    .forEach(g -> g.getModels().forEach(m -> modelNames.add(m.getName())));
        }
        String normalizedModel = StringUtils.hasText(modelName) ? normalizeLabel(modelName) : "";
        String model = modelNames.stream()
                .filter(n -> StringUtils.hasText(n) && normalizeLabel(n).equals(normalizedModel))
                .findFirst()
                .orElse(null);
        return new CatalogNameMatch(make.getName(), model, null, model == null ? closestName(modelName, modelNames) : null);
    }

    private String closestName(String typed, List<String> names) {
        if (!StringUtils.hasText(typed)) {
            return null;
        }
        String target = normalizeLabel(typed);
        String best = null;
        int bestDistance = 3;
        for (String name : names) {
            if (!StringUtils.hasText(name)) {
                continue;
            }
            int d = editDistance(target, normalizeLabel(name));
            if (d < bestDistance) {
                bestDistance = d;
                best = name;
            }
        }
        return best;
    }

    private static int editDistance(String a, String b) {
        if (Math.abs(a.length() - b.length()) > 2) {
            return Integer.MAX_VALUE;
        }
        int[] prev = new int[b.length() + 1];
        int[] cur = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) {
            prev[j] = j;
        }
        for (int i = 1; i <= a.length(); i++) {
            cur[0] = i;
            for (int j = 1; j <= b.length(); j++) {
                int cost = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;
                cur[j] = Math.min(Math.min(cur[j - 1] + 1, prev[j] + 1), prev[j - 1] + cost);
            }
            int[] t = prev;
            prev = cur;
            cur = t;
        }
        return prev[b.length()];
    }

    private String findMakeIdByName(String makeName) {
        if (!StringUtils.hasText(makeName) || catalog == null || catalog.getMakes() == null) {
            return null;
        }
        String normalized = normalizeLabel(makeName);
        return catalog.getMakes().stream()
                .filter(m -> StringUtils.hasText(m.getName()) && normalizeLabel(m.getName()).equals(normalized))
                .map(VehicleMakeEntry::getId)
                .findFirst()
                .orElse(null);
    }

    private String findModelIdByName(String makeId, String modelName) {
        if (!StringUtils.hasText(modelName)) {
            return null;
        }
        String normalized = normalizeLabel(modelName);
        VehicleMakeEntry make = makesById.get(makeId);
        if (make != null) {
            if (make.getModels() != null) {
                for (VehicleModelEntry m : make.getModels()) {
                    if (StringUtils.hasText(m.getName()) && normalizeLabel(m.getName()).equals(normalized)) {
                        return m.getId();
                    }
                }
            }
            if (make.getModelGroups() != null) {
                for (VehicleModelGroupEntry group : make.getModelGroups()) {
                    if (group.getModels() == null) {
                        continue;
                    }
                    for (VehicleModelEntry m : group.getModels()) {
                        if (StringUtils.hasText(m.getName()) && normalizeLabel(m.getName()).equals(normalized)) {
                            return m.getId();
                        }
                    }
                }
            }
        }
        VehicleGenerationsFile file = loadGenerationsForMake(makeId);
        if (file != null && file.getModels() != null) {
            for (VehicleModelGenerationsEntry entry : file.getModels()) {
                if (StringUtils.hasText(entry.getModelName())
                        && normalizeLabel(entry.getModelName()).equals(normalized)) {
                    return entry.getModelId();
                }
            }
        }
        return null;
    }

    private static String resolveOptionName(List<VehicleOptionEntry> options, String raw) {
        if (!StringUtils.hasText(raw) || options == null) {
            return null;
        }
        String trimmed = raw.trim();
        String byId = options.stream()
                .filter(o -> trimmed.equals(o.getId()))
                .map(VehicleOptionEntry::getName)
                .filter(StringUtils::hasText)
                .findFirst()
                .orElse(null);
        if (byId != null) {
            return byId;
        }
        return options.stream()
                .filter(o -> StringUtils.hasText(o.getName()) && trimmed.equalsIgnoreCase(o.getName()))
                .map(VehicleOptionEntry::getName)
                .findFirst()
                .orElse(trimmed);
    }

    private static String buildModificationLabel(VehicleModificationEntry mod) {
        StringBuilder sb = new StringBuilder();
        if (mod.getEngineCapacityLiters() != null) {
            sb.append(mod.getEngineCapacityLiters()).append('L');
        } else if (mod.getEngineVolumeCc() != null) {
            sb.append(mod.getEngineVolumeCc()).append(" cc");
        }
        if (StringUtils.hasText(mod.getFuelTypeName())) {
            if (!sb.isEmpty()) sb.append(" · ");
            sb.append(mod.getFuelTypeName());
        }
        if (StringUtils.hasText(mod.getTransmissionName())) {
            if (!sb.isEmpty()) sb.append(" · ");
            sb.append(mod.getTransmissionName());
        } else if (StringUtils.hasText(mod.getGearName())) {
            if (!sb.isEmpty()) sb.append(" · ");
            sb.append(mod.getGearName());
        }
        return sb.isEmpty() ? mod.getId() : sb.toString();
    }
}
