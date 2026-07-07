package com.cars.location;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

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
        return ResponseEntity.ok(cityService.listCities(search, acceptLanguage));
    }
}
