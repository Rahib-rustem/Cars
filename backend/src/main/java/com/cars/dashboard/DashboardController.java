package com.cars.dashboard;

import com.cars.auth.dto.ChangePasswordRequest;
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
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/dashboard")
@PreAuthorize("hasRole('DEALER')")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/stats")
    public ResponseEntity<DealerStatsResponse> stats(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(dashboardService.getStats(user.getId()));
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
            @PageableDefault(size = 20, sort = "lastMessageAt") Pageable pageable
    ) {
        return ResponseEntity.ok(dashboardService.getMyInquiries(user.getId(), read, pageable));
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

    @PostMapping("/change-password")
    public ResponseEntity<Void> changePassword(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        dashboardService.changePassword(user.getId(), request);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/verification-request")
    public ResponseEntity<DealerVerificationStatusResponse> verificationRequest(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody DealerVerificationSubmitRequest request
    ) {
        return ResponseEntity.ok(dashboardService.requestVerification(user.getId(), request));
    }
}
