package com.cars.location;

import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.List;

@RestController
@RequestMapping("/api/cities")
@RequiredArgsConstructor
public class CityController {

    private final CityService cityService;

    @GetMapping
    public ResponseEntity<List<CityResponse>> getCities(
            @RequestParam(required = false) String search,
            @RequestHeader(value = "Accept-Language", defaultValue = "az") String acceptLanguage
    ) {
        // The full list is reference data (every catalog page loads it): cache it 5 minutes in
        // the browser, per language. Searches stay uncached.
        if (search == null || search.isBlank()) {
            return ResponseEntity.ok()
                    .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic())
                    .varyBy("Accept-Language")
                    .body(cityService.listCities(null, acceptLanguage));
        }
        return ResponseEntity.ok(cityService.listCities(search, acceptLanguage));
    }
}
