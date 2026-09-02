package com.cars.mobile;

import com.cars.car.CarCondition;
import com.cars.car.CarService;
import com.cars.car.CatalogSort;
import com.cars.car.ContactPhoneRevealService;
import com.cars.car.EngineSizeCc;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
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
    private final MobileCatalogConfigService catalogConfigService;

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

    /** Runtime catalog flags — mobile gates Sifarişlə/Salon filters and badges against backend truth. */
    @GetMapping("/config")
    public ResponseEntity<MobileCatalogConfigResponse> config() {
        return ResponseEntity.ok(catalogConfigService.getConfig());
    }

    /** Mirrors web's CarFilters sort options — whitelisted so an arbitrary field/direction
     * pair can't be used to probe entity internals or force an unindexed sort. */
    private static final java.util.Map<String, Sort> SORT_OPTIONS = java.util.Map.of(
            "createdAt,desc", CatalogSort.NEWEST,
            "price,asc", Sort.by(Sort.Order.asc("price")),
            "price,desc", Sort.by(Sort.Order.desc("price")),
            "year,desc", Sort.by(Sort.Order.desc("year")),
            "mileage,asc", Sort.by(Sort.Order.asc("mileage"))
    );

    @GetMapping("/listings")
    public ResponseEntity<MobileCatalogPageResponse> listings(
            @RequestParam(required = false) Long id,
            @RequestParam(required = false) String make,
            @RequestParam(required = false) String model,
            @RequestParam(required = false) Integer yearMin,
            @RequestParam(required = false) Integer yearMax,
            @RequestParam(required = false) BigDecimal priceMin,
            @RequestParam(required = false) BigDecimal priceMax,
            @RequestParam(required = false) Integer mileageMin,
            @RequestParam(required = false) Integer mileageMax,
            @RequestParam(required = false) FuelType fuelType,
            @RequestParam(required = false) Transmission transmission,
            @RequestParam(required = false) CarCondition condition,
            @RequestParam(required = false) String bodyType,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) Boolean availableByOrder,
            @RequestParam(required = false) Boolean creditAvailable,
            @RequestParam(required = false) Boolean barterPossible,
            @RequestParam(required = false) String color,
            @RequestParam(required = false) String drivetrain,
            @RequestParam(required = false) String engineSizeMin,
            @RequestParam(required = false) String engineSizeMax,
            @RequestParam(required = false) Integer horsepowerMin,
            @RequestParam(required = false) Integer horsepowerMax,
            @RequestParam(required = false) Integer seats,
            @RequestParam(required = false) String marketId,
            @RequestParam(required = false) String sellerType,
            @RequestParam(required = false) List<String> extras,
            @RequestParam(required = false) Boolean hasHit,
            @RequestParam(required = false) Boolean painted,
            @RequestParam(required = false) Boolean forParts,
            @RequestParam(required = false) Boolean vinVerified,
            @RequestParam(required = false) Integer doors,
            @RequestParam(required = false) String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        Sort resolvedSort = sort != null && SORT_OPTIONS.containsKey(sort)
                ? SORT_OPTIONS.get(sort)
                : SORT_OPTIONS.get("createdAt,desc");
        PageRequest pageable = PageRequest.of(
                safePage,
                safeSize,
                CatalogSort.withBumpPriority(resolvedSort)
        );
        return ResponseEntity.ok(MobileCatalogPageResponse.from(carService.getCars(
                id,
                make, model, yearMin, yearMax, priceMin, priceMax,
                mileageMin, mileageMax,
                fuelType, transmission, condition, bodyType, location,
                availableByOrder, creditAvailable, barterPossible,
                color, drivetrain, EngineSizeCc.parse(engineSizeMin), EngineSizeCc.parse(engineSizeMax),
                horsepowerMin, horsepowerMax, seats, marketId, sellerType, extras,
                hasHit, painted, forParts, vinVerified, doors,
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
