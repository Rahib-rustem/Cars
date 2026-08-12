package com.cars.mobile;

import com.cars.car.CarService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/mobile/v1/catalog")
@RequiredArgsConstructor
public class MobileCatalogController {

    private static final int MAX_PAGE_SIZE = 50;

    private final CarService carService;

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
    public ResponseEntity<MobileCatalogListingResponse> listing(@PathVariable Long id) {
        return ResponseEntity.ok(MobileCatalogListingResponse.from(carService.getCarById(id)));
    }
}
