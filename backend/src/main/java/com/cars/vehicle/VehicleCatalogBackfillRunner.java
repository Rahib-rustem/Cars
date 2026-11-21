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
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * One-time, idempotent, resumable backfill of the classpath vehicle catalog JSON
 * (data/vehicle-catalog.json + data/vehicle-generations/*.json) into the vehicle_* DB tables.
 * Off by default — enable explicitly per environment with app.vehicle-catalog.run-backfill=true.
 * Safe to re-run: skips any row whose legacy_source_id already exists.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class VehicleCatalogBackfillRunner implements ApplicationRunner {

    private final ObjectMapper objectMapper;
    private final VehicleCategoryRepository categoryRepository;
    private final VehicleReferenceOptionRepository referenceOptionRepository;
    private final VehicleMakeRepository makeRepository;
    private final VehicleModelGroupRepository modelGroupRepository;
    private final VehicleModelRepository modelRepository;
    private final VehicleGenerationRepository generationRepository;
    private final VehicleModificationRepository modificationRepository;

    @Value("${app.vehicle-catalog.run-backfill:false}")
    private boolean runBackfill;

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws IOException {
        if (!runBackfill) {
            return;
        }
        log.info("Vehicle catalog backfill starting…");

        VehicleCatalogFile catalog = loadCatalog();

        Map<String, VehicleCategory> categoriesByLegacyId = backfillCategories(catalog.getCategories());
        Map<String, VehicleReferenceOption> fuelTypes = backfillFuelTypeOptions(catalog.getFuelTypes());
        Map<String, VehicleReferenceOption> transmissions =
                backfillSimpleOptions(VehicleReferenceOptionType.TRANSMISSION, catalog.getTransmissions());
        Map<String, VehicleReferenceOption> gears =
                backfillSimpleOptions(VehicleReferenceOptionType.GEAR, catalog.getGears());
        backfillSimpleOptions(VehicleReferenceOptionType.MARKET, catalog.getMarkets());
        backfillSimpleOptions(VehicleReferenceOptionType.EXTRA, catalog.getExtras());
        backfillSimpleOptions(VehicleReferenceOptionType.SEAT_OPTION, catalog.getSeats());
        backfillColorOptions(catalog.getColors());

        // Rank, not just membership — popularMakeIds is curated priority order (Mercedes first,
        // etc.), and the public/SEO "popular makes" lists must preserve it, not just the flag.
        Map<String, Integer> popularRank = new HashMap<>();
        if (catalog.getPopularMakeIds() != null) {
            for (int i = 0; i < catalog.getPopularMakeIds().size(); i++) {
                popularRank.putIfAbsent(catalog.getPopularMakeIds().get(i), i);
            }
        }

        Map<String, VehicleMake> makesByLegacyId = new HashMap<>();
        makeRepository.findAll().forEach(m -> {
            if (m.getLegacySourceId() != null) {
                makesByLegacyId.put(m.getLegacySourceId(), m);
            }
        });

        // generation legacy ids are only unique within a model (small reused ordinals like "32" = "I"),
        // so the dedup/resume key has to be the (modelDbId, legacyId) pair, not the legacy id alone.
        // Keys: "model:sourceId:name" for each generation, plus "model:sourceId" to know a source
        // id is already taken in that model (K2 — the source reuses one id for two generations).
        Set<String> existingGenerationKeys = new HashSet<>();
        for (Object[] row : generationRepository.findAllModelIdLegacySourceIdNamesAndYears()) {
            existingGenerationKeys.add(row[0] + ":" + row[1] + ":" + row[2] + ":" + row[3]);
            existingGenerationKeys.add(row[0] + ":" + row[1]);
        }
        Set<String> existingModificationIds = new HashSet<>(modificationRepository.findAllLegacySourceIds());

        int makeCount = 0;
        List<VehicleMakeEntry> makeEntries = catalog.getMakes() == null ? List.of() : catalog.getMakes();
        for (VehicleMakeEntry makeEntry : makeEntries) {
            if (!StringUtils.hasText(makeEntry.getId())) {
                continue;
            }
            VehicleMake make = makesByLegacyId.get(makeEntry.getId());
            if (make == null) {
                make = makeRepository.save(VehicleMake.builder()
                        .legacySourceId(makeEntry.getId())
                        .name(makeEntry.getName())
                        .logoUrl(makeEntry.getLogoUrl())
                        .adCount(makeEntry.getAdCount())
                        .popular(popularRank.containsKey(makeEntry.getId()))
                        .sortOrder(popularRank.getOrDefault(makeEntry.getId(), 0))
                        .build());
                makesByLegacyId.put(makeEntry.getId(), make);
            }

            Map<String, VehicleModelGroup> groupsByLegacyId = backfillModelGroups(make, makeEntry.getModelGroups());
            Map<String, VehicleModel> modelsByLegacyId = backfillModels(make, makeEntry, groupsByLegacyId);

            backfillGenerationsAndModifications(
                    makeEntry.getId(),
                    modelsByLegacyId,
                    categoriesByLegacyId,
                    fuelTypes,
                    transmissions,
                    gears,
                    existingGenerationKeys,
                    existingModificationIds
            );

            makeCount++;
            if (makeCount % 50 == 0) {
                log.info("Vehicle catalog backfill progress: {}/{} makes processed", makeCount, makeEntries.size());
            }
        }

        log.info(
                "Vehicle catalog backfill done — makes={}, modelGroups={}, models={}, generations={}, "
                        + "categories={}, modifications={}, referenceOptions={}",
                makeRepository.count(),
                modelGroupRepository.count(),
                modelRepository.count(),
                generationRepository.count(),
                categoryRepository.count(),
                modificationRepository.count(),
                referenceOptionRepository.count()
        );
    }

    private VehicleCatalogFile loadCatalog() throws IOException {
        ClassPathResource resource = new ClassPathResource("data/vehicle-catalog.json");
        try (InputStream in = resource.getInputStream()) {
            return objectMapper.readValue(in, VehicleCatalogFile.class);
        }
    }

    private Map<String, VehicleCategory> backfillCategories(List<VehicleOptionEntry> entries) {
        Map<String, VehicleCategory> byId = new HashMap<>();
        categoryRepository.findAll().forEach(c -> {
            if (c.getLegacySourceId() != null) {
                byId.put(c.getLegacySourceId(), c);
            }
        });
        if (entries != null) {
            for (VehicleOptionEntry entry : entries) {
                if (!StringUtils.hasText(entry.getId()) || byId.containsKey(entry.getId())) {
                    continue;
                }
                byId.put(entry.getId(), categoryRepository.save(VehicleCategory.builder()
                        .legacySourceId(entry.getId())
                        .name(entry.getName())
                        .build()));
            }
        }
        return byId;
    }

    private Map<String, VehicleReferenceOption> loadExistingOptions(VehicleReferenceOptionType type) {
        Map<String, VehicleReferenceOption> byId = new HashMap<>();
        referenceOptionRepository.findAllByOptionTypeOrderBySortOrderAscNameAsc(type).forEach(o -> {
            if (o.getLegacySourceId() != null) {
                byId.put(o.getLegacySourceId(), o);
            }
        });
        return byId;
    }

    private Map<String, VehicleReferenceOption> backfillFuelTypeOptions(List<VehicleFuelTypeEntry> entries) {
        Map<String, VehicleReferenceOption> byId = loadExistingOptions(VehicleReferenceOptionType.FUEL_TYPE);
        if (entries != null) {
            for (VehicleFuelTypeEntry entry : entries) {
                if (!StringUtils.hasText(entry.getId()) || byId.containsKey(entry.getId())) {
                    continue;
                }
                byId.put(entry.getId(), referenceOptionRepository.save(VehicleReferenceOption.builder()
                        .legacySourceId(entry.getId())
                        .optionType(VehicleReferenceOptionType.FUEL_TYPE)
                        .name(entry.getName())
                        .dependentFields(toJson(entry.getDependentFields()))
                        .build()));
            }
        }
        return byId;
    }

    private Map<String, VehicleReferenceOption> backfillSimpleOptions(
            VehicleReferenceOptionType type,
            List<VehicleOptionEntry> entries
    ) {
        Map<String, VehicleReferenceOption> byId = loadExistingOptions(type);
        if (entries != null) {
            int order = 0;
            for (VehicleOptionEntry entry : entries) {
                order++;
                if (!StringUtils.hasText(entry.getId()) || byId.containsKey(entry.getId())) {
                    continue;
                }
                byId.put(entry.getId(), referenceOptionRepository.save(VehicleReferenceOption.builder()
                        .legacySourceId(entry.getId())
                        .optionType(type)
                        .name(entry.getName())
                        .sortOrder(order)
                        .build()));
            }
        }
        return byId;
    }

    private void backfillColorOptions(List<VehicleColorEntry> entries) {
        Map<String, VehicleReferenceOption> byId = loadExistingOptions(VehicleReferenceOptionType.COLOR);
        if (entries == null) {
            return;
        }
        for (VehicleColorEntry entry : entries) {
            if (!StringUtils.hasText(entry.getId()) || byId.containsKey(entry.getId())) {
                continue;
            }
            referenceOptionRepository.save(VehicleReferenceOption.builder()
                    .legacySourceId(entry.getId())
                    .optionType(VehicleReferenceOptionType.COLOR)
                    .name(entry.getName())
                    .hex(entry.getHex())
                    .build());
        }
    }

    // Package-private (not private) so backfill regression tests can exercise the exact
    // group/model assignment logic without running the full multi-minute JSON backfill.
    Map<String, VehicleModelGroup> backfillModelGroups(VehicleMake make, List<VehicleModelGroupEntry> groups) {
        Map<String, VehicleModelGroup> byId = new HashMap<>();
        if (groups == null) {
            return byId;
        }
        for (VehicleModelGroupEntry entry : groups) {
            if (!StringUtils.hasText(entry.getId())) {
                continue;
            }
            VehicleModelGroup group = modelGroupRepository.findByLegacySourceId(entry.getId())
                    .orElseGet(() -> modelGroupRepository.save(VehicleModelGroup.builder()
                            .legacySourceId(entry.getId())
                            .make(make)
                            .name(entry.getName())
                            .build()));
            byId.put(entry.getId(), group);
        }
        return byId;
    }

    /**
     * Source data lists every model twice: once in the make's flat {@code models[]} (a
     * deduplicated union), and again nested under its real or pseudo (blank id/name)
     * {@code modelGroups[]} entry. Groups must be processed FIRST so a model's real group wins;
     * the flat-list pass then only fills in models that never appeared under any group.
     */
    Map<String, VehicleModel> backfillModels(
            VehicleMake make,
            VehicleMakeEntry makeEntry,
            Map<String, VehicleModelGroup> groupsByLegacyId
    ) {
        Map<String, VehicleModel> byId = new LinkedHashMap<>();
        if (makeEntry.getModelGroups() != null) {
            for (VehicleModelGroupEntry groupEntry : makeEntry.getModelGroups()) {
                VehicleModelGroup group = groupsByLegacyId.get(groupEntry.getId());
                if (groupEntry.getModels() == null) {
                    continue;
                }
                for (VehicleModelEntry entry : groupEntry.getModels()) {
                    upsertModel(entry, make, group, byId);
                }
            }
        }
        if (makeEntry.getModels() != null) {
            for (VehicleModelEntry entry : makeEntry.getModels()) {
                upsertModel(entry, make, null, byId);
            }
        }
        return byId;
    }

    private void upsertModel(
            VehicleModelEntry entry,
            VehicleMake make,
            VehicleModelGroup group,
            Map<String, VehicleModel> byId
    ) {
        if (!StringUtils.hasText(entry.getId()) || byId.containsKey(entry.getId())) {
            return;
        }
        VehicleModel model = modelRepository.findByLegacySourceId(entry.getId())
                .orElseGet(() -> modelRepository.save(VehicleModel.builder()
                        .legacySourceId(entry.getId())
                        .make(make)
                        .modelGroup(group)
                        .name(entry.getName())
                        .build()));
        byId.put(entry.getId(), model);
    }

    private void backfillGenerationsAndModifications(
            String makeId,
            Map<String, VehicleModel> modelsByLegacyId,
            Map<String, VehicleCategory> categoriesByLegacyId,
            Map<String, VehicleReferenceOption> fuelTypes,
            Map<String, VehicleReferenceOption> transmissions,
            Map<String, VehicleReferenceOption> gears,
            Set<String> existingGenerationKeys,
            Set<String> existingModificationIds
    ) throws IOException {
        ClassPathResource resource = new ClassPathResource("data/vehicle-generations/" + makeId + ".json");
        if (!resource.exists()) {
            return;
        }
        VehicleGenerationsFile file;
        try (InputStream in = resource.getInputStream()) {
            file = objectMapper.readValue(in, VehicleGenerationsFile.class);
        }
        if (file.getModels() == null) {
            return;
        }

        for (VehicleModelGenerationsEntry modelEntry : file.getModels()) {
            VehicleModel model = modelsByLegacyId.get(modelEntry.getModelId());
            if (model == null || modelEntry.getGenerations() == null) {
                continue;
            }

            for (VehicleGenerationEntry genEntry : modelEntry.getGenerations()) {
                if (!StringUtils.hasText(genEntry.getId())) {
                    continue;
                }
                String idKey = model.getId() + ":" + genEntry.getId();
                String generationKey = idKey + ":" + genEntry.getName() + ":" + genEntry.getYearsLabel();
                boolean generationExisted = existingGenerationKeys.contains(generationKey);
                // Same source id, different generation: keep both, the newcomer gets its own id.
                String publicId = !generationExisted && existingGenerationKeys.contains(idKey)
                        ? genEntry.getId() + "-" + (genEntry.getYearFrom() != null ? genEntry.getYearFrom() : "2")
                        : null;
                VehicleGeneration generation = generationExisted
                        ? generationRepository.findFirstByModelIdAndLegacySourceIdAndNameAndYearsLabelOrderByIdAsc(
                                        model.getId(), genEntry.getId(), genEntry.getName(), genEntry.getYearsLabel())
                                .orElseThrow()
                        : generationRepository.save(VehicleGeneration.builder()
                                .legacySourceId(genEntry.getId())
                                .publicId(publicId)
                                .model(model)
                                .name(genEntry.getName())
                                .yearsLabel(genEntry.getYearsLabel())
                                .yearFrom(genEntry.getYearFrom())
                                .yearTo(genEntry.getYearTo())
                                .offeredYears(genEntry.getOfferedYears())
                                .yearsLabelByCategory(genEntry.getYearsLabelByCategory())
                                .nameByCategory(genEntry.getNameByCategory())
                                .sharedModifications(VehicleCatalogSourceResync.sharedModificationsColumn(genEntry.getSharedModifications()))
                                .photoUrl(genEntry.getPhotoUrl())
                                .thumbnailUrl(genEntry.getThumbnailUrl())
                                .build());
                existingGenerationKeys.add(generationKey);
                existingGenerationKeys.add(idKey);

                if (genEntry.getCategories() == null) {
                    continue;
                }
                for (VehicleGenerationCategoryEntry catEntry : genEntry.getCategories()) {
                    VehicleCategory category = resolveCategory(catEntry, categoriesByLegacyId);
                    if (catEntry.getModifications() == null) {
                        continue;
                    }
                    for (VehicleModificationEntry modEntry : catEntry.getModifications()) {
                        if (!StringUtils.hasText(modEntry.getId())
                                || existingModificationIds.contains(modEntry.getId())) {
                            continue;
                        }
                        VehicleReferenceOption fuelType = resolveOption(
                                fuelTypes, VehicleReferenceOptionType.FUEL_TYPE,
                                modEntry.getFuelTypeId(), modEntry.getFuelTypeName());
                        VehicleReferenceOption transmission = resolveOption(
                                transmissions, VehicleReferenceOptionType.TRANSMISSION,
                                modEntry.getTransmissionId(), modEntry.getTransmissionName());
                        VehicleReferenceOption gear = resolveOption(
                                gears, VehicleReferenceOptionType.GEAR,
                                modEntry.getGearId(), modEntry.getGearName());

                        modificationRepository.save(VehicleModification.builder()
                                .legacySourceId(modEntry.getId())
                                .generation(generation)
                                .category(category)
                                .optionName(modEntry.getOptionName())
                                .generationNameSnapshot(modEntry.getGenerationName())
                                .fuelTypeOption(fuelType)
                                .gearOption(gear)
                                .transmissionOption(transmission)
                                .engineCapacityLiters(modEntry.getEngineCapacityLiters() != null
                                        ? BigDecimal.valueOf(modEntry.getEngineCapacityLiters())
                                        : null)
                                .engineVolumeCc(modEntry.getEngineVolumeCc())
                                .powerHp(modEntry.getPowerHp())
                                .seats(modEntry.getSeats())
                                .seatsOptions(modEntry.getSeatsOptions())
                                .offeredYears(modEntry.getOfferedYears())
                                .doors(modEntry.getDoors())
                                .photoUrl(modEntry.getPhotoUrl())
                                .thumbnailUrl(modEntry.getThumbnailUrl())
                                .build());
                        existingModificationIds.add(modEntry.getId());
                    }
                }
            }
        }
    }

    private VehicleCategory resolveCategory(
            VehicleGenerationCategoryEntry entry,
            Map<String, VehicleCategory> cache
    ) {
        if (!StringUtils.hasText(entry.getId())) {
            return null;
        }
        VehicleCategory existing = cache.get(entry.getId());
        if (existing != null) {
            return existing;
        }
        VehicleCategory created = categoryRepository.save(VehicleCategory.builder()
                .legacySourceId(entry.getId())
                .name(StringUtils.hasText(entry.getName()) ? entry.getName() : entry.getId())
                .iconUrl(entry.getIcon())
                .build());
        cache.put(entry.getId(), created);
        return created;
    }

    private VehicleReferenceOption resolveOption(
            Map<String, VehicleReferenceOption> cache,
            VehicleReferenceOptionType type,
            String id,
            String name
    ) {
        if (!StringUtils.hasText(id)) {
            return null;
        }
        VehicleReferenceOption existing = cache.get(id);
        if (existing != null) {
            return existing;
        }
        VehicleReferenceOption created = referenceOptionRepository.save(VehicleReferenceOption.builder()
                .legacySourceId(id)
                .optionType(type)
                .name(StringUtils.hasText(name) ? name : id)
                .build());
        cache.put(id, created);
        return created;
    }

    private String toJson(List<String> values) {
        if (values == null || values.isEmpty()) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(values);
        } catch (JsonProcessingException ex) {
            return null;
        }
    }
}
