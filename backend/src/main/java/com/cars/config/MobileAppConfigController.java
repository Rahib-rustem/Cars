package com.cars.config;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/mobile/v1/app-config")
@RequiredArgsConstructor
@Validated
@Tag(name = "Mobile bootstrap", description = "Version gate and maintenance state before authentication")
public class MobileAppConfigController {

    private final MobileAppConfigService service;

    @GetMapping
    public ResponseEntity<MobileAppConfigResponse> get(
            @RequestParam @Pattern(regexp = "IOS|ANDROID") String platform,
            @RequestParam @Pattern(regexp = "[0-9]+\\.[0-9]+\\.[0-9]+") String appVersion
    ) {
        return ResponseEntity.ok(service.get(platform, appVersion));
    }
}
