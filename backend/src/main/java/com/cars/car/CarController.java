package com.cars.car;

import com.cars.ai.PriceOutlierService;
import com.cars.user.User;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cars")
@RequiredArgsConstructor
public class CarController {

    private final CarService carService;
    private final PriceOutlierService priceOutlierService;
    private final ContactPhoneRevealService contactPhoneRevealService;
    private final ListingViewRecorder listingViewRecorder;

    @GetMapping
    public ResponseEntity<Page<CarResponse>> getCars(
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
            @PageableDefault(size = 12, sort = "createdAt") Pageable pageable
    ) {
        // Pageable's sort is client-controlled query syntax (?sort=field,dir) — clamp it to
        // the same whitelist mobile enforces (CatalogSort.OPTIONS) so an arbitrary field
        // can't be used to probe entity internals or force an unindexed sort.
        Sort requestedSort = pageable.getSort();
        Sort safeSort = requestedSort.isUnsorted() || CatalogSort.OPTIONS.containsValue(requestedSort)
                ? requestedSort
                : Sort.unsorted();
        Pageable effectivePageable = PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                CatalogSort.withBumpPriority(safeSort)
        );
        return ResponseEntity.ok(carService.getCars(
                id,
                make, model, yearMin, yearMax, priceMin, priceMax,
                mileageMin, mileageMax,
                fuelType, transmission, condition, bodyType, location,
                availableByOrder, creditAvailable, barterPossible,
                color, drivetrain, EngineSizeCc.parse(engineSizeMin), EngineSizeCc.parse(engineSizeMax),
                horsepowerMin, horsepowerMax, seats, marketId, sellerType, extras,
                hasHit, painted, forParts, vinVerified, doors,
                effectivePageable
        ));
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<CarResponse> getCarBySlug(
            @PathVariable String slug,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(carService.getCarBySlug(slug, user));
    }

    /** Real phone number, on demand — everywhere else (list/detail/dealer-profile responses)
     * ships a masked string (see CarResponse#maskContactPhones). Public — matches the existing
     * no-login-required "Göstər" button — but IP-throttled, since this is the one call that
     * can actually be looped to harvest contact info at scale. */
    @GetMapping("/{id}/contact-phone")
    public ResponseEntity<Map<String, String>> revealContactPhone(
            @PathVariable Long id,
            @AuthenticationPrincipal User user,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(Map.of(
                "phone", contactPhoneRevealService.reveal(id, user, request)
        ));
    }

    /** Fire-and-forget — called client-side on mount so the view counter isn't tied to the
     * (cached) detail-page fetch. Public, best-effort; no response body. Deduped per (IP,
     * listing) via {@link ViewCountRateLimiter} so a looped call can't inflate one listing's
     * count — always 204 either way, since the beacon caller never inspects the response.
     * Same rule as the mobile app's call: {@link ListingViewRecorder}. */
    @PostMapping("/{id}/view")
    public ResponseEntity<Void> recordView(@PathVariable Long id, HttpServletRequest request) {
        listingViewRecorder.record(id, request);
        return ResponseEntity.noContent().build();
    }

    /** Advisory only: price anomalies are sent to moderation, never blocked here. */
    @PostMapping("/price-assessment")
    public ResponseEntity<PriceOutlierService.PriceOutlierAssessment> assessPrice(
            @Valid @RequestBody PriceAssessmentRequest request
    ) {
        return ResponseEntity.ok(priceOutlierService.assess(request));
    }

    @GetMapping("/{id}")
    public ResponseEntity<CarResponse> getCar(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(carService.getCarById(id, user));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('DEALER', 'BUYER', 'ADMIN')")
    public ResponseEntity<CarResponse> createCar(
            @Valid @RequestBody CreateCarRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(carService.createCar(request, user.getId()));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('DEALER', 'BUYER', 'ADMIN')")
    public ResponseEntity<CarResponse> updateCar(
            @PathVariable Long id,
            @Valid @RequestBody CreateCarRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(carService.updateCar(id, request, user.getId()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('DEALER', 'BUYER', 'ADMIN')")
    public ResponseEntity<Void> deleteCar(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        boolean isAdmin = user.getRole().name().equals("ADMIN");
        carService.deleteCar(id, user.getId(), isAdmin);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/sold")
    @PreAuthorize("hasAnyRole('DEALER', 'BUYER', 'ADMIN')")
    public ResponseEntity<CarResponse> markSold(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(carService.markAsSold(id, user.getId()));
    }

    @PostMapping("/{id}/bump")
    @PreAuthorize("hasAnyRole('DEALER', 'BUYER', 'ADMIN')")
    public ResponseEntity<CarResponse> bump(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(carService.bumpListing(id, user.getId()));
    }

    @GetMapping("/dealer/{dealerId}")
    public ResponseEntity<Page<CarResponse>> getDealerCars(
            @PathVariable Long dealerId,
            @RequestParam(required = false) CarStatus status,
            @RequestParam(required = false) String make,
            @PageableDefault(size = 12) Pageable pageable
    ) {
        Sort requestedSort = pageable.getSort();
        Sort safeSort = requestedSort.isUnsorted() || CatalogSort.OPTIONS.containsValue(requestedSort)
                ? requestedSort
                : Sort.unsorted();
        Pageable effectivePageable = PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                CatalogSort.withBumpPriority(safeSort)
        );
        return ResponseEntity.ok(carService.getDealerCars(dealerId, status, make, effectivePageable));
    }

    /** Makes in the dealer's public storefront with live counts — the salon page's brand chips. */
    @GetMapping("/dealer/{dealerId}/makes")
    public ResponseEntity<List<CarService.DealerMakeCount>> getDealerMakes(@PathVariable Long dealerId) {
        return ResponseEntity.ok(carService.getDealerMakes(dealerId));
    }
}
