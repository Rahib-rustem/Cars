package com.cars.vehicle.catalog;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.vehicle.VehicleCatalogChangeRelay;
import com.cars.vehicle.VehicleCatalogService;
import com.cars.vehicle.catalog.dto.VehicleCategoryAdminResponse;
import com.cars.vehicle.catalog.dto.VehicleCategoryRequest;
import com.cars.vehicle.catalog.dto.VehicleGenerationAdminResponse;
import com.cars.vehicle.catalog.dto.VehicleGenerationRequest;
import com.cars.vehicle.catalog.dto.VehicleMakeAdminResponse;
import com.cars.vehicle.catalog.dto.VehicleMakeRequest;
import com.cars.vehicle.catalog.dto.VehicleModelAdminResponse;
import com.cars.vehicle.catalog.dto.VehicleModelGroupAdminResponse;
import com.cars.vehicle.catalog.dto.VehicleModelGroupRequest;
import com.cars.vehicle.catalog.dto.VehicleModelRequest;
import com.cars.vehicle.catalog.dto.VehicleModificationAdminResponse;
import com.cars.vehicle.catalog.dto.VehicleModificationRequest;
import com.cars.vehicle.catalog.dto.VehicleReferenceOptionAdminResponse;
import com.cars.vehicle.catalog.dto.VehicleReferenceOptionRequest;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.function.UnaryOperator;

@Service
@RequiredArgsConstructor
@Transactional
public class VehicleCatalogAdminService {

    private final VehicleMakeRepository makeRepository;
    private final VehicleModelGroupRepository modelGroupRepository;
    private final VehicleModelRepository modelRepository;
    private final VehicleGenerationRepository generationRepository;
    private final VehicleModificationRepository modificationRepository;
    private final VehicleCategoryRepository categoryRepository;
    private final VehicleReferenceOptionRepository referenceOptionRepository;
    private final VehicleCatalogService vehicleCatalogService;
    private final VehicleCatalogChangeRelay vehicleCatalogChangeRelay;
    private final ObjectMapper objectMapper;
    private final VehicleCatalogDeletionRepository deletionRepository;

    /**
     * A row created here has no source id; it gets "a<dbId>" so the JSON export
     * (scripts/export-admin-catalog-edits.py) and the API id agree from the first moment —
     * the prefix can never clash with the source's numeric ids.
     */
    public static final String ADMIN_ID_PREFIX = "a";

    private void logDeletion(VehicleCatalogDeletion.Entity entity, String legacyId, String makeLegacyId,
                             String modelLegacyId, String optionType, String name, String yearsLabel) {
        deletionRepository.save(VehicleCatalogDeletion.builder()
                .entity(entity).legacySourceId(legacyId).makeLegacyId(makeLegacyId).modelLegacyId(modelLegacyId)
                .optionType(optionType).name(name).yearsLabel(yearsLabel).build());
    }

    /** Out-of-band cache reload — see VehicleCatalogAdminController#refreshCache. */
    public void refreshCache() {
        vehicleCatalogChangeRelay.publish();
    }

    /** Resolves relative catalog/… media keys to absolute URLs, same as the public API. */
    private UnaryOperator<String> mediaUrl() {
        return vehicleCatalogService::resolveCatalogMediaUrl;
    }

    // ─────────────────────────────────────────────
    // MAKES
    // ─────────────────────────────────────────────

    @Transactional(readOnly = true)
    public Page<VehicleMakeAdminResponse> getMakes(String search, Pageable pageable) {
        Page<VehicleMake> page = StringUtils.hasText(search)
                ? makeRepository.findByNameContainingIgnoreCase(search.trim(), pageable)
                : makeRepository.findAll(pageable);
        return page.map(m -> VehicleMakeAdminResponse.from(m, mediaUrl()));
    }

    @Transactional(readOnly = true)
    public VehicleMakeAdminResponse getMake(Long id) {
        return VehicleMakeAdminResponse.from(getMakeOrThrow(id), mediaUrl());
    }

