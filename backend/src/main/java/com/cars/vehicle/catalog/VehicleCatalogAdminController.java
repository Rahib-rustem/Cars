package com.cars.vehicle.catalog;

import com.cars.admin.RequirePermission;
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
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/vehicle-catalog")
@RequiredArgsConstructor
public class VehicleCatalogAdminController {

    private final VehicleCatalogAdminService service;

    /**
     * Reloads the in-memory catalog from the DB without a restart. Admin writes through this
     * controller refresh automatically — this is for out-of-band DB changes (catalog:sync script).
     */
    @PostMapping("/refresh-cache")
    @RequirePermission("vehicle_catalog.update")
    public ResponseEntity<Void> refreshCache() {
        service.refreshCache();
        return ResponseEntity.noContent().build();
    }

    // Makes

    @GetMapping("/makes")
    @RequirePermission("vehicle_catalog.read")
    public ResponseEntity<Page<VehicleMakeAdminResponse>> getMakes(
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(service.getMakes(search, pageable));
    }

    @GetMapping("/makes/{id}")
    @RequirePermission("vehicle_catalog.read")
    public ResponseEntity<VehicleMakeAdminResponse> getMake(@PathVariable Long id) {
        return ResponseEntity.ok(service.getMake(id));
    }

    @PostMapping("/makes")
    @RequirePermission("vehicle_catalog.create")
    public ResponseEntity<VehicleMakeAdminResponse> createMake(@Valid @RequestBody VehicleMakeRequest request) {
        return ResponseEntity.status(201).body(service.createMake(request));
    }

    @PutMapping("/makes/{id}")
    @RequirePermission("vehicle_catalog.update")
    public ResponseEntity<VehicleMakeAdminResponse> updateMake(
            @PathVariable Long id, @Valid @RequestBody VehicleMakeRequest request
    ) {
        return ResponseEntity.ok(service.updateMake(id, request));
    }

    @DeleteMapping("/makes/{id}")
    @RequirePermission("vehicle_catalog.delete")
    public ResponseEntity<Void> deleteMake(@PathVariable Long id) {
        service.deleteMake(id);
        return ResponseEntity.noContent().build();
    }

    // Model groups

    @GetMapping("/model-groups")
    @RequirePermission("vehicle_catalog.read")
    public ResponseEntity<Page<VehicleModelGroupAdminResponse>> getModelGroups(
            @RequestParam Long makeId,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(service.getModelGroups(makeId, pageable));
    }

    @PostMapping("/model-groups")
    @RequirePermission("vehicle_catalog.create")
    public ResponseEntity<VehicleModelGroupAdminResponse> createModelGroup(
            @Valid @RequestBody VehicleModelGroupRequest request
    ) {
        return ResponseEntity.status(201).body(service.createModelGroup(request));
    }

    @PutMapping("/model-groups/{id}")
    @RequirePermission("vehicle_catalog.update")
    public ResponseEntity<VehicleModelGroupAdminResponse> updateModelGroup(
            @PathVariable Long id, @Valid @RequestBody VehicleModelGroupRequest request
    ) {
        return ResponseEntity.ok(service.updateModelGroup(id, request));
    }

    @DeleteMapping("/model-groups/{id}")
    @RequirePermission("vehicle_catalog.delete")
    public ResponseEntity<Void> deleteModelGroup(@PathVariable Long id) {
        service.deleteModelGroup(id);
        return ResponseEntity.noContent().build();
    }

    // Models

    @GetMapping("/models")
    @RequirePermission("vehicle_catalog.read")
    public ResponseEntity<Page<VehicleModelAdminResponse>> getModels(
            @RequestParam Long makeId,
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(service.getModels(makeId, search, pageable));
    }

    @GetMapping("/models/{id}")
    @RequirePermission("vehicle_catalog.read")
    public ResponseEntity<VehicleModelAdminResponse> getModel(@PathVariable Long id) {
        return ResponseEntity.ok(service.getModel(id));
    }

    @PostMapping("/models")
    @RequirePermission("vehicle_catalog.create")
    public ResponseEntity<VehicleModelAdminResponse> createModel(@Valid @RequestBody VehicleModelRequest request) {
        return ResponseEntity.status(201).body(service.createModel(request));
    }

    @PutMapping("/models/{id}")
    @RequirePermission("vehicle_catalog.update")
    public ResponseEntity<VehicleModelAdminResponse> updateModel(
            @PathVariable Long id, @Valid @RequestBody VehicleModelRequest request
    ) {
        return ResponseEntity.ok(service.updateModel(id, request));
    }

    @DeleteMapping("/models/{id}")
    @RequirePermission("vehicle_catalog.delete")
    public ResponseEntity<Void> deleteModel(@PathVariable Long id) {
        service.deleteModel(id);
        return ResponseEntity.noContent().build();
    }

    // Generations

