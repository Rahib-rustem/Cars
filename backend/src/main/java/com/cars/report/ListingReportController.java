package com.cars.report;

import com.cars.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cars")
@RequiredArgsConstructor
public class ListingReportController {

    private final ListingReportService listingReportService;

    @PostMapping("/{carId}/reports")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> report(
            @PathVariable Long carId,
            @Valid @RequestBody ReportListingRequest request,
            @AuthenticationPrincipal User user
    ) {
        listingReportService.report(carId, request.getReason(), request.getMessage(), user);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{carId}/reports/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<HasReportedResponse> hasReported(
            @PathVariable Long carId,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(new HasReportedResponse(listingReportService.hasReported(carId, user.getId())));
    }

    public record HasReportedResponse(boolean reported) {
    }
}