    public VehicleMakeAdminResponse createMake(VehicleMakeRequest request) {
        VehicleMake make = new VehicleMake();
        applyMake(make, request);
        VehicleMake saved = makeRepository.save(make);
        if (saved.getLegacySourceId() == null) {
            saved.setLegacySourceId(ADMIN_ID_PREFIX + saved.getId());
            saved = makeRepository.save(saved);
        }
        vehicleCatalogChangeRelay.publish();
        return VehicleMakeAdminResponse.from(saved, mediaUrl());
    }

    public VehicleMakeAdminResponse updateMake(Long id, VehicleMakeRequest request) {
        VehicleMake make = getMakeOrThrow(id);
        applyMake(make, request);
        VehicleMake saved = makeRepository.save(make);
        if (saved.getLegacySourceId() == null) {
            saved.setLegacySourceId(ADMIN_ID_PREFIX + saved.getId());
            saved = makeRepository.save(saved);
        }
        vehicleCatalogChangeRelay.publish();
        return VehicleMakeAdminResponse.from(saved, mediaUrl());
    }

    public void deleteMake(Long id) {
        VehicleMake make = getMakeOrThrow(id);
        logDeletion(VehicleCatalogDeletion.Entity.MAKE, make.getLegacySourceId(), make.getLegacySourceId(), null, null, make.getName(), null);
        makeRepository.delete(make);
        vehicleCatalogChangeRelay.publish();
    }

