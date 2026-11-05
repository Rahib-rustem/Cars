package com.cars.mobile;

import com.cars.car.CarService;
import com.cars.car.CatalogSort;
import com.cars.config.MobileOpenApiConfig;
import com.cars.dealer.DealerPublicService;
import com.cars.dealer.BusinessApplicationService;
import com.cars.dealer.dto.BusinessApplicationRequest;
import com.cars.dealer.dto.BusinessApplicationResponse;
import com.cars.user.User;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Same underlying {@link BusinessApplicationService} the web dashboard uses at
 * {@code /api/dealers/me/business-application} — mirrored under the mobile namespace so a
 * Bearer-token session can reach it (mobile never sends the session cookie {@code DealerController}
 * relies on). BUYER-only: business type is exclusive and permanent once granted, an existing
 * DEALER can't add/switch to the other type in place (see
 * {@link BusinessApplicationService#submit}) — they must delete their account and reapply fresh.
 *
 * {@code /profile/{slug}} is unauthenticated (see SecurityConfig) — a buyer reading a listing's
 * dealer card taps through to this before ever signing in, same as web's public
 * {@code /avtosalonlar/[slug]}.
 */
@RestController
@RequestMapping("/api/mobile/v1/dealer")
@RequiredArgsConstructor
@Tag(name = "Mobile dealer", description = "Business (Avtosalon) application and public profile")
@SecurityRequirement(name = MobileOpenApiConfig.BEARER_SCHEME)
public class MobileDealerController {

    private final BusinessApplicationService businessApplicationService;
    private final DealerPublicService dealerPublicService;
    private final CarService carService;

    @GetMapping("/me/business-application")
    public ResponseEntity<BusinessApplicationResponse> getBusinessApplication(
            @AuthenticationPrincipal User user
    ) {
        BusinessApplicationResponse response = businessApplicationService.getForDealer(user.getId());
        return response == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(response);
    }

    @PostMapping("/me/business-application")
    public ResponseEntity<BusinessApplicationResponse> submitBusinessApplication(
            @Valid @RequestBody BusinessApplicationRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(businessApplicationService.submit(user.getId(), request));
    }

    @GetMapping("/profile/{slug}")
    public ResponseEntity<MobileDealerProfileResponse> getProfile(@PathVariable String slug) {
        return ResponseEntity.ok(MobileDealerProfileResponse.from(dealerPublicService.getPublicBySlug(slug)));
    }

    /**
     * Same {@link DealerPublicService#getPublicDealers} query web's {@code /avtosalonlar}
     * directory uses (via {@code DealerController.getDealers}) — mirrored here since mobile has
     * no way to browse dealers at all otherwise, only reaching one via a listing's dealer card.
     */
    @GetMapping
    public ResponseEntity<MobileDealerSummaryPageResponse> getDealers(
            @RequestParam(required = false) String search,
            @PageableDefault(size = 12, sort = "companyName", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(MobileDealerSummaryPageResponse.from(dealerPublicService.getPublicDealers(search, pageable)));
    }

    /**
     * Same {@link CarService#getDealerCars} query web's own dealer page grid
     * ({@code DealerListingGrid.tsx} → {@code GET /api/cars/dealer/{dealerId}}) uses — reuses
     * {@link MobileCatalogPageResponse}, the exact same page shape the mobile catalog grid
     * already renders, so the dealer's own listings render through the same
     * CatalogListingCard widget with no new mobile DTO.
     */
    @GetMapping("/{dealerId}/listings")
    public ResponseEntity<MobileCatalogPageResponse> getDealerListings(
            @PathVariable Long dealerId,
            @RequestParam(required = false) String make,
            @PageableDefault(size = 12, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Pageable effectivePageable = PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                CatalogSort.withBumpPriority(pageable.getSort())
        );
        return ResponseEntity.ok(
                MobileCatalogPageResponse.from(carService.getDealerCars(dealerId, null, make, effectivePageable))
        );
    }

    /** The salon's live makes with counts — web's brand chips ({@code GET /api/cars/dealer/{id}/makes}). */
    @GetMapping("/{dealerId}/makes")
    public ResponseEntity<java.util.List<CarService.DealerMakeCount>> getDealerMakes(@PathVariable Long dealerId) {
        return ResponseEntity.ok(carService.getDealerMakes(dealerId));
    }
}
