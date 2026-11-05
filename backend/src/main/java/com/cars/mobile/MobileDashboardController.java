package com.cars.mobile;

import com.cars.config.MobileOpenApiConfig;
import com.cars.dashboard.DashboardInquiryResponse;
import com.cars.dashboard.DashboardService;
import com.cars.dashboard.DealerStatsResponse;
import com.cars.dashboard.ListingDailyStatsResponse;
import com.cars.dashboard.StatsPeriod;
import com.cars.user.User;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/**
 * Same underlying {@link DashboardService} the web dealer dashboard uses at
 * {@code /api/dashboard/**} — mirrored under the mobile namespace so a Bearer-token session can
 * reach it. Listings are mapped through {@link MobileDashboardListingResponse} (the same handful
 * of fields the web overview row renders) instead of the full {@code CarResponse}, mirroring how
 * {@link MobileCatalogListingResponse} slims catalog listings for mobile.
 */
@RestController
@RequestMapping("/api/mobile/v1/dashboard")
@RequiredArgsConstructor
@Tag(name = "Mobile dashboard", description = "Dealer KPI overview: stats, recent listings, recent inquiries")
@SecurityRequirement(name = MobileOpenApiConfig.BEARER_SCHEME)
public class MobileDashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/stats")
    public ResponseEntity<DealerStatsResponse> stats(
            @AuthenticationPrincipal User user,
            @RequestParam(required = false) String period
    ) {
        return ResponseEntity.ok(dashboardService.getStats(user.getId(), StatsPeriod.parse(period)));
    }

    @GetMapping("/listings/{id}/stats")
    public ResponseEntity<ListingDailyStatsResponse> listingStats(
            @AuthenticationPrincipal User user,
            @PathVariable Long id,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Integer days
    ) {
        return ResponseEntity.ok(dashboardService.getListingStats(user.getId(), id, from, to, days));
    }

    // Named recentListings/recentInquiries (not listings/inquiries) to avoid an OpenAPI
    // operationId collision with MobileCatalogController#listings — the generator suffixes
    // colliding operation names with "1", which would silently rename an already-shipped
    // Dart client method.
    @GetMapping("/listings")
    public ResponseEntity<Page<MobileDashboardListingResponse>> recentListings(
            @AuthenticationPrincipal User user,
            @PageableDefault(size = 5, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(dashboardService.getMyListings(user.getId(), null, pageable)
                .map(MobileDashboardListingResponse::from));
    }

    @GetMapping("/inquiries")
    public ResponseEntity<Page<DashboardInquiryResponse>> recentInquiries(
            @AuthenticationPrincipal User user,
            @PageableDefault(size = 3, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(dashboardService.getMyInquiries(user.getId(), null, pageable));
    }
}
