package com.cars.vehicle;

import com.cars.vehicle.dto.VehicleMakeResponse;
import com.cars.vehicle.dto.VehicleMetaResponse;
import com.cars.vehicle.dto.VehicleModelProfileResponse;
import com.cars.vehicle.dto.VehicleModelResponse;
import com.cars.vehicle.dto.VehicleOptionResponse;
import com.cars.vehicle.dto.VehicleVariantResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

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

    @GetMapping("/makes/popular")
    public ResponseEntity<List<VehicleMakeResponse>> popularMakes() {
        return ResponseEntity.ok(vehicleCatalogService.popularMakes());
    }

    @GetMapping("/makes/{makeId}/models")
    public ResponseEntity<List<VehicleModelResponse>> modelsForMake(
            @PathVariable String makeId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Integer limit
    ) {
        return ResponseEntity.ok(vehicleCatalogService.modelsForMake(makeId, q, limit));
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
            @RequestParam(required = false) String modelName
    ) {
        return ResponseEntity.ok(vehicleCatalogService.modelProfile(makeId, modelId, modelName));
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
        return ResponseEntity.ok(vehicleCatalogService.meta());
    }
}
