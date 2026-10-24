package com.cars.vehicle;

import com.cars.vehicle.dto.VehicleMakesGroupedResponse;
import com.cars.vehicle.dto.VehicleMakeResponse;
import com.cars.vehicle.dto.VehicleMetaResponse;
import com.cars.vehicle.dto.VehicleModelProfileResponse;
import com.cars.vehicle.dto.VehicleModelGroupResponse;
import com.cars.vehicle.dto.VehicleModelResponse;
import com.cars.vehicle.dto.VehiclePickerModelResponse;
import com.cars.vehicle.dto.VehicleOptionResponse;
import com.cars.vehicle.dto.VehicleVariantResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.List;

@RestController
@RequestMapping("/api/vehicle")
@RequiredArgsConstructor
public class VehicleCatalogController {

    private final VehicleCatalogService vehicleCatalogService;

    @GetMapping("/makes")
    public ResponseEntity<List<VehicleMakeResponse>> searchMakes(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Integer limit,
            @RequestParam(defaultValue = "false") boolean popularOnly
    ) {
        return ResponseEntity.ok(vehicleCatalogService.searchMakes(q, limit, popularOnly));
    }

    /**
     * Reference data every catalog / create page asks for on each load. It was served
     * no-store, so each page refetched it (2026-10-23 audit); 5 minutes in the browser is
     * well within how fast the catalog changes (admin edits show up after at most that).
     */
    static final CacheControl REFERENCE_DATA_CACHE = CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic();

    @GetMapping("/makes/popular")
    public ResponseEntity<List<VehicleMakeResponse>> popularMakes() {
        return ResponseEntity.ok().cacheControl(REFERENCE_DATA_CACHE).body(vehicleCatalogService.popularMakes());
    }

    @GetMapping("/makes/grouped")
    public ResponseEntity<VehicleMakesGroupedResponse> groupedMakes() {
        return ResponseEntity.ok().cacheControl(REFERENCE_DATA_CACHE).body(vehicleCatalogService.groupedMakes());
    }

    @GetMapping("/makes/{makeId}/models")
    public ResponseEntity<List<VehicleModelResponse>> modelsForMake(
            @PathVariable String makeId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Integer limit
    ) {
        return ResponseEntity.ok(vehicleCatalogService.modelsForMake(makeId, q, limit));
    }

    @GetMapping("/makes/{makeId}/picker-models")
    public ResponseEntity<List<VehiclePickerModelResponse>> pickerModelsForMake(
            @PathVariable String makeId,
            @RequestParam(required = false) String q
    ) {
        return ResponseEntity.ok(vehicleCatalogService.pickerModelsForMake(makeId, q));
    }

    @GetMapping("/makes/{makeId}/model-groups")
    public ResponseEntity<List<VehicleModelGroupResponse>> modelGroupsForMake(
            @PathVariable String makeId,
            @RequestParam(required = false) String q
    ) {
        return ResponseEntity.ok(vehicleCatalogService.modelGroupsForMake(makeId, q));
    }

    @GetMapping("/makes/{makeId}/models/{modelId}/categories")
    public ResponseEntity<List<VehicleOptionResponse>> categoriesForModel(
            @PathVariable String makeId,
            @PathVariable String modelId,
            @RequestParam(required = false) String modelName
    ) {
        return ResponseEntity.ok(vehicleCatalogService.categoriesForModel(makeId, modelId, modelName));
    }

    @GetMapping("/makes/{makeId}/models/{modelId}/profile")
    public ResponseEntity<VehicleModelProfileResponse> modelProfile(
            @PathVariable String makeId,
            @PathVariable String modelId,
            @RequestParam(required = false) String modelName,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String generationId,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String categoryName,
            @RequestParam(required = false) String fuelTypeId,
            @RequestParam(required = false) String gearId,
            @RequestParam(required = false) String transmissionId
    ) {
        VehicleProfileFilter filter = VehicleProfileFilter.builder()
                .modelName(modelName)
                .year(year)
                .generationId(generationId)
                .categoryId(categoryId)
                .categoryName(categoryName)
                .fuelTypeId(fuelTypeId)
                .gearId(gearId)
                .transmissionId(transmissionId)
                .build();
        return ResponseEntity.ok(vehicleCatalogService.modelProfile(makeId, modelId, filter));
    }

    @GetMapping("/makes/{makeId}/models/{modelId}/variants")
    public ResponseEntity<List<VehicleVariantResponse>> variantsForModel(
            @PathVariable String makeId,
            @PathVariable String modelId
    ) {
        return ResponseEntity.ok(vehicleCatalogService.variantsForModel(makeId, modelId));
    }

    @GetMapping("/meta")
    public ResponseEntity<VehicleMetaResponse> meta() {
        return ResponseEntity.ok().cacheControl(REFERENCE_DATA_CACHE).body(vehicleCatalogService.meta());
    }
}
