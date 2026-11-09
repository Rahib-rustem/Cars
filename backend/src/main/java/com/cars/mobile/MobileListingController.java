package com.cars.mobile;

import com.cars.ai.PriceOutlierService;
import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CarStatus;
import com.cars.car.CreateCarRequest;
import com.cars.car.PriceAssessmentRequest;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.config.MobileOpenApiConfig;
import com.cars.report.ListingReportController;
import com.cars.report.ListingReportService;
import com.cars.report.ReportListingRequest;
import com.cars.user.Role;
import com.cars.user.User;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/mobile/v1/listings")
@RequiredArgsConstructor
@SecurityRequirement(name = MobileOpenApiConfig.BEARER_SCHEME)
@Tag(name = "Mobile listings", description = "Authenticated listing authoring and management")
public class MobileListingController {

    private static final int MAX_PAGE_SIZE = 50;

    private final CarService carService;
    private final MobileListingSubmissionService submissionService;
    private final MobileListingPolicyService policyService;
    private final ListingReportService listingReportService;
    private final PriceOutlierService priceOutlierService;
    private final com.cars.customs.CustomsDutyService customsDutyService;
    private final com.cars.dashboard.DashboardService dashboardService;
    private final com.cars.dashboard.BulkListingService bulkListingService;
    private final com.cars.dealer.DealerRepository dealerRepository;

    @GetMapping("/policy")
    public ResponseEntity<MobileListingPolicyResponse> policy(
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(policyService.getPolicy(requireUser(user)));
    }

    /** Advisory price check against comparable listings while the form is filled in — the same
     * service and answer as the web form's POST /api/cars/price-assessment; never blocks. */
    @PostMapping("/price-assessment")
    public ResponseEntity<PriceOutlierService.PriceOutlierAssessment> assessPrice(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody PriceAssessmentRequest request
    ) {
        requireUser(user);
        return ResponseEntity.ok(priceOutlierService.assess(request));
    }

    /** Live customs preview while a dealer fills in a by-order listing — the same estimate as the
     * web form's POST /api/customs/preview. Display-only: the figure buyers see is recomputed on the
     * server after save. Dealers (and admins) only — by-order is a dealer feature. */
    @PostMapping("/customs-preview")
    public ResponseEntity<com.cars.customs.CustomsDutyEstimate> customsPreview(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody com.cars.customs.CustomsDutyRequest request
    ) {
        User authenticated = requireUser(user);
        if (authenticated.getRole() != Role.DEALER && authenticated.getRole() != Role.ADMIN) {
            throw ApiErrors.forbidden(ErrorCode.AUTH_FORBIDDEN);
        }
        return ResponseEntity.ok(customsDutyService.estimateOrFail(request));
    }

    @GetMapping
    public ResponseEntity<MobileListingPageResponse> myListings(
            @AuthenticationPrincipal User user,
            @RequestParam(required = false) CarStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        User authenticated = requireUser(user);
        PageRequest pageable = PageRequest.of(
                Math.max(0, page),
                Math.min(Math.max(1, size), MAX_PAGE_SIZE),
                Sort.by(Sort.Order.desc("createdAt"))
        );
        // Owner or team member of a salon → the salon's listings (with stats), else their own.
        boolean salon = dealerRepository.findByUserId(authenticated.getId()).isPresent();
        Page<CarResponse> result = !salon
                ? carService.getOwnerCars(authenticated.getId(), status, pageable)
                // Same page as the web dashboard, each listing with its last-30-days activity.
                : dashboardService.getMyListings(authenticated.getId(), status, pageable);
        return ResponseEntity.ok(MobileListingPageResponse.from(result));
    }

    /** Dealer bulk actions — same service and rules as web's POST /api/dashboard/listings/bulk. */
    @PostMapping("/bulk")
    public ResponseEntity<com.cars.dashboard.BulkListingResponse> bulk(
            @AuthenticationPrincipal User user,
            @jakarta.validation.Valid @org.springframework.web.bind.annotation.RequestBody
            com.cars.dashboard.BulkListingRequest request
    ) {
        User authenticated = requireUser(user);
        if (dealerRepository.findByUserId(authenticated.getId()).isEmpty()) {
            throw com.cars.common.ApiErrors.forbidden(com.cars.common.ErrorCode.AUTH_FORBIDDEN);
        }
        return ResponseEntity.ok(bulkListingService.apply(authenticated.getId(), request));
    }

    @GetMapping("/{id}")
    public ResponseEntity<CarResponse> listingForEditing(
            @AuthenticationPrincipal User user,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(carService.getCarById(id, requireUser(user)));
    }

    @PostMapping
    public ResponseEntity<CarResponse> createListing(
            @AuthenticationPrincipal User user,
            @RequestHeader("Idempotency-Key") String submissionKey,
            @Valid @RequestBody CreateCarRequest request
    ) {
        if (!submissionKey.matches("^[A-Za-z0-9_-]{16,64}$")) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_FAILED);
        }
        return ResponseEntity.ok(submissionService.create(
                request,
                requireUser(user).getId(),
                submissionKey
        ));
    }

    @PutMapping("/{id}")
    public ResponseEntity<CarResponse> updateListing(
            @AuthenticationPrincipal User user,
            @PathVariable Long id,
            @Valid @RequestBody CreateCarRequest request
    ) {
        return ResponseEntity.ok(carService.updateCar(id, request, requireUser(user).getId()));
    }

    @PatchMapping("/{id}/sold")
    public ResponseEntity<CarResponse> markSold(
            @AuthenticationPrincipal User user,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(carService.markAsSold(id, requireUser(user).getId()));
    }

    @PatchMapping("/{id}/bump")
    public ResponseEntity<CarResponse> bump(
            @AuthenticationPrincipal User user,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(carService.bumpListing(id, requireUser(user).getId()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteListing(
            @AuthenticationPrincipal User user,
            @PathVariable Long id
    ) {
        User authenticated = requireUser(user);
        carService.deleteCar(id, authenticated.getId(), authenticated.getRole() == Role.ADMIN);
        return ResponseEntity.noContent().build();
    }

    /** Report ANY listing, not just the caller's own — reuses the same service (and
     *  admin review queue) as the web report flow (POST /api/cars/{id}/reports). */
    @PostMapping("/{id}/reports")
    public ResponseEntity<Void> report(
            @PathVariable Long id,
            @Valid @RequestBody ReportListingRequest request,
            @AuthenticationPrincipal User user
    ) {
        listingReportService.report(id, request.getReason(), request.getMessage(), requireUser(user));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/reports/me")
    public ResponseEntity<ListingReportController.HasReportedResponse> hasReported(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(
                new ListingReportController.HasReportedResponse(
                        listingReportService.hasReported(id, requireUser(user).getId())));
    }

    private static User requireUser(User user) {
        if (user == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        return user;
    }
}