    @GetMapping("/generations")
    @RequirePermission("vehicle_catalog.read")
    public ResponseEntity<Page<VehicleGenerationAdminResponse>> getGenerations(
            @RequestParam Long modelId,
            @PageableDefault(size = 20, sort = "yearFrom", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(service.getGenerations(modelId, pageable));
    }

    @GetMapping("/generations/{id}")
    @RequirePermission("vehicle_catalog.read")
    public ResponseEntity<VehicleGenerationAdminResponse> getGeneration(@PathVariable Long id) {
        return ResponseEntity.ok(service.getGeneration(id));
    }

    @PostMapping("/generations")
    @RequirePermission("vehicle_catalog.create")
    public ResponseEntity<VehicleGenerationAdminResponse> createGeneration(
            @Valid @RequestBody VehicleGenerationRequest request
    ) {
        return ResponseEntity.status(201).body(service.createGeneration(request));
    }

    @PutMapping("/generations/{id}")
    @RequirePermission("vehicle_catalog.update")
    public ResponseEntity<VehicleGenerationAdminResponse> updateGeneration(
            @PathVariable Long id, @Valid @RequestBody VehicleGenerationRequest request
    ) {
        return ResponseEntity.ok(service.updateGeneration(id, request));
    }

    @DeleteMapping("/generations/{id}")
    @RequirePermission("vehicle_catalog.delete")
    public ResponseEntity<Void> deleteGeneration(@PathVariable Long id) {
        service.deleteGeneration(id);
        return ResponseEntity.noContent().build();
    }

    // Categories

    @GetMapping("/categories")
    @RequirePermission("vehicle_catalog.read")
    public ResponseEntity<Page<VehicleCategoryAdminResponse>> getCategories(
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(service.getCategories(search, pageable));
    }

    @PostMapping("/categories")
    @RequirePermission("vehicle_catalog.create")
    public ResponseEntity<VehicleCategoryAdminResponse> createCategory(
            @Valid @RequestBody VehicleCategoryRequest request
    ) {
        return ResponseEntity.status(201).body(service.createCategory(request));
    }

    @PutMapping("/categories/{id}")
    @RequirePermission("vehicle_catalog.update")
    public ResponseEntity<VehicleCategoryAdminResponse> updateCategory(
            @PathVariable Long id, @Valid @RequestBody VehicleCategoryRequest request
    ) {
        return ResponseEntity.ok(service.updateCategory(id, request));
    }

    @DeleteMapping("/categories/{id}")
    @RequirePermission("vehicle_catalog.delete")
    public ResponseEntity<Void> deleteCategory(@PathVariable Long id) {
        service.deleteCategory(id);
        return ResponseEntity.noContent().build();
    }

    // Reference options

    @GetMapping("/reference-options")
    @RequirePermission("vehicle_catalog.read")
    public ResponseEntity<Page<VehicleReferenceOptionAdminResponse>> getReferenceOptions(
            @RequestParam VehicleReferenceOptionType type,
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "sortOrder", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(service.getReferenceOptions(type, search, pageable));
    }

    @PostMapping("/reference-options")
    @RequirePermission("vehicle_catalog.create")
    public ResponseEntity<VehicleReferenceOptionAdminResponse> createReferenceOption(
            @Valid @RequestBody VehicleReferenceOptionRequest request
    ) {
        return ResponseEntity.status(201).body(service.createReferenceOption(request));
    }

    @PutMapping("/reference-options/{id}")
    @RequirePermission("vehicle_catalog.update")
    public ResponseEntity<VehicleReferenceOptionAdminResponse> updateReferenceOption(
            @PathVariable Long id, @Valid @RequestBody VehicleReferenceOptionRequest request
    ) {
        return ResponseEntity.ok(service.updateReferenceOption(id, request));
    }

    @DeleteMapping("/reference-options/{id}")
    @RequirePermission("vehicle_catalog.delete")
    public ResponseEntity<Void> deleteReferenceOption(@PathVariable Long id) {
        service.deleteReferenceOption(id);
        return ResponseEntity.noContent().build();
    }

    // Modifications

    @GetMapping("/modifications")
    @RequirePermission("vehicle_catalog.read")
    public ResponseEntity<Page<VehicleModificationAdminResponse>> getModifications(
            @RequestParam Long generationId,
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(service.getModifications(generationId, pageable));
    }

    @GetMapping("/modifications/{id}")
    @RequirePermission("vehicle_catalog.read")
    public ResponseEntity<VehicleModificationAdminResponse> getModification(@PathVariable Long id) {
        return ResponseEntity.ok(service.getModification(id));
    }

    @PostMapping("/modifications")
    @RequirePermission("vehicle_catalog.create")
    public ResponseEntity<VehicleModificationAdminResponse> createModification(
            @Valid @RequestBody VehicleModificationRequest request
    ) {
        return ResponseEntity.status(201).body(service.createModification(request));
    }

    @PutMapping("/modifications/{id}")
    @RequirePermission("vehicle_catalog.update")
    public ResponseEntity<VehicleModificationAdminResponse> updateModification(
            @PathVariable Long id, @Valid @RequestBody VehicleModificationRequest request
    ) {
        return ResponseEntity.ok(service.updateModification(id, request));
    }

    @DeleteMapping("/modifications/{id}")
    @RequirePermission("vehicle_catalog.delete")
    public ResponseEntity<Void> deleteModification(@PathVariable Long id) {
        service.deleteModification(id);
        return ResponseEntity.noContent().build();
    }
}