    private void applyMake(VehicleMake make, VehicleMakeRequest request) {
        make.setName(request.getName().trim());
        make.setSlug(blankToNull(request.getSlug()));
        make.setLogoUrl(blankToNull(request.getLogoUrl()));
        make.setAdCount(request.getAdCount() != null ? request.getAdCount() : 0);
        make.setPopular(Boolean.TRUE.equals(request.getPopular()));
        make.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);
    }

    private VehicleMake getMakeOrThrow(Long id) {
        return makeRepository.findById(id).orElseThrow(() -> ApiErrors.notFound(ErrorCode.RESOURCE_NOT_FOUND));
    }

    // ─────────────────────────────────────────────
    // MODEL GROUPS
    // ─────────────────────────────────────────────

    @Transactional(readOnly = true)
    public Page<VehicleModelGroupAdminResponse> getModelGroups(Long makeId, Pageable pageable) {
        return modelGroupRepository.findByMakeId(makeId, pageable).map(VehicleModelGroupAdminResponse::from);
    }

    public VehicleModelGroupAdminResponse createModelGroup(VehicleModelGroupRequest request) {
        VehicleModelGroup group = new VehicleModelGroup();
        applyModelGroup(group, request);
        VehicleModelGroup saved = modelGroupRepository.save(group);
        if (saved.getLegacySourceId() == null) {
            saved.setLegacySourceId(ADMIN_ID_PREFIX + saved.getId());
            saved = modelGroupRepository.save(saved);
        }
        vehicleCatalogChangeRelay.publish();
        return VehicleModelGroupAdminResponse.from(saved);
    }

    public VehicleModelGroupAdminResponse updateModelGroup(Long id, VehicleModelGroupRequest request) {
        VehicleModelGroup group = getModelGroupOrThrow(id);
        applyModelGroup(group, request);
        VehicleModelGroup saved = modelGroupRepository.save(group);
        if (saved.getLegacySourceId() == null) {
            saved.setLegacySourceId(ADMIN_ID_PREFIX + saved.getId());
            saved = modelGroupRepository.save(saved);
        }
        vehicleCatalogChangeRelay.publish();
        return VehicleModelGroupAdminResponse.from(saved);
    }

    public void deleteModelGroup(Long id) {
        VehicleModelGroup group = getModelGroupOrThrow(id);
        logDeletion(VehicleCatalogDeletion.Entity.MODEL_GROUP, group.getLegacySourceId(), group.getMake() != null ? group.getMake().getLegacySourceId() : null, null, null, group.getName(), null);
        modelGroupRepository.delete(group);
        vehicleCatalogChangeRelay.publish();
    }

    private void applyModelGroup(VehicleModelGroup group, VehicleModelGroupRequest request) {
        group.setMake(getMakeOrThrow(request.getMakeId()));
        group.setName(request.getName().trim());
    }

    private VehicleModelGroup getModelGroupOrThrow(Long id) {
        return modelGroupRepository.findById(id).orElseThrow(() -> ApiErrors.notFound(ErrorCode.RESOURCE_NOT_FOUND));
    }

    // ─────────────────────────────────────────────
    // MODELS
    // ─────────────────────────────────────────────

    @Transactional(readOnly = true)
    public Page<VehicleModelAdminResponse> getModels(Long makeId, String search, Pageable pageable) {
        Page<VehicleModel> page = StringUtils.hasText(search)
                ? modelRepository.findByMakeIdAndNameContainingIgnoreCase(makeId, search.trim(), pageable)
                : modelRepository.findByMakeId(makeId, pageable);
        return page.map(VehicleModelAdminResponse::from);
    }

    @Transactional(readOnly = true)
    public VehicleModelAdminResponse getModel(Long id) {
        return VehicleModelAdminResponse.from(getModelOrThrow(id));
    }

    public VehicleModelAdminResponse createModel(VehicleModelRequest request) {
        VehicleModel model = new VehicleModel();
        applyModel(model, request);
        VehicleModel saved = modelRepository.save(model);
        if (saved.getLegacySourceId() == null) {
            saved.setLegacySourceId(ADMIN_ID_PREFIX + saved.getId());
            saved = modelRepository.save(saved);
        }
        vehicleCatalogChangeRelay.publish();
        return VehicleModelAdminResponse.from(saved);
    }

    public VehicleModelAdminResponse updateModel(Long id, VehicleModelRequest request) {
        VehicleModel model = getModelOrThrow(id);
        applyModel(model, request);
        VehicleModel saved = modelRepository.save(model);
        if (saved.getLegacySourceId() == null) {
            saved.setLegacySourceId(ADMIN_ID_PREFIX + saved.getId());
            saved = modelRepository.save(saved);
        }
        vehicleCatalogChangeRelay.publish();
        return VehicleModelAdminResponse.from(saved);
    }

    public void deleteModel(Long id) {
        VehicleModel model = getModelOrThrow(id);
        logDeletion(VehicleCatalogDeletion.Entity.MODEL, model.getLegacySourceId(), model.getMake().getLegacySourceId(), model.getLegacySourceId(), null, model.getName(), null);
        modelRepository.delete(model);
        vehicleCatalogChangeRelay.publish();
    }

    private void applyModel(VehicleModel model, VehicleModelRequest request) {
        model.setMake(getMakeOrThrow(request.getMakeId()));
        model.setModelGroup(request.getModelGroupId() != null ? getModelGroupOrThrow(request.getModelGroupId()) : null);
        model.setName(request.getName().trim());
    }

    private VehicleModel getModelOrThrow(Long id) {
        return modelRepository.findById(id).orElseThrow(() -> ApiErrors.notFound(ErrorCode.RESOURCE_NOT_FOUND));
    }

    // ─────────────────────────────────────────────
    // GENERATIONS
    // ─────────────────────────────────────────────

    @Transactional(readOnly = true)
    public Page<VehicleGenerationAdminResponse> getGenerations(Long modelId, Pageable pageable) {
        return generationRepository.findByModelId(modelId, pageable)
                .map(g -> VehicleGenerationAdminResponse.from(g, mediaUrl()));
    }

    @Transactional(readOnly = true)
    public VehicleGenerationAdminResponse getGeneration(Long id) {
        return VehicleGenerationAdminResponse.from(getGenerationOrThrow(id), mediaUrl());
    }

    public VehicleGenerationAdminResponse createGeneration(VehicleGenerationRequest request) {
        VehicleGeneration generation = new VehicleGeneration();
        applyGeneration(generation, request);
        VehicleGeneration saved = generationRepository.save(generation);
        if (saved.getLegacySourceId() == null) {
            saved.setLegacySourceId(ADMIN_ID_PREFIX + saved.getId());
            saved = generationRepository.save(saved);
        }
        vehicleCatalogChangeRelay.publish();
        return VehicleGenerationAdminResponse.from(saved, mediaUrl());
    }

    public VehicleGenerationAdminResponse updateGeneration(Long id, VehicleGenerationRequest request) {
        VehicleGeneration generation = getGenerationOrThrow(id);
        applyGeneration(generation, request);
        VehicleGeneration saved = generationRepository.save(generation);
        if (saved.getLegacySourceId() == null) {
            saved.setLegacySourceId(ADMIN_ID_PREFIX + saved.getId());
            saved = generationRepository.save(saved);
        }
        vehicleCatalogChangeRelay.publish();
        return VehicleGenerationAdminResponse.from(saved, mediaUrl());
    }

    public void deleteGeneration(Long id) {
        VehicleGeneration generation = getGenerationOrThrow(id);
        logDeletion(VehicleCatalogDeletion.Entity.GENERATION, generation.getLegacySourceId(), generation.getModel().getMake().getLegacySourceId(), generation.getModel().getLegacySourceId(), null, generation.getName(), generation.getYearsLabel());
        generationRepository.delete(generation);
        vehicleCatalogChangeRelay.publish();
    }

    private void applyGeneration(VehicleGeneration generation, VehicleGenerationRequest request) {
        generation.setModel(getModelOrThrow(request.getModelId()));
        generation.setName(blankToNull(request.getName()));
        generation.setYearsLabel(blankToNull(request.getYearsLabel()));
        generation.setYearFrom(request.getYearFrom());
        generation.setYearTo(request.getYearTo());
        generation.setPhotoUrl(blankToNull(request.getPhotoUrl()));
        generation.setThumbnailUrl(blankToNull(request.getThumbnailUrl()));
    }

    private VehicleGeneration getGenerationOrThrow(Long id) {
        return generationRepository.findById(id).orElseThrow(() -> ApiErrors.notFound(ErrorCode.RESOURCE_NOT_FOUND));
    }

    // ─────────────────────────────────────────────
    // CATEGORIES
    // ─────────────────────────────────────────────

    @Transactional(readOnly = true)
    public Page<VehicleCategoryAdminResponse> getCategories(String search, Pageable pageable) {
        Page<VehicleCategory> page = StringUtils.hasText(search)
                ? categoryRepository.findByNameContainingIgnoreCase(search.trim(), pageable)
                : categoryRepository.findAll(pageable);
        return page.map(c -> VehicleCategoryAdminResponse.from(c, mediaUrl()));
    }

    public VehicleCategoryAdminResponse createCategory(VehicleCategoryRequest request) {
        VehicleCategory category = new VehicleCategory();
        applyCategory(category, request);
        VehicleCategory saved = categoryRepository.save(category);
        if (saved.getLegacySourceId() == null) {
            saved.setLegacySourceId(ADMIN_ID_PREFIX + saved.getId());
            saved = categoryRepository.save(saved);
        }
        vehicleCatalogChangeRelay.publish();
        return VehicleCategoryAdminResponse.from(saved, mediaUrl());
    }

    public VehicleCategoryAdminResponse updateCategory(Long id, VehicleCategoryRequest request) {
        VehicleCategory category = getCategoryOrThrow(id);
        applyCategory(category, request);
        VehicleCategory saved = categoryRepository.save(category);
        if (saved.getLegacySourceId() == null) {
            saved.setLegacySourceId(ADMIN_ID_PREFIX + saved.getId());
            saved = categoryRepository.save(saved);
        }
        vehicleCatalogChangeRelay.publish();
        return VehicleCategoryAdminResponse.from(saved, mediaUrl());
    }

    public void deleteCategory(Long id) {
        VehicleCategory category = getCategoryOrThrow(id);
        logDeletion(VehicleCatalogDeletion.Entity.CATEGORY, category.getLegacySourceId(), null, null, null, category.getName(), null);
        categoryRepository.delete(category);
        vehicleCatalogChangeRelay.publish();
    }

    private void applyCategory(VehicleCategory category, VehicleCategoryRequest request) {
        category.setName(request.getName().trim());
        category.setIconUrl(blankToNull(request.getIconUrl()));
    }

    private VehicleCategory getCategoryOrThrow(Long id) {
        return categoryRepository.findById(id).orElseThrow(() -> ApiErrors.notFound(ErrorCode.RESOURCE_NOT_FOUND));
    }

    // ─────────────────────────────────────────────
    // REFERENCE OPTIONS (transmissions, gears, markets, extras, seat options, fuel types, colors)
    // ─────────────────────────────────────────────

    @Transactional(readOnly = true)
    public Page<VehicleReferenceOptionAdminResponse> getReferenceOptions(
            VehicleReferenceOptionType type, String search, Pageable pageable
    ) {
        Page<VehicleReferenceOption> page = StringUtils.hasText(search)
                ? referenceOptionRepository.findByOptionTypeAndNameContainingIgnoreCase(type, search.trim(), pageable)
                : referenceOptionRepository.findByOptionType(type, pageable);
        return page.map(o -> VehicleReferenceOptionAdminResponse.from(o, objectMapper));
    }

    public VehicleReferenceOptionAdminResponse createReferenceOption(VehicleReferenceOptionRequest request) {
        VehicleReferenceOption option = new VehicleReferenceOption();
        applyReferenceOption(option, request);
        VehicleReferenceOption saved = referenceOptionRepository.save(option);
        if (saved.getLegacySourceId() == null) {
            saved.setLegacySourceId(ADMIN_ID_PREFIX + saved.getId());
            saved = referenceOptionRepository.save(saved);
        }
        vehicleCatalogChangeRelay.publish();
        return VehicleReferenceOptionAdminResponse.from(saved, objectMapper);
    }

    public VehicleReferenceOptionAdminResponse updateReferenceOption(Long id, VehicleReferenceOptionRequest request) {
        VehicleReferenceOption option = getReferenceOptionOrThrow(id);
        applyReferenceOption(option, request);
        VehicleReferenceOption saved = referenceOptionRepository.save(option);
        if (saved.getLegacySourceId() == null) {
            saved.setLegacySourceId(ADMIN_ID_PREFIX + saved.getId());
            saved = referenceOptionRepository.save(saved);
        }
        vehicleCatalogChangeRelay.publish();
        return VehicleReferenceOptionAdminResponse.from(saved, objectMapper);
    }

    public void deleteReferenceOption(Long id) {
        VehicleReferenceOption option = getReferenceOptionOrThrow(id);
        logDeletion(VehicleCatalogDeletion.Entity.REFERENCE_OPTION, option.getLegacySourceId(), null, null, option.getOptionType() != null ? option.getOptionType().name() : null, option.getName(), null);
        referenceOptionRepository.delete(option);
        vehicleCatalogChangeRelay.publish();
    }

    private void applyReferenceOption(VehicleReferenceOption option, VehicleReferenceOptionRequest request) {
        option.setOptionType(request.getOptionType());
        option.setName(request.getName().trim());
        option.setHex(blankToNull(request.getHex()));
        option.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);
        try {
            option.setDependentFields(
                    request.getDependentFields() == null || request.getDependentFields().isEmpty()
                            ? null
                            : objectMapper.writeValueAsString(request.getDependentFields())
            );
        } catch (Exception ex) {
            option.setDependentFields(null);
        }
    }

    private VehicleReferenceOption getReferenceOptionOrThrow(Long id) {
        return referenceOptionRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.RESOURCE_NOT_FOUND));
    }

    // ─────────────────────────────────────────────
    // MODIFICATIONS
    // ─────────────────────────────────────────────

    @Transactional(readOnly = true)
    public Page<VehicleModificationAdminResponse> getModifications(Long generationId, Pageable pageable) {
        return modificationRepository.findByGenerationId(generationId, pageable)
                .map(m -> VehicleModificationAdminResponse.from(m, mediaUrl()));
    }

    @Transactional(readOnly = true)
    public VehicleModificationAdminResponse getModification(Long id) {
        return VehicleModificationAdminResponse.from(getModificationOrThrow(id), mediaUrl());
    }

    public VehicleModificationAdminResponse createModification(VehicleModificationRequest request) {
        VehicleModification mod = new VehicleModification();
        applyModification(mod, request);
        VehicleModification saved = modificationRepository.save(mod);
        if (saved.getLegacySourceId() == null) {
            saved.setLegacySourceId(ADMIN_ID_PREFIX + saved.getId());
            saved = modificationRepository.save(saved);
        }
        vehicleCatalogChangeRelay.publish();
        return VehicleModificationAdminResponse.from(saved, mediaUrl());
    }

    public VehicleModificationAdminResponse updateModification(Long id, VehicleModificationRequest request) {
        VehicleModification mod = getModificationOrThrow(id);
        applyModification(mod, request);
        VehicleModification saved = modificationRepository.save(mod);
        if (saved.getLegacySourceId() == null) {
            saved.setLegacySourceId(ADMIN_ID_PREFIX + saved.getId());
            saved = modificationRepository.save(saved);
        }
        vehicleCatalogChangeRelay.publish();
        return VehicleModificationAdminResponse.from(saved, mediaUrl());
    }

    public void deleteModification(Long id) {
        VehicleModification mod = getModificationOrThrow(id);
        logDeletion(VehicleCatalogDeletion.Entity.MODIFICATION, mod.getLegacySourceId(), mod.getGeneration().getModel().getMake().getLegacySourceId(), mod.getGeneration().getModel().getLegacySourceId(), null, mod.getOptionName(), mod.getGeneration().getYearsLabel());
        modificationRepository.delete(mod);
        vehicleCatalogChangeRelay.publish();
    }

    private void applyModification(VehicleModification mod, VehicleModificationRequest request) {
        mod.setGeneration(getGenerationOrThrow(request.getGenerationId()));
        mod.setCategory(request.getCategoryId() != null ? getCategoryOrThrow(request.getCategoryId()) : null);
        mod.setOptionName(blankToNull(request.getOptionName()));
        mod.setFuelTypeOption(resolveOption(request.getFuelTypeOptionId()));
        mod.setGearOption(resolveOption(request.getGearOptionId()));
        mod.setTransmissionOption(resolveOption(request.getTransmissionOptionId()));
        mod.setEngineCapacityLiters(request.getEngineCapacityLiters());
        mod.setEngineVolumeCc(request.getEngineVolumeCc());
        mod.setPowerHp(request.getPowerHp());
        mod.setSeats(request.getSeats());
        mod.setDoors(request.getDoors());
        mod.setPhotoUrl(blankToNull(request.getPhotoUrl()));
        mod.setThumbnailUrl(blankToNull(request.getThumbnailUrl()));
    }

    private VehicleReferenceOption resolveOption(Long id) {
        return id == null ? null : getReferenceOptionOrThrow(id);
    }

    private VehicleModification getModificationOrThrow(Long id) {
        return modificationRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.RESOURCE_NOT_FOUND));
    }

    private static String blankToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
