package com.cars.car;

import com.cars.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/cars")
@RequiredArgsConstructor
public class CarController {

    private final CarService carService;

    @GetMapping
    public ResponseEntity<Page<CarResponse>> getCars(
            @RequestParam(required = false) String make,
            @RequestParam(required = false) String model,
            @RequestParam(required = false) Integer yearMin,
            @RequestParam(required = false) Integer yearMax,
            @RequestParam(required = false) BigDecimal priceMin,
            @RequestParam(required = false) BigDecimal priceMax,
            @RequestParam(required = false) Integer mileageMax,
            @RequestParam(required = false) FuelType fuelType,
            @RequestParam(required = false) Transmission transmission,
            @RequestParam(required = false) CarCondition condition,
            @RequestParam(required = false) String bodyType,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) Boolean availableByOrder,
            @RequestParam(required = false) Boolean creditAvailable,
            @RequestParam(required = false) Boolean barterPossible,
            @PageableDefault(size = 12, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(carService.getCars(
                make, model, yearMin, yearMax, priceMin, priceMax, mileageMax,
                fuelType, transmission, condition, bodyType, location,
                availableByOrder, creditAvailable, barterPossible, pageable
        ));
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<CarResponse> getCarBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(carService.getCarBySlug(slug));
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

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<CarResponse> updateStatus(
            @PathVariable Long id,
            @RequestParam CarStatus status
    ) {
        return ResponseEntity.ok(carService.updateStatus(id, status));
    }

    @GetMapping("/dealer/{dealerId}")
    public ResponseEntity<Page<CarResponse>> getDealerCars(
            @PathVariable Long dealerId,
            @RequestParam(required = false) CarStatus status,
            @PageableDefault(size = 12) Pageable pageable
    ) {
        return ResponseEntity.ok(carService.getDealerCars(dealerId, status, pageable));
    }
}
