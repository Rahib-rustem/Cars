package com.cars.dashboard;

import com.cars.car.CarResponse;
import com.cars.car.CarStatus;
import com.cars.dealer.dto.DealerProfileUpdateRequest;
import com.cars.dealer.dto.DealerProfileResponse;
import com.cars.dealer.dto.DealerVerificationStatusResponse;
import com.cars.dealer.dto.DealerVerificationSubmitRequest;
import com.cars.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/dashboard")
@PreAuthorize("hasRole('DEALER')")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;
    private final BulkListingService bulkListingService;
    private final DealerInquiryService dealerInquiryService;

    @GetMapping("/stats")
    public ResponseEntity<DealerStatsResponse> stats(
            @AuthenticationPrincipal User user,
            @RequestParam(required = false) String period
    ) {
        return ResponseEntity.ok(dashboardService.getStats(user.getId(), StatsPeriod.parse(period)));
    }

    @PostMapping("/listings/bulk")
    public ResponseEntity<BulkListingResponse> bulk(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody BulkListingRequest request
    ) {
        return ResponseEntity.ok(bulkListingService.apply(user.getId(), request));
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

    @GetMapping("/listings")
    public ResponseEntity<Page<CarResponse>> listings(
            @AuthenticationPrincipal User user,
            @RequestParam(required = false) CarStatus status,
            @PageableDefault(size = 12, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(dashboardService.getMyListings(user.getId(), status, pageable));
    }

    @GetMapping("/inquiries")
    public ResponseEntity<Page<DashboardInquiryResponse>> inquiries(
            @AuthenticationPrincipal User user,
            @RequestParam(required = false) Boolean read,
            @RequestParam(required = false) com.cars.inquiry.InquiryDealerStatus status,
            @PageableDefault(size = 20, sort = "lastMessageAt") Pageable pageable
    ) {
        return ResponseEntity.ok(dashboardService.getMyInquiries(user.getId(), read, status, pageable));
    }

    @PatchMapping("/inquiries/{id}")
    public ResponseEntity<DashboardInquiryResponse> updateInquiry(
            @AuthenticationPrincipal User user,
            @PathVariable Long id,
            @Valid @RequestBody UpdateDealerInquiryRequest request
    ) {
        return ResponseEntity.ok(dealerInquiryService.update(user.getId(), id, request));
    }

    @GetMapping("/inquiries/status-counts")
    public ResponseEntity<java.util.Map<com.cars.inquiry.InquiryDealerStatus, Long>> inquiryStatusCounts(
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(dealerInquiryService.statusCounts(user.getId()));
    }

    @GetMapping("/reply-templates")
    public ResponseEntity<java.util.List<ReplyTemplateResponse>> replyTemplates(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(dealerInquiryService.templates(user.getId()));
    }

    @PostMapping("/reply-templates")
    public ResponseEntity<ReplyTemplateResponse> createReplyTemplate(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody ReplyTemplateRequest request
    ) {
        return ResponseEntity.ok(dealerInquiryService.create(user.getId(), request));
    }

    @PutMapping("/reply-templates/{id}")
    public ResponseEntity<ReplyTemplateResponse> updateReplyTemplate(
            @AuthenticationPrincipal User user,
            @PathVariable Long id,
            @Valid @RequestBody ReplyTemplateRequest request
    ) {
        return ResponseEntity.ok(dealerInquiryService.update(user.getId(), id, request));
    }

    @DeleteMapping("/reply-templates/{id}")
    public ResponseEntity<Void> deleteReplyTemplate(@AuthenticationPrincipal User user, @PathVariable Long id) {
        dealerInquiryService.delete(user.getId(), id);
        return ResponseEntity.noContent().build();
    }


    @GetMapping("/profile")
    public ResponseEntity<DealerProfileResponse> profile(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(dashboardService.getProfile(user.getId()));
    }

    @PutMapping("/profile")
    public ResponseEntity<DealerProfileResponse> updateProfile(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody DealerProfileUpdateRequest request
    ) {
        return ResponseEntity.ok(dashboardService.updateProfile(user.getId(), request));
    }

    @PostMapping("/verification-request")
    public ResponseEntity<DealerVerificationStatusResponse> verificationRequest(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody DealerVerificationSubmitRequest request
    ) {
        return ResponseEntity.ok(dashboardService.requestVerification(user.getId(), request));
    }
}
