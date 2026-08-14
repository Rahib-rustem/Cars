package com.cars.mobile;

import com.cars.car.CarService;
import com.cars.car.ContactPhoneRevealService;
import com.cars.location.CityResponse;
import com.cars.location.CityService;
import com.cars.user.User;
import com.cars.vehicle.VehicleCatalogService;
import com.cars.vehicle.dto.VehicleMakeResponse;
import com.cars.vehicle.dto.VehicleMakesGroupedResponse;
import com.cars.vehicle.dto.VehicleModelResponse;
import com.cars.vehicle.dto.VehicleMetaResponse;
import com.cars.vehicle.dto.VehicleModelProfileResponse;
import com.cars.vehicle.dto.VehiclePickerModelResponse;
import com.cars.vehicle.VehicleProfileFilter;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/mobile/v1/catalog")
@RequiredArgsConstructor
public class MobileCatalogController {

    private static final int MAX_PAGE_SIZE = 50;

    private final CarService carService;
    private final ContactPhoneRevealService contactPhoneRevealService;
    private final VehicleCatalogService vehicleCatalogService;
    private final CityService cityService;

    @GetMapping("/makes")
    public ResponseEntity<List<VehicleMakeResponse>> makes(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Integer limit
    ) {
        return ResponseEntity.ok(vehicleCatalogService.searchMakes(q, limit, false));
    }

    @GetMapping("/makes/grouped")
    public ResponseEntity<VehicleMakesGroupedResponse> groupedMakes() {
        return ResponseEntity.ok(vehicleCatalogService.groupedMakes());
    }

    @GetMapping("/makes/{makeId}/models")
    public ResponseEntity<List<VehicleModelResponse>> models(
            @PathVariable String makeId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Integer limit
    ) {
        return ResponseEntity.ok(vehicleCatalogService.modelsForMake(makeId, q, limit));
    }

    @GetMapping("/makes/{makeId}/picker-models")
    public ResponseEntity<List<VehiclePickerModelResponse>> pickerModels(
            @PathVariable String makeId,
            @RequestParam(required = false) String q
    ) {
        return ResponseEntity.ok(vehicleCatalogService.pickerModelsForMake(makeId, q));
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

    @GetMapping("/meta")
    public ResponseEntity<VehicleMetaResponse> meta() {
        return ResponseEntity.ok(vehicleCatalogService.meta());
    }

    @GetMapping("/cities")
    public ResponseEntity<List<CityResponse>> cities(
            @RequestParam(required = false) String search,
            @RequestHeader(value = "Accept-Language", defaultValue = "az") String acceptLanguage
    ) {
        return ResponseEntity.ok(cityService.listCities(search, acceptLanguage));
    }

    @GetMapping("/listings")
    public ResponseEntity<MobileCatalogPageResponse> listings(
            @RequestParam(required = false) String make,
            @RequestParam(required = false) String model,
            @RequestParam(required = false) Integer yearMin,
            @RequestParam(required = false) Integer yearMax,
            @RequestParam(required = false) BigDecimal priceMin,
            @RequestParam(required = false) BigDecimal priceMax,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        PageRequest pageable = PageRequest.of(
                safePage,
                safeSize,
                Sort.by(Sort.Order.desc("bumpedAt"), Sort.Order.desc("createdAt"))
        );
        return ResponseEntity.ok(MobileCatalogPageResponse.from(carService.getCars(
                null,
                make, model, yearMin, yearMax, priceMin, priceMax,
                null, null,
                null, null, null, null, null,
                null, null, null,
                null, null, null, null,
                null, null, null, null, null,
                null, null, null, null, null,
                null,
                pageable
        )));
    }

    @GetMapping("/listings/{id}")
    public ResponseEntity<MobileCatalogDetailResponse> listing(@PathVariable Long id) {
        return ResponseEntity.ok(MobileCatalogDetailResponse.from(carService.getCarById(id)));
    }

    @GetMapping("/listings/{id}/contact-phone")
    public ResponseEntity<MobileContactPhoneResponse> revealContactPhone(
            @PathVariable Long id,
            @AuthenticationPrincipal User user,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(new MobileContactPhoneResponse(
                contactPhoneRevealService.reveal(id, user, request)
        ));
    }
}
