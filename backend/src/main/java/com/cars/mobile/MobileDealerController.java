package com.cars.mobile;

import com.cars.config.MobileOpenApiConfig;
import com.cars.dealer.ImporterApplicationService;
import com.cars.dealer.dto.ImporterApplicationRequest;
import com.cars.dealer.dto.ImporterApplicationResponse;
import com.cars.user.User;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Same underlying {@link ImporterApplicationService} the web dashboard uses at
 * {@code /api/dealers/me/importer-application} — mirrored under the mobile namespace so a
 * Bearer-token session can reach it (mobile never sends the session cookie {@code DealerController}
 * relies on). Handles both the initial Showroom/Importer application from a BUYER and an existing
 * Showroom applying to add Importer, distinguished by {@link ImporterApplicationRequest#businessType()}.
 */
@RestController
@RequestMapping("/api/mobile/v1/dealer")
@RequiredArgsConstructor
@Tag(name = "Mobile dealer", description = "Business (Showroom/Importer) application")
@SecurityRequirement(name = MobileOpenApiConfig.BEARER_SCHEME)
public class MobileDealerController {

    private final ImporterApplicationService importerApplicationService;

    @GetMapping("/me/importer-application")
    public ResponseEntity<ImporterApplicationResponse> getImporterApplication(
            @AuthenticationPrincipal User user
    ) {
        ImporterApplicationResponse response = importerApplicationService.getForDealer(user.getId());
        return response == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(response);
    }

    @PostMapping("/me/importer-application")
    public ResponseEntity<ImporterApplicationResponse> submitImporterApplication(
            @Valid @RequestBody ImporterApplicationRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(importerApplicationService.submit(user.getId(), request));
    }
}
